require "swagger_helper"

RSpec.describe "Registrations", type: :request do
  path "/api/v1/registrations" do
    post "Регистрация пользователя" do
      operationId "createRegistration"
      tags "Authentication"
      consumes "application/json"
      produces "application/json"

      parameter name: :registration, in: :body, schema: {
        type: :object,
        required: %w[email password password_confirmation],
        properties: {
          email: { type: :string, format: :email },
          password: { type: :string, format: :password },
          password_confirmation: { type: :string, format: :password }
        }
      }
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "201", "пользователь зарегистрирован, требуется подтверждение email" do
        schema type: :object,
               required: %w[user],
               properties: {
                 user: {
                   type: :object,
                   required: %w[email role email_confirmed],
                   properties: {
                     email: { type: :string, format: :email },
                     role: { type: :string, enum: %w[user admin] },
                     email_confirmed: { type: :boolean }
                   }
                 }
               }

        let(:registration) do
          {
            email: "New.User@example.test",
            password: TestCredentials::CURRENT,
            password_confirmation: TestCredentials::CURRENT
          }
        end
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        run_test! do |response|
          expect(JSON.parse(response.body)).to eq(
            "user" => {
              "email" => "new.user@example.test",
              "role" => "user",
              "email_confirmed" => false
            }
          )

          get "/api/v1/session"
          expect(self.response).to have_http_status(:unauthorized)
        end
      end

      response "422", "ошибка валидации" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:existing_user) do
          User.create!(
            email: "new.user@example.test",
            password: TestCredentials::CURRENT,
            password_confirmation: TestCredentials::CURRENT
          )
        end
        let(:registration) do
          {
            email: "New.User@example.test",
            password: TestCredentials::CURRENT,
            password_confirmation: TestCredentials::CURRENT
          }
        end
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        run_test! do |response|
          expect(response.parsed_body).to include(
            "error" => include(
              "code" => "validation_failed",
              "details" => include(include("field" => "email")),
              "request_id" => be_present
            )
          )
        end
      end

      it "требует подтверждение пароля" do
        get "/api/v1/csrf-token"
        csrf_token = response.parsed_body.fetch("csrf_token")

        post "/api/v1/registrations",
             params: {
               registration: {
                 email: "new.user@example.test",
                 password: TestCredentials::CURRENT
               }
             },
             headers: { "X-CSRF-Token" => csrf_token }

        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body.dig("error", "details")).to include(
          include("field" => "password_confirmation", "code" => "blank")
        )
      end

      response "429", "частота запросов превышена" do
        schema "$ref" => "#/components/schemas/Error"
      end
    end
  end
end

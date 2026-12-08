require "swagger_helper"
require "active_job/test_helper"

RSpec.describe "Password resets", type: :request do
  include ActiveJob::TestHelper
  include ActiveSupport::Testing::TimeHelpers

  path "/api/v1/password-reset" do
    post "Запрос сброса пароля" do
      operationId "createPasswordReset"
      tags "Authentication"
      consumes "application/json"
      produces "application/json"

      parameter name: :password_reset, in: :body, schema: {
        type: :object,
        required: %w[email],
        properties: { email: { type: :string, format: :email } }
      }
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "202", "запрос принят" do
        schema type: :object,
               required: %w[message],
               properties: { message: { type: :string } }

        let(:password_reset) { { email: "member@example.test" } }
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        run_test! do |response|
          expect(response.parsed_body.fetch("message")).to be_present
        end
      end

      response "429", "частота запросов превышена" do
        schema "$ref" => "#/components/schemas/Error"
      end
    end

    patch "Установка нового пароля" do
      operationId "updatePasswordReset"
      tags "Authentication"
      consumes "application/json"
      produces "application/json"

      parameter name: :password_reset, in: :body, schema: {
        type: :object,
        required: %w[token password password_confirmation],
        properties: {
          token: { type: :string },
          password: { type: :string, format: :password, minLength: 8 },
          password_confirmation: { type: :string, format: :password, minLength: 8 }
        }
      }
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "200", "пароль изменён" do
        schema type: :object,
               required: %w[message],
               properties: { message: { type: :string } }

        let(:password_reset) do
          {
            token: @reset_token,
            password: TestCredentials::CHANGED,
            password_confirmation: TestCredentials::CHANGED
          }
        end
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        before do
          ActionMailer::Base.deliveries.clear
          @user = User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            password_confirmation: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
          get "/api/v1/csrf-token"
          csrf_token = response.parsed_body.fetch("csrf_token")
          post "/api/v1/session",
               params: { session: { email: @user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => csrf_token }
          get "/api/v1/csrf-token"
          csrf_token = response.parsed_body.fetch("csrf_token")
          perform_enqueued_jobs do
            post "/api/v1/password-reset",
                 params: { password_reset: { email: @user.email } },
                 headers: { "X-CSRF-Token" => csrf_token }
          end
          @reset_token = ActionMailer::Base.deliveries.last.body.encoded
            .match(/password_reset_token=([^\s&]+)/)[1]
        end

        run_test! do |response|
          expect(response.parsed_body.fetch("message")).to be_present

          get "/api/v1/session"
          expect(self.response).to have_http_status(:unauthorized)

          get "/api/v1/csrf-token"
          csrf_token = self.response.parsed_body.fetch("csrf_token")
          patch "/api/v1/password-reset",
                params: {
                  password_reset: {
                    token: @reset_token,
                    password: TestCredentials::CHANGED,
                    password_confirmation: TestCredentials::CHANGED
                  }
                },
                headers: { "X-CSRF-Token" => csrf_token }
          expect(self.response).to have_http_status(:unauthorized)

          get "/api/v1/csrf-token"
          csrf_token = self.response.parsed_body.fetch("csrf_token")
          post "/api/v1/session",
               params: { session: { email: @user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => csrf_token }
          expect(self.response).to have_http_status(:unauthorized)

          get "/api/v1/csrf-token"
          csrf_token = self.response.parsed_body.fetch("csrf_token")
          post "/api/v1/session",
               params: {
                 session: { email: @user.email, password: TestCredentials::CHANGED }
               },
               headers: { "X-CSRF-Token" => csrf_token }
          expect(self.response).to have_http_status(:created)
        end
      end

      response "401", "ссылка сброса пароля недействительна или истекла" do
        schema "$ref" => "#/components/schemas/Error"

        let(:password_reset) do
          {
            token: @reset_token,
            password: TestCredentials::CHANGED,
            password_confirmation: TestCredentials::CHANGED
          }
        end
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        before do
          ActionMailer::Base.deliveries.clear
          @user = User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            password_confirmation: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
          get "/api/v1/csrf-token"
          csrf_token = response.parsed_body.fetch("csrf_token")
          perform_enqueued_jobs do
            post "/api/v1/password-reset",
                 params: { password_reset: { email: @user.email } },
                 headers: { "X-CSRF-Token" => csrf_token }
          end
          @reset_token = ActionMailer::Base.deliveries.last.body.encoded
            .match(/password_reset_token=([^\s&]+)/)[1]
          travel 2.hours
        end

        after { travel_back }

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("unauthorized")
        end
      end

      it "отклоняет новый пароль короче 8 символов" do
        short_password = %w[Short 1].join("-")
        user = User.create!(
          email: "short-password@example.test",
          password: TestCredentials::CURRENT,
          password_confirmation: TestCredentials::CURRENT
        )
        token = user.issue_token!(:password_reset, expires_in: 1.hour)
        get "/api/v1/csrf-token"
        csrf_token = response.parsed_body.fetch("csrf_token")

        patch "/api/v1/password-reset",
              params: {
                password_reset: {
                  token:,
                  password: short_password,
                  password_confirmation: short_password
                }
              },
              headers: { "X-CSRF-Token" => csrf_token }

        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body.dig("error", "details")).to include(
          include("field" => "password", "code" => "too_short")
        )
      end

      response "429", "частота запросов превышена" do
        schema "$ref" => "#/components/schemas/Error"
      end
    end
  end
end

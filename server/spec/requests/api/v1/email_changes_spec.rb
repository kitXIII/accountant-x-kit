require "swagger_helper"
require "active_job/test_helper"

RSpec.describe "Email changes", type: :request do
  include ActiveJob::TestHelper
  include ActiveSupport::Testing::TimeHelpers

  path "/api/v1/email-change" do
    post "Запрос смены адреса электронной почты" do
      operationId "createEmailChange"
      tags "Authentication"
      consumes "application/json"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      parameter name: :email_change, in: :body, schema: {
        type: :object,
        required: %w[email],
        properties: { email: { type: :string, format: :email } }
      }
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "202", "подтверждение отправлено на новый адрес" do
        schema type: :object,
               required: %w[message],
               properties: { message: { type: :string } }

        let(:email_change) { { email: "new.member@example.test" } }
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
          post "/api/v1/session",
               params: { session: { email: @user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
          get "/api/v1/csrf-token"
          csrf_token = response.parsed_body.fetch("csrf_token")
          perform_enqueued_jobs do
            post "/api/v1/email-change",
                 params: { email_change: { email: "new.member@example.test" } },
                 headers: { "X-CSRF-Token" => csrf_token }
          end
          @email_change_token = ActionMailer::Base.deliveries.last.body.encoded
            .match(/email_change_token=([^\s&]+)/)[1]
        end

        run_test! do |response|
          expect(response.parsed_body.fetch("message")).to be_present

          get "/api/v1/session"
          expect(self.response.parsed_body.dig("user", "email")).to eq("member@example.test")
        end
      end

      response "401", "требуется вход в систему" do
        schema "$ref" => "#/components/schemas/Error"
        let(:email_change) { { email: "new.member@example.test" } }
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("unauthorized")
        end
      end

      response "409", "адрес недоступен для смены" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:member) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            password_confirmation: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:other_user) do
          User.create!(
            email: "taken@example.test",
            password: TestCredentials::CURRENT,
            password_confirmation: TestCredentials::CURRENT
          )
        end
        let(:email_change) { { email: "TAKEN@example.test" } }
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        before do
          get "/api/v1/csrf-token"
          post "/api/v1/session",
               params: { session: { email: member.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
        end

        run_test! do |response|
          expect(response).to have_http_status(:conflict)
          expect(response.parsed_body.dig("error", "code")).to eq("conflict")
        end
      end

      response "422", "адрес не прошёл проверку" do
        schema "$ref" => "#/components/schemas/Error"
      end

      response "429", "частота запросов превышена" do
        schema "$ref" => "#/components/schemas/Error"
      end
    end

    patch "Подтверждение смены адреса электронной почты" do
      operationId "confirmEmailChange"
      tags "Authentication"
      consumes "application/json"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      parameter name: :email_change, in: :body, schema: {
        type: :object,
        required: %w[token],
        properties: { token: { type: :string } }
      }
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "200", "адрес электронной почты изменён" do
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

        let(:email_change) { { token: @email_change_token } }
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
          post "/api/v1/session",
               params: { session: { email: @user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
          get "/api/v1/csrf-token"
          csrf_token = response.parsed_body.fetch("csrf_token")
          perform_enqueued_jobs do
            post "/api/v1/email-change",
                 params: { email_change: { email: "new.member@example.test" } },
                 headers: { "X-CSRF-Token" => csrf_token }
          end
          @email_change_token = ActionMailer::Base.deliveries.last.body.encoded
            .match(/email_change_token=([^\s&]+)/)[1]
        end

        run_test! do |response|
          expect(response.parsed_body.dig("user", "email")).to eq("new.member@example.test")
          expect(response.parsed_body.dig("user", "email_confirmed")).to be(true)

          get "/api/v1/session"
          expect(self.response.parsed_body.dig("user", "email")).to eq("new.member@example.test")

          get "/api/v1/csrf-token"
          csrf_token = self.response.parsed_body.fetch("csrf_token")
          patch "/api/v1/email-change",
                params: { email_change: { token: @email_change_token } },
                headers: { "X-CSRF-Token" => csrf_token }
          expect(self.response).to have_http_status(:unauthorized)
        end
      end

      response "401", "ссылка недействительна или истекла" do
        schema "$ref" => "#/components/schemas/Error"

        let(:email_change) { { token: @email_change_token } }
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
          post "/api/v1/session",
               params: { session: { email: @user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
          get "/api/v1/csrf-token"
          csrf_token = response.parsed_body.fetch("csrf_token")
          perform_enqueued_jobs do
            post "/api/v1/email-change",
                 params: { email_change: { email: "new.member@example.test" } },
                 headers: { "X-CSRF-Token" => csrf_token }
          end
          @email_change_token = ActionMailer::Base.deliveries.last.body.encoded
            .match(/email_change_token=([^\s&]+)/)[1]
          travel 25.hours
        end

        after { travel_back }

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("unauthorized")
        end
      end

      response "422", "адрес не прошёл проверку" do
        schema "$ref" => "#/components/schemas/Error"
      end

      response "429", "частота запросов превышена" do
        schema "$ref" => "#/components/schemas/Error"
      end
    end
  end
end

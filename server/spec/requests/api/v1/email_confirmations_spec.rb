require "swagger_helper"
require "active_job/test_helper"

RSpec.describe "Email confirmations", type: :request do
  include ActiveJob::TestHelper
  include ActiveSupport::Testing::TimeHelpers

  path "/api/v1/email-confirmation" do
    post "Повторная отправка письма подтверждения" do
      operationId "createEmailConfirmation"
      tags "Authentication"
      consumes "application/json"
      produces "application/json"

      parameter name: :email_confirmation, in: :body, schema: {
        type: :object,
        required: %w[email],
        properties: { email: { type: :string, format: :email } }
      }
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "202", "запрос принят" do
        schema type: :object,
               required: %w[message],
               properties: { message: { type: :string } }

        let(:email_confirmation) { { email: "member@example.test" } }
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

        let(:email_confirmation) { { email: "member@example.test" } }
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        before do
          get "/api/v1/csrf-token"
          csrf_token = response.parsed_body.fetch("csrf_token")
          3.times do
            post "/api/v1/email-confirmation",
                 params: { email_confirmation: { email: "member@example.test" } },
                 headers: { "X-CSRF-Token" => csrf_token }
          end
        end

        run_test! do |response|
          expect(response).to have_http_status(:too_many_requests)
          expect(response.parsed_body).to include(
            "error" => include(
              "code" => "too_many_requests",
              "request_id" => be_present
            )
          )
        end
      end
    end

    patch "Подтверждение адреса электронной почты" do
      operationId "confirmEmail"
      tags "Authentication"
      consumes "application/json"
      produces "application/json"

      parameter name: :email_confirmation, in: :body, schema: {
        type: :object,
        required: %w[token],
        properties: { token: { type: :string } }
      }
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "200", "адрес подтверждён" do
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

        let(:email_confirmation) { { token: @confirmation_token } }
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        before do
          ActionMailer::Base.deliveries.clear
          get "/api/v1/csrf-token"
          csrf_token = response.parsed_body.fetch("csrf_token")
          perform_enqueued_jobs do
            post "/api/v1/registrations",
                 params: {
                   registration: {
                     email: "member@example.test",
                     password: TestCredentials::CURRENT,
                     password_confirmation: TestCredentials::CURRENT
                   }
                 },
                 headers: { "X-CSRF-Token" => csrf_token }
          end
          expect(ActionMailer::Base.deliveries.last.body.encoded)
            .to include("http://example.test/?email_confirmation_token=")
          @confirmation_token = ActionMailer::Base.deliveries.last.body.encoded
            .match(/email_confirmation_token=([^\s&]+)/)[1]
        end

        run_test! do |response|
          expect(response.parsed_body.dig("user", "email_confirmed")).to be(true)

          get "/api/v1/csrf-token"
          csrf_token = self.response.parsed_body.fetch("csrf_token")
          patch "/api/v1/email-confirmation",
                params: { email_confirmation: { token: @confirmation_token } },
                headers: { "X-CSRF-Token" => csrf_token }
          expect(self.response).to have_http_status(:unauthorized)
        end
      end

      response "401", "ссылка недействительна или истекла" do
        schema "$ref" => "#/components/schemas/Error"

        let(:email_confirmation) { { token: @confirmation_token } }
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        before do
          ActionMailer::Base.deliveries.clear
          get "/api/v1/csrf-token"
          csrf_token = response.parsed_body.fetch("csrf_token")
          perform_enqueued_jobs do
            post "/api/v1/registrations",
                 params: {
                   registration: {
                     email: "member@example.test",
                     password: TestCredentials::CURRENT,
                     password_confirmation: TestCredentials::CURRENT
                   }
                 },
                 headers: { "X-CSRF-Token" => csrf_token }
          end
          @confirmation_token = ActionMailer::Base.deliveries.last.body.encoded
            .match(/email_confirmation_token=([^\s&]+)/)[1]
          travel 25.hours
        end

        after { travel_back }

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("unauthorized")
        end
      end

      response "429", "частота запросов превышена" do
        schema "$ref" => "#/components/schemas/Error"
      end
    end
  end
end

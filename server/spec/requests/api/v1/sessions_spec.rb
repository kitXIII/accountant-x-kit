require "swagger_helper"

RSpec.describe "Sessions", type: :request do
  path "/api/v1/session" do
    post "Вход пользователя" do
      operationId "createSession"
      tags "Authentication"
      consumes "application/json"
      produces "application/json"

      parameter name: :session, in: :body, schema: {
        type: :object,
        required: %w[email password],
        properties: {
          email: { type: :string, format: :email },
          password: { type: :string, format: :password }
        }
      }
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "201", "пользователь вошёл" do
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

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            password_confirmation: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let(:session) do
          { email: "MEMBER@example.test", password: TestCredentials::CURRENT }
        end
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        run_test! do |response|
          expect(response.parsed_body.dig("user", "email")).to eq(user.email)
          expect(response.headers["Set-Cookie"].downcase).to include(
            "_accountant_x_session",
            "httponly",
            "samesite=lax"
          )
        end
      end

      response "401", "email не подтверждён" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            password_confirmation: TestCredentials::CURRENT
          )
        end
        let(:session) { { email: user.email, password: TestCredentials::CURRENT } }
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        run_test! do |response|
          expect(response.parsed_body).to include(
            "error" => include(
              "code" => "unauthorized",
              "request_id" => be_present
            )
          )
        end
      end

      response "429", "частота запросов превышена" do
        schema "$ref" => "#/components/schemas/Error"
      end

      it "не разрешает заблокированному пользователю войти" do
        user = User.create!(
          email: "blocked@example.test",
          password: TestCredentials::CURRENT,
          password_confirmation: TestCredentials::CURRENT,
          email_confirmed_at: Time.current,
          blocked_at: Time.current
        )
        get "/api/v1/csrf-token"
        csrf_token = response.parsed_body.fetch("csrf_token")

        post "/api/v1/session",
             params: { session: { email: user.email, password: TestCredentials::CURRENT } },
             headers: { "X-CSRF-Token" => csrf_token }

        expect(response).to have_http_status(:unauthorized)
        expect(response.parsed_body.dig("error", "code")).to eq("unauthorized")
      end
    end

    get "Текущий пользователь" do
      operationId "getSession"
      tags "Authentication"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      response "200", "пользователь аутентифицирован" do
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

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            password_confirmation: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end

        before do
          get "/api/v1/csrf-token"
          post "/api/v1/session",
               params: { session: { email: user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
        end

        run_test! do |response|
          expect(response.parsed_body.dig("user", "email")).to eq(user.email)
        end
      end

      response "401", "сессия отозвана после блокировки пользователя" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            password_confirmation: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end

        before do
          get "/api/v1/csrf-token"
          post "/api/v1/session",
               params: { session: { email: user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
          user.update!(blocked_at: Time.current)
        end

        run_test! do |response|
          expect(response).to have_http_status(:unauthorized)
          expect(response.parsed_body.dig("error", "code")).to eq("unauthorized")
        end
      end
    end

    delete "Выход пользователя" do
      operationId "destroySession"
      tags "Authentication"
      produces "application/json"
      security [ { SessionCookie: [] } ]
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "204", "сессия завершена" do
        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            password_confirmation: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        before do
          get "/api/v1/csrf-token"
          post "/api/v1/session",
               params: { session: { email: user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
        end

        run_test! do
          get "/api/v1/session"
          expect(response).to have_http_status(:unauthorized)
        end
      end
    end
  end
end

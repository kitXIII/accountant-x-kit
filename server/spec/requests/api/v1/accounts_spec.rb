require "swagger_helper"

RSpec.describe "Accounts", type: :request do
  def sign_in_as(user)
    get "/api/v1/csrf-token"
    post "/api/v1/session",
         params: { session: { email: user.email, password: TestCredentials::CURRENT } },
         headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
    get "/api/v1/csrf-token"
    response.parsed_body.fetch("csrf_token")
  end

  account_schema = {
    type: :object,
    required: %w[id kind name balance_cents],
    properties: {
      id: { type: :integer },
      kind: { type: :string, enum: %w[money credit] },
      name: { type: :string },
      balance_cents: { type: :integer }
    }
  }

  path "/api/v1/accounts" do
    get "Список счетов с балансами" do
      operationId "listAccounts"
      tags "Accounts"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      response "200", "список счетов пользователя" do
        schema type: :object,
               required: %w[accounts total_balance_cents],
               properties: {
                 accounts: {
                   type: :array,
                   items: account_schema
                 },
                 total_balance_cents: { type: :integer }
               }

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:money_account) do
          user.accounts.create!(kind: :money, name: "Наличные", initial_balance_cents: 100_000)
        end
        let!(:credit_account) do
          user.accounts.create!(kind: :credit, name: "Кредитка", initial_balance_cents: 50_000)
        end

        before { sign_in_as(user) }

        run_test! do |response|
          body = response.parsed_body
          expect(body.fetch("accounts").map { |a| a["id"] }).to eq([ money_account.id, credit_account.id ])
          expect(body.fetch("accounts").map { |a| a["balance_cents"] }).to eq([ 100_000, -50_000 ])
          expect(body.fetch("total_balance_cents")).to eq(50_000)
        end
      end

      response "401", "требуется вход" do
        schema "$ref" => "#/components/schemas/Error"

        run_test! do |response|
          expect(response.parsed_body).to include(
            "error" => include(
              "code" => "unauthorized",
              "request_id" => be_present
            )
          )
        end
      end
    end

    post "Создание счёта" do
      operationId "createAccount"
      tags "Accounts"
      consumes "application/json"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      parameter name: :account, in: :body, schema: {
        type: :object,
        required: %w[kind name initial_balance_cents],
        properties: {
          kind: { type: :string, enum: %w[money credit] },
          name: { type: :string },
          initial_balance_cents: { type: :integer, minimum: 0 }
        }
      }
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "201", "денежный счёт создан" do
        schema type: :object,
               required: %w[account],
               properties: { account: account_schema }

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let(:account) do
          { kind: "money", name: "Наличные", initial_balance_cents: 100_000 }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |response|
          body = response.parsed_body
          expect(body.dig("account", "kind")).to eq("money")
          expect(body.dig("account", "balance_cents")).to eq(100_000)

          entry = Entry.find_by(account_id: body.dig("account", "id"))
          expect(entry.kind).to eq("initial_balance")
          expect(entry.amount_cents).to eq(100_000)
        end
      end

      response "401", "требуется вход" do
        schema "$ref" => "#/components/schemas/Error"

        let(:account) do
          { kind: "money", name: "Наличные", initial_balance_cents: 100_000 }
        end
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

      response "422", "ошибка валидации" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let(:account) do
          { kind: "money", name: "", initial_balance_cents: 100_000 }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |response|
          expect(response).to have_http_status(:unprocessable_content)
          expect(response.parsed_body).to include(
            "error" => include(
              "code" => "validation_failed",
              "details" => include(include("field" => "name")),
              "request_id" => be_present
            )
          )
        end
      end

      it "создаёт кредитный счёт с отрицательным балансом долга" do
        user = User.create!(
          email: "credit@example.test",
          password: TestCredentials::CURRENT,
          email_confirmed_at: Time.current
        )
        csrf_token = sign_in_as(user)

        post "/api/v1/accounts",
             params: { account: { kind: "credit", name: "Кредитка", initial_balance_cents: 50_000 } },
             headers: { "X-CSRF-Token" => csrf_token }

        expect(response).to have_http_status(:created)
        expect(response.parsed_body.dig("account", "balance_cents")).to eq(-50_000)
      end

      it "отклоняет отрицательный начальный остаток" do
        user = User.create!(
          email: "negative@example.test",
          password: TestCredentials::CURRENT,
          email_confirmed_at: Time.current
        )
        csrf_token = sign_in_as(user)

        post "/api/v1/accounts",
             params: { account: { kind: "money", name: "Наличные", initial_balance_cents: -100 } },
             headers: { "X-CSRF-Token" => csrf_token }

        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body.dig("error", "details")).to include(
          include("field" => "initial_balance_cents")
        )
      end

      it "отклоняет неизвестный вид счёта" do
        user = User.create!(
          email: "kind@example.test",
          password: TestCredentials::CURRENT,
          email_confirmed_at: Time.current
        )
        csrf_token = sign_in_as(user)

        post "/api/v1/accounts",
             params: { account: { kind: "savings", name: "Вклад", initial_balance_cents: 0 } },
             headers: { "X-CSRF-Token" => csrf_token }

        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body.dig("error", "details")).to include(
          include("field" => "kind")
        )
      end

      it "не создаёт запись истории при нулевом начальном остатке" do
        user = User.create!(
          email: "zero@example.test",
          password: TestCredentials::CURRENT,
          email_confirmed_at: Time.current
        )
        csrf_token = sign_in_as(user)

        post "/api/v1/accounts",
             params: { account: { kind: "money", name: "Наличные", initial_balance_cents: 0 } },
             headers: { "X-CSRF-Token" => csrf_token }

        expect(response).to have_http_status(:created)
        account_id = response.parsed_body.dig("account", "id")
        expect(Entry.where(account_id: account_id)).to be_empty
      end
    end
  end
end

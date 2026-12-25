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
    required: %w[id kind name balance_cents archived_at],
    properties: {
      id: { type: :integer },
      kind: { type: :string, enum: %w[money credit] },
      name: { type: :string },
      balance_cents: { type: :integer },
      archived_at: { type: :string, format: "date-time", nullable: true }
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

      it "создаёт отдельную запись истории при нулевом начальном остатке" do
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
        expect(response.parsed_body.dig("account", "balance_cents")).to eq(0)
        account_id = response.parsed_body.dig("account", "id")
        expect(Entry.where(account_id: account_id).pluck(:kind, :amount_cents)).to eq([ [ "initial_balance", 0 ] ])

        get "/api/v1/accounts/#{account_id}/entries"
        expect(response).to have_http_status(:ok)
        expect(response.parsed_body.fetch("entries")).to include(
          include("kind" => "initial_balance", "amount_cents" => 0)
        )
      end
    end
  end

  path "/api/v1/accounts/archived" do
    get "Список архивных счетов" do
      operationId "listArchivedAccounts"
      tags "Accounts"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      response "200", "архивные счета пользователя" do
        schema type: :object,
               required: %w[accounts total_balance_cents],
               properties: {
                 accounts: { type: :array, items: account_schema },
                 total_balance_cents: { type: :integer }
               }

        let!(:user) do
          User.create!(
            email: "archived@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:archived_account) do
          user.accounts.create!(kind: :money, name: "Архив", initial_balance_cents: 100_000, archived_at: Time.current)
        end
        let!(:active_account) { user.accounts.create!(kind: :money, name: "Активный", initial_balance_cents: 0) }

        before { sign_in_as(user) }

        run_test! do |response|
          body = response.parsed_body
          expect(body.fetch("accounts").map { |account| account["id"] }).to eq([ archived_account.id ])
          expect(body.fetch("total_balance_cents")).to eq(100_000)
        end
      end
    end
  end

  path "/api/v1/accounts/{id}/archive" do
    parameter name: :id, in: :path, required: true, schema: { type: :integer }

    patch "Архивация счёта" do
      operationId "archiveAccount"
      tags "Accounts"
      produces "application/json"
      security [ { SessionCookie: [] } ]
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "200", "счёт архивирован, история сохранена" do
        schema type: :object,
               required: %w[account],
               properties: { account: account_schema }

        let!(:user) do
          User.create!(
            email: "archive-owner@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 25_000) }
        let(:id) { account.id }
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |response|
          expect(response.parsed_body.dig("account", "archived_at")).to be_present

          get "/api/v1/accounts"
          expect(self.response.parsed_body.fetch("accounts")).to be_empty

          get "/api/v1/accounts/#{account.id}/entries"
          entries = self.response.parsed_body.fetch("entries")
          expect(entries.map { |entry| entry["kind"] }).to eq([ "initial_balance" ])
          expect(entries.first.fetch("amount_cents")).to eq(25_000)
        end
      end

      response "404", "счёт другого пользователя не найден" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:owner) do
          User.create!(
            email: "account-owner@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:other_user) do
          User.create!(
            email: "account-other@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { owner.accounts.create!(kind: :money, name: "Чужой", initial_balance_cents: 0) }
        let(:id) { account.id }
        let(:"X-CSRF-Token") { sign_in_as(other_user) }

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("not_found")
          expect(account.reload.archived_at).to be_nil
        end
      end
    end
  end

  path "/api/v1/accounts/{id}/unarchive" do
    parameter name: :id, in: :path, required: true, schema: { type: :integer }

    patch "Разархивация счёта" do
      operationId "unarchiveAccount"
      tags "Accounts"
      produces "application/json"
      security [ { SessionCookie: [] } ]
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "200", "счёт возвращён в активные" do
        schema type: :object,
               required: %w[account],
               properties: { account: account_schema }

        let!(:user) do
          User.create!(
            email: "unarchive-owner@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) do
          user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 25_000, archived_at: Time.current)
        end
        let(:id) { account.id }
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |response|
          expect(response.parsed_body.dig("account", "archived_at")).to be_nil
          expect(account.reload.archived_at).to be_nil

          get "/api/v1/accounts"
          expect(self.response.parsed_body.fetch("accounts").map { |a| a["id"] }).to eq([ account.id ])
        end
      end

      response "404", "счёт другого пользователя не найден" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:owner) do
          User.create!(
            email: "unarchive-owner@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:other_user) do
          User.create!(
            email: "unarchive-other@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { owner.accounts.create!(kind: :money, name: "Чужой", initial_balance_cents: 0, archived_at: Time.current) }
        let(:id) { account.id }
        let(:"X-CSRF-Token") { sign_in_as(other_user) }

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("not_found")
          expect(account.reload.archived_at).to be_present
        end
      end

      it "не меняет уже активный счёт" do
        user = User.create!(
          email: "unarchive-active@example.test",
          password: TestCredentials::CURRENT,
          email_confirmed_at: Time.current
        )
        account = user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 0)
        csrf_token = sign_in_as(user)

        patch "/api/v1/accounts/#{account.id}/unarchive", headers: { "X-CSRF-Token" => csrf_token }

        expect(response).to have_http_status(:ok)
        expect(response.parsed_body.dig("account", "archived_at")).to be_nil
      end
    end
  end

  path "/api/v1/accounts/{id}" do
    parameter name: :id, in: :path, required: true, schema: { type: :integer }

    delete "Удаление пустого счёта" do
      operationId "deleteAccount"
      tags "Accounts"
      produces "application/json"
      security [ { SessionCookie: [] } ]
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "204", "счёт с нулевым начальным остатком удалён" do
        let!(:user) do
          User.create!(
            email: "delete-owner@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :money, name: "Пустой", initial_balance_cents: 0) }
        let(:id) { account.id }
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do
          expect(Account.exists?(account.id)).to be(false)
        end
      end

      response "409", "счёт с историей нельзя удалить" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "nonempty-owner@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :money, name: "С начальным остатком", initial_balance_cents: 1) }
        let(:id) { account.id }
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |response|
          expect(response.parsed_body).to include(
            "error" => include(
              "code" => "conflict",
              "message" => be_present,
              "details" => [],
              "request_id" => be_present
            )
          )
          expect(account.reload).to be_present
          expect(account.entries.pluck(:kind)).to eq([ "initial_balance" ])
        end

        it "не удаляет счёт, на который был перевод" do
          user = User.create!(
            email: "incoming-transfer-owner@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
          source = user.accounts.create!(kind: :money, name: "Источник", initial_balance_cents: 2)
          destination = user.accounts.create!(kind: :money, name: "Получатель", initial_balance_cents: 0)
          user.entries.create!(
            account: source,
            transfer_account: destination,
            kind: :transfer,
            amount_cents: 1,
            occurred_on: Date.current
          )
          csrf_token = sign_in_as(user)

          delete "/api/v1/accounts/#{destination.id}", headers: { "X-CSRF-Token" => csrf_token }

          expect(response).to have_http_status(:conflict)
          expect(response.parsed_body.dig("error", "code")).to eq("conflict")
          expect(Account.exists?(destination.id)).to be(true)
        end

        it "не удаляет счёт с фактической операцией" do
          user = User.create!(
            email: "operation-account-owner@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
          account = user.accounts.create!(kind: :money, name: "С операцией", initial_balance_cents: 0)
          user.entries.create!(
            account:,
            kind: :income,
            income_source: user.income_sources.create!(name: "Возврат"),
            amount_cents: 1,
            occurred_on: Date.current
          )
          csrf_token = sign_in_as(user)

          delete "/api/v1/accounts/#{account.id}", headers: { "X-CSRF-Token" => csrf_token }

          expect(response).to have_http_status(:conflict)
          expect(Account.exists?(account.id)).to be(true)
        end

        it "не удаляет счёт, с которого был перевод" do
          user = User.create!(
            email: "outgoing-transfer-owner@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
          source = user.accounts.create!(kind: :money, name: "Источник", initial_balance_cents: 2)
          destination = user.accounts.create!(kind: :money, name: "Получатель", initial_balance_cents: 0)
          user.entries.create!(
            account: source,
            transfer_account: destination,
            kind: :transfer,
            amount_cents: 1,
            occurred_on: Date.current
          )
          csrf_token = sign_in_as(user)

          delete "/api/v1/accounts/#{source.id}", headers: { "X-CSRF-Token" => csrf_token }

          expect(response).to have_http_status(:conflict)
          expect(Account.exists?(source.id)).to be(true)
        end
      end

      response "404", "счёт другого пользователя не найден" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:owner) do
          User.create!(
            email: "delete-account-owner@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:other_user) do
          User.create!(
            email: "delete-account-other@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { owner.accounts.create!(kind: :money, name: "Чужой", initial_balance_cents: 0) }
        let(:id) { account.id }
        let(:"X-CSRF-Token") { sign_in_as(other_user) }

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("not_found")
          expect(Account.exists?(account.id)).to be(true)
        end
      end
    end
  end
end

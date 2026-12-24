require "swagger_helper"

RSpec.describe "Entries", type: :request do
  def sign_in_as(user)
    get "/api/v1/csrf-token"
    post "/api/v1/session",
         params: { session: { email: user.email, password: TestCredentials::CURRENT } },
         headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
    get "/api/v1/csrf-token"
    response.parsed_body.fetch("csrf_token")
  end

  entry_schema = {
    type: :object,
    required: %w[id kind account_id account_name amount_cents occurred_on expense_category_id
                 expense_category_name income_source_id income_source_name],
    properties: {
      id: { type: :integer },
      kind: { type: :string, enum: %w[initial_balance income expense transfer] },
      account_id: { type: :integer },
      account_name: { type: :string },
      amount_cents: { type: :integer },
      occurred_on: { type: :string, format: :date },
      expense_category_id: { type: :integer, nullable: true },
      expense_category_name: { type: :string, nullable: true },
      income_source_id: { type: :integer, nullable: true },
      income_source_name: { type: :string, nullable: true }
    }
  }

  path "/api/v1/entries" do
    get "Общая лента операций пользователя" do
      operationId "listEntries"
      tags "Entries"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      response "200", "список операций пользователя" do
        schema type: :object, required: %w[entries], properties: {
          entries: { type: :array, items: entry_schema }
        }

        let!(:user) do
          User.create!(
            email: "feed@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :money, name: "Наличные", initial_balance_cents: 10_000) }
        let!(:category) { user.expense_categories.create!(name: "Продукты") }
        let!(:entry) do
          user.entries.create!(
            account:,
            kind: :expense,
            amount_cents: 1_250,
            occurred_on: Date.current,
            expense_category: category
          )
        end
        before { category.update!(archived_at: Time.current) }
        let!(:other_user) do
          User.create!(
            email: "another@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:other_account) do
          other_user.accounts.create!(kind: :money, name: "Чужой счёт", initial_balance_cents: 2_000)
        end
        let!(:other_category) { other_user.expense_categories.create!(name: "Чужая категория") }
        let!(:other_entry) do
          other_user.entries.create!(
            account: other_account,
            kind: :expense,
            amount_cents: 1_000,
            occurred_on: Date.current,
            expense_category: other_category
          )
        end

        before { sign_in_as(user) }

        run_test! do |response|
          ids = response.parsed_body.fetch("entries").map { |item| item.fetch("id") }
          expect(ids).to include(entry.id)
          expect(ids).not_to include(other_entry.id)
        end
      end
    end

    post "Создание дохода или расхода" do
      operationId "createEntry"
      tags "Entries"
      consumes "application/json"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      parameter name: :entry, in: :body, schema: {
        type: :object,
        required: %w[kind account_id amount_cents occurred_on],
        properties: {
          kind: { type: :string, enum: %w[income expense] },
          account_id: { type: :integer },
          amount_cents: { type: :integer, minimum: 1 },
          occurred_on: { type: :string, format: :date },
          expense_category_id: { type: :integer },
          income_source_id: { type: :integer }
        }
      }
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "201", "расход уменьшает баланс счёта" do
        schema type: :object, required: %w[entry], properties: { entry: entry_schema }

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :money, name: "Наличные", initial_balance_cents: 10_000) }
        let!(:category) { user.expense_categories.create!(name: "Продукты") }
        let(:entry) do
          {
            kind: "expense",
            account_id: account.id,
            amount_cents: 1_250,
            occurred_on: "2026-12-24",
            expense_category_id: category.id
          }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |created_response|
          payload = created_response.parsed_body.fetch("entry")
          expect(payload).to include(
            "kind" => "expense",
            "account_id" => account.id,
            "account_name" => "Наличные",
            "amount_cents" => 1_250,
            "occurred_on" => "2026-12-24",
            "expense_category_id" => category.id,
            "expense_category_name" => "Продукты",
            "income_source_id" => nil,
            "income_source_name" => nil
          )

          get "/api/v1/accounts"
          expect(response.parsed_body.dig("accounts", 0, "balance_cents")).to eq(8_750)
        end
      end

      response "422", "ошибка валидации возвращается в общем формате" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "invalid@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :money, name: "Наличные", initial_balance_cents: 0) }
        let!(:category) { user.expense_categories.create!(name: "Продукты") }
        let(:entry) do
          {
            kind: "expense",
            account_id: account.id,
            amount_cents: 100,
            occurred_on: "2026-12-24",
            expense_category_id: category.id
          }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |response|
          expect(response).to have_http_status(:unprocessable_content)
          expect(response.parsed_body).to include(
            "error" => include(
              "code" => "validation_failed",
              "message" => be_present,
              "details" => include(include("field" => "account_id")),
              "request_id" => be_present
            )
          )
        end
      end

      response "422", "архивная категория не выбирается для новой операции" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "archived-category@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :money, name: "Наличные", initial_balance_cents: 0) }
        let!(:category) do
          user.expense_categories.create!(name: "Старая категория").tap do |item|
            item.update!(archived_at: Time.current)
          end
        end
        let(:entry) do
          {
            kind: "expense",
            account_id: account.id,
            amount_cents: 100,
            occurred_on: "2026-12-24",
            expense_category_id: category.id
          }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |response|
          expect(response.parsed_body).to include(
            "error" => include(
              "code" => "validation_failed",
              "details" => include(include("field" => "expense_category_id")),
              "request_id" => be_present
            )
          )
        end
      end

      response "201", "покупка по кредитному счёту учитывается как расход" do
        schema type: :object, required: %w[entry], properties: { entry: entry_schema }

        let!(:user) do
          User.create!(
            email: "credit-entry@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :credit, name: "Кредитка", initial_balance_cents: 20_000) }
        let!(:category) { user.expense_categories.create!(name: "Покупки") }
        let(:entry) do
          {
            kind: "expense",
            account_id: account.id,
            amount_cents: 5_000,
            occurred_on: "2026-12-24",
            expense_category_id: category.id
          }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |created_response|
          expect(created_response.parsed_body.dig("entry", "kind")).to eq("expense")
          get "/api/v1/accounts"
          expect(response.parsed_body.dig("accounts", 0, "balance_cents")).to eq(-25_000)
        end
      end

      response "201", "доход увеличивает баланс денежного счёта" do
        schema type: :object, required: %w[entry], properties: { entry: entry_schema }

        let!(:user) do
          User.create!(
            email: "income-entry@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :money, name: "Карта", initial_balance_cents: 0) }
        let!(:source) { user.income_sources.create!(name: "Зарплата") }
        let(:entry) do
          {
            kind: "income",
            account_id: account.id,
            amount_cents: 100_000,
            occurred_on: "2026-12-24",
            income_source_id: source.id
          }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |created_response|
          expect(created_response.parsed_body.dig("entry", "income_source_name")).to eq("Зарплата")
          get "/api/v1/accounts"
          expect(response.parsed_body.dig("accounts", 0, "balance_cents")).to eq(100_000)
        end
      end
    end
  end

  path "/api/v1/accounts/{account_id}/entries" do
    get "История операций счёта" do
      operationId "listAccountEntries"
      tags "Entries"
      produces "application/json"
      security [ { SessionCookie: [] } ]
      parameter name: :account_id, in: :path, required: true, schema: { type: :integer }

      response "200", "история счёта принадлежит текущему пользователю" do
        schema type: :object, required: %w[entries], properties: {
          entries: { type: :array, items: entry_schema }
        }

        let!(:user) do
          User.create!(
            email: "history@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :money, name: "Наличные", initial_balance_cents: 10_000) }
        let!(:category) { user.expense_categories.create!(name: "Продукты") }
        let!(:entry) do
          user.entries.create!(
            account:,
            kind: :expense,
            amount_cents: 1_250,
            occurred_on: Date.current,
            expense_category: category
          )
        end
        let(:account_id) { account.id }

        before { sign_in_as(user) }

        run_test! do |response|
          ids = response.parsed_body.fetch("entries").map { |item| item.fetch("id") }
          expect(ids).to include(entry.id)
          expect(ids.size).to eq(2)
        end
      end
    end
  end

  path "/api/v1/entries/{id}" do
    delete "Отмена операции" do
      operationId "cancelEntry"
      tags "Entries"
      produces "application/json"
      security [ { SessionCookie: [] } ]
      parameter name: :id, in: :path, required: true, schema: { type: :integer }
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "204", "отменённый расход больше не влияет на баланс и историю" do
        let!(:user) do
          User.create!(
            email: "cancel@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :money, name: "Наличные", initial_balance_cents: 10_000) }
        let!(:category) { user.expense_categories.create!(name: "Возвращённая покупка") }
        let!(:operation) do
          user.entries.create!(
            account:,
            kind: :expense,
            amount_cents: 1_250,
            occurred_on: Date.current,
            expense_category: category
          )
        end
        let(:id) { operation.id }
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do
          get "/api/v1/accounts"
          expect(response.parsed_body.dig("accounts", 0, "balance_cents")).to eq(10_000)
          get "/api/v1/entries"
          expect(response.parsed_body.fetch("entries").map { |item| item.fetch("id") }).not_to include(operation.id)
        end
      end
    end

    patch "Редактирование дохода или расхода" do
      operationId "updateEntry"
      tags "Entries"
      consumes "application/json"
      produces "application/json"
      security [ { SessionCookie: [] } ]
      parameter name: :id, in: :path, required: true, schema: { type: :integer }
      parameter name: :entry, in: :body, schema: {
        type: :object,
        properties: {
          kind: { type: :string, enum: %w[income expense] },
          account_id: { type: :integer },
          amount_cents: { type: :integer, minimum: 1 },
          occurred_on: { type: :string, format: :date },
          expense_category_id: { type: :integer, nullable: true },
          income_source_id: { type: :integer, nullable: true }
        }
      }
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "200", "изменение суммы обновляет баланс и запись истории" do
        schema type: :object, required: %w[entry], properties: { entry: entry_schema }

        let!(:user) do
          User.create!(
            email: "edit@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :money, name: "Наличные", initial_balance_cents: 10_000) }
        let!(:category) { user.expense_categories.create!(name: "Продукты") }
        let!(:operation) do
          user.entries.create!(
            account:,
            kind: :expense,
            amount_cents: 1_250,
            occurred_on: Date.current,
            expense_category: category
          )
        end
        let(:id) { operation.id }
        let(:entry) { { amount_cents: 750, occurred_on: "2026-12-23" } }
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |updated_response|
          expect(updated_response.parsed_body.dig("entry", "amount_cents")).to eq(750)
          expect(updated_response.parsed_body.dig("entry", "occurred_on")).to eq("2026-12-23")

          get "/api/v1/accounts/#{account.id}/entries"
          account_entry = response.parsed_body.fetch("entries").find { |item| item.fetch("id") == operation.id }
          expect(account_entry.fetch("amount_cents")).to eq(750)
          get "/api/v1/entries"
          feed_entry = response.parsed_body.fetch("entries").find { |item| item.fetch("id") == operation.id }
          expect(feed_entry.fetch("amount_cents")).to eq(750)
          get "/api/v1/accounts"
          expect(response.parsed_body.dig("accounts", 0, "balance_cents")).to eq(9_250)
        end
      end
    end
  end
end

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
                 expense_category_name income_source_id income_source_name transfer_account_id
                 transfer_account_name],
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
      income_source_name: { type: :string, nullable: true },
      transfer_account_id: { type: :integer, nullable: true },
      transfer_account_name: { type: :string, nullable: true },
      description: { type: :string, nullable: true, maxLength: 255 }
    }
  }

  path "/api/v1/entries" do
    get "Общая лента операций пользователя" do
      operationId "listEntries"
      tags "Entries"
      produces "application/json"
      security [ { SessionCookie: [] } ]
      parameter name: :account_id, in: :query, required: false, schema: { type: :integer }
      parameter name: :expense_category_id, in: :query, required: false, schema: { type: :integer }
      parameter name: :income_source_id, in: :query, required: false, schema: { type: :integer }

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
        let!(:transfer_account) do
          user.accounts.create!(kind: :money, name: "Копилка", initial_balance_cents: 2_000)
        end
        let!(:income_entry) do
          user.entries.create!(
            account:, kind: :income, income_source: user.income_sources.create!(name: "Зарплата"),
            amount_cents: 5_000, occurred_on: Date.current
          )
        end
        let!(:transfer_entry) do
          user.entries.create!(
            account:, transfer_account:, kind: :transfer, amount_cents: 1_000, occurred_on: Date.current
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
          kinds = response.parsed_body.fetch("entries").map { |item| item.fetch("kind") }
          expect(kinds).to include("income", "expense", "transfer")
        end
      end

      response "200", "список операций пользователя" do
        schema type: :object, required: %w[entries], properties: {
          entries: { type: :array, items: entry_schema }
        }

        let!(:user) do
          User.create!(
            email: "feed-account-filter@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:source_account) { user.accounts.create!(kind: :money, name: "Источник", initial_balance_cents: 10_000) }
        let!(:target_account) { user.accounts.create!(kind: :money, name: "Получатель", initial_balance_cents: 1_000) }
        let!(:other_account) { user.accounts.create!(kind: :money, name: "Другой", initial_balance_cents: 0) }
        let!(:outgoing_transfer) do
          user.entries.create!(
            account: source_account, transfer_account: target_account, kind: :transfer,
            amount_cents: 1_000, occurred_on: Date.current
          )
        end
        let!(:incoming_transfer) do
          user.entries.create!(
            account: other_account, transfer_account: source_account, kind: :transfer,
            amount_cents: 500, occurred_on: Date.current
          )
        end
        let!(:unrelated_entry) do
          user.entries.create!(
            account: other_account, kind: :income, income_source: user.income_sources.create!(name: "Доход"),
            amount_cents: 2_000, occurred_on: Date.current
          )
        end
        let(:account_id) { source_account.id }

        before { sign_in_as(user) }

        run_test! do |response|
          ids = response.parsed_body.fetch("entries").map { |item| item.fetch("id") }
          expect(ids).to contain_exactly(
            outgoing_transfer.id,
            incoming_transfer.id
          )

          get "/api/v1/entries", params: { account_id: target_account.id }
          target_ids = self.response.parsed_body.fetch("entries").map { |item| item.fetch("id") }
          expect(target_ids).to contain_exactly(
            outgoing_transfer.id
          )
        end
      end

      response "200", "список операций пользователя" do
        schema type: :object, required: %w[entries], properties: {
          entries: { type: :array, items: entry_schema }
        }

        let!(:user) do
          User.create!(
            email: "feed-category-filter@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 10_000) }
        let!(:category) { user.expense_categories.create!(name: "Продукты") }
        let!(:other_category) { user.expense_categories.create!(name: "Транспорт") }
        let!(:matching_entry) do
          user.entries.create!(
            account:, kind: :expense, expense_category: category, amount_cents: 1_000, occurred_on: Date.current
          )
        end
        let!(:other_entry) do
          user.entries.create!(
            account:, kind: :expense, expense_category: other_category, amount_cents: 500, occurred_on: Date.current
          )
        end
        let!(:income_entry) do
          user.entries.create!(
            account:, kind: :income, income_source: user.income_sources.create!(name: "Доход"),
            amount_cents: 2_000, occurred_on: Date.current
          )
        end
        let(:expense_category_id) { category.id }

        before { sign_in_as(user) }

        run_test! do |response|
          ids = response.parsed_body.fetch("entries").map { |item| item.fetch("id") }
          expect(ids).to contain_exactly(matching_entry.id)
        end
      end

      response "200", "лента фильтруется по источнику дохода" do
        schema type: :object, required: %w[entries], properties: {
          entries: { type: :array, items: entry_schema }
        }

        let!(:user) do
          User.create!(
            email: "feed-source-filter@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 0) }
        let!(:source) { user.income_sources.create!(name: "Зарплата") }
        let!(:other_source) { user.income_sources.create!(name: "Подарок") }
        let!(:matching_entry) do
          user.entries.create!(
            account:, kind: :income, income_source: source, amount_cents: 1_000, occurred_on: Date.current
          )
        end
        let!(:other_entry) do
          user.entries.create!(
            account:, kind: :income, income_source: other_source, amount_cents: 2_000, occurred_on: Date.current
          )
        end
        let!(:expense_entry) do
          user.entries.create!(
            account:, kind: :expense, expense_category: user.expense_categories.create!(name: "Еда"),
            amount_cents: 500, occurred_on: Date.current
          )
        end
        let(:income_source_id) { source.id }

        before { sign_in_as(user) }

        run_test! do |response|
          ids = response.parsed_body.fetch("entries").map { |item| item.fetch("id") }
          expect(ids).to contain_exactly(matching_entry.id)
        end
      end
    end

    post "Создание дохода, расхода или перевода" do
      operationId "createEntry"
      tags "Entries"
      consumes "application/json"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      parameter name: :entry, in: :body, schema: {
        type: :object,
        required: %w[kind account_id amount_cents occurred_on],
        properties: {
          kind: { type: :string, enum: %w[income expense transfer] },
          account_id: { type: :integer },
          amount_cents: { type: :integer, minimum: 1 },
          occurred_on: { type: :string, format: :date },
          expense_category_id: { type: :integer },
          income_source_id: { type: :integer },
          transfer_account_id: { type: :integer },
          description: { type: :string, maxLength: 255 }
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
            expense_category_id: category.id,
            description: "а" * 255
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
            "income_source_name" => nil,
            "description" => "а" * 255
          )

          get "/api/v1/accounts"
          expect(response.parsed_body.dig("accounts", 0, "balance_cents")).to eq(8_750)
        end
      end

      response "201", "перевод — одна запись в ленте и истории обоих счетов" do
        schema type: :object, required: %w[entry], properties: { entry: entry_schema }

        let!(:user) do
          User.create!(
            email: "transfer-create@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:source_account) do
          user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 10_000)
        end
        let!(:destination_account) do
          user.accounts.create!(kind: :money, name: "Копилка", initial_balance_cents: 2_000)
        end
        let(:entry) do
          {
            kind: "transfer",
            account_id: source_account.id,
            transfer_account_id: destination_account.id,
            amount_cents: 2_500,
            occurred_on: "2026-12-24"
          }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |created_response|
          payload = created_response.parsed_body.fetch("entry")
          expect(payload).to include(
            "kind" => "transfer",
            "account_id" => source_account.id,
            "account_name" => "Кошелёк",
            "transfer_account_id" => destination_account.id,
            "transfer_account_name" => "Копилка",
            "amount_cents" => 2_500,
            "occurred_on" => "2026-12-24"
          )
          expect(user.entries.where(kind: :transfer).count).to eq(1)

          [ source_account, destination_account ].each do |account|
            get "/api/v1/accounts/#{account.id}/entries"
            expect(response.parsed_body.fetch("entries").map { |item| item.fetch("id") }).to include(payload.fetch("id"))
          end
          get "/api/v1/entries"
          expect(response.parsed_body.fetch("entries").count { |item| item.fetch("id") == payload.fetch("id") }).to eq(1)
          get "/api/v1/accounts"
          balances = response.parsed_body.fetch("accounts").to_h { |account| [ account.fetch("id"), account.fetch("balance_cents") ] }
          expect(balances).to include(source_account.id => 7_500, destination_account.id => 4_500)
        end
      end

      response "201", "выдача займа записывается как перевод, а не доход" do
        schema type: :object, required: %w[entry], properties: { entry: entry_schema }

        let!(:user) do
          User.create!(
            email: "loan-disbursement@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:credit_account) { user.accounts.create!(kind: :credit, name: "Займ", initial_balance_cents: 0) }
        let!(:money_account) { user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 0) }
        let(:entry) do
          {
            kind: "transfer",
            account_id: credit_account.id,
            transfer_account_id: money_account.id,
            amount_cents: 25_000,
            occurred_on: "2026-12-24"
          }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |created_response|
          payload = created_response.parsed_body.fetch("entry")
          expect(payload.fetch("kind")).to eq("transfer")
          expect(credit_account.reload.balance_cents).to eq(-25_000)
          expect(money_account.reload.balance_cents).to eq(25_000)
          get "/api/v1/entries"
          expect(response.parsed_body.fetch("entries").map { |item| item.fetch("kind") }).not_to include("income")
        end
      end

      response "201", "погашение тела займа записывается как перевод" do
        schema type: :object, required: %w[entry], properties: { entry: entry_schema }

        let!(:user) do
          User.create!(
            email: "loan-repayment@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:money_account) { user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 10_000) }
        let!(:credit_account) { user.accounts.create!(kind: :credit, name: "Займ", initial_balance_cents: 5_000) }
        let(:entry) do
          {
            kind: "transfer",
            account_id: money_account.id,
            transfer_account_id: credit_account.id,
            amount_cents: 5_000,
            occurred_on: "2026-12-24"
          }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |created_response|
          expect(created_response.parsed_body.dig("entry", "kind")).to eq("transfer")
          expect(money_account.reload.balance_cents).to eq(5_000)
          expect(credit_account.reload.balance_cents).to eq(0)
        end
      end

      response "422", "перевод на тот же счёт запрещён" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "transfer-same-account@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 10_000) }
        let(:entry) do
          {
            kind: "transfer",
            account_id: account.id,
            transfer_account_id: account.id,
            amount_cents: 1_000,
            occurred_on: "2026-12-24"
          }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("validation_failed")
          expect(response.parsed_body.dig("error", "details")).to include(include("field" => "transfer_account_id"))
          expect(user.entries.where(kind: :transfer)).to be_empty
        end
      end

      response "422", "описание операции длиннее 255 символов отклонено" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "entry-description-too-long@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 10_000) }
        let!(:category) { user.expense_categories.create!(name: "Еда") }
        let(:entry) do
          {
            kind: "expense",
            account_id: account.id,
            amount_cents: 1_000,
            occurred_on: "2026-12-24",
            expense_category_id: category.id,
            description: "а" * 256
          }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("validation_failed")
          expect(response.parsed_body.dig("error", "details")).to include(include("field" => "description"))
          expect(user.entries.where(kind: :expense)).to be_empty
        end
      end

      response "422", "денежный счёт не может уйти в минус из-за перевода" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "transfer-overdraft@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:source_account) { user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 10_000) }
        let!(:destination_account) { user.accounts.create!(kind: :money, name: "Копилка", initial_balance_cents: 0) }
        let(:entry) do
          {
            kind: "transfer",
            account_id: source_account.id,
            transfer_account_id: destination_account.id,
            amount_cents: 10_001,
            occurred_on: "2026-12-24"
          }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("validation_failed")
          expect(response.parsed_body.dig("error", "details")).to include(include("field" => "account_id"))
          expect(source_account.reload.balance_cents).to eq(10_000)
          expect(destination_account.reload.balance_cents).to eq(0)
        end
      end

      response "422", "погашение кредитного счёта не превышает сумму долга" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "transfer-credit-overpayment@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:source_account) { user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 10_000) }
        let!(:credit_account) { user.accounts.create!(kind: :credit, name: "Займ", initial_balance_cents: 5_000) }
        let(:entry) do
          {
            kind: "transfer",
            account_id: source_account.id,
            transfer_account_id: credit_account.id,
            amount_cents: 5_001,
            occurred_on: "2026-12-24"
          }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("validation_failed")
          expect(response.parsed_body.dig("error", "details")).to include(include("field" => "transfer_account_id"))
          expect(source_account.reload.balance_cents).to eq(10_000)
          expect(credit_account.reload.balance_cents).to eq(-5_000)
        end
      end

      response "404", "перевод на чужой счёт не раскрывает его существование" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "transfer-owner@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:other_user) do
          User.create!(
            email: "transfer-other-owner@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:source_account) { user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 10_000) }
        let!(:foreign_account) { other_user.accounts.create!(kind: :money, name: "Чужой счёт", initial_balance_cents: 0) }
        let(:entry) do
          {
            kind: "transfer",
            account_id: source_account.id,
            transfer_account_id: foreign_account.id,
            amount_cents: 1_000,
            occurred_on: "2026-12-24"
          }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |response|
          expect(response.parsed_body).to include(
            "error" => include(
              "code" => "not_found",
              "message" => be_present,
              "details" => be_empty,
              "request_id" => be_present
            )
          )
          expect(user.entries.where(kind: :transfer)).to be_empty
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

      response "422", "операция на архивный счёт запрещена" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "archived-account@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) do
          user.accounts.create!(kind: :money, name: "Архивный", initial_balance_cents: 0).tap do |item|
            item.update!(archived_at: Time.current)
          end
        end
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
          expect(response.parsed_body).to include(
            "error" => include(
              "code" => "validation_failed",
              "details" => include(include("field" => "account_id")),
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
    delete "Удаление дохода, расхода или перевода" do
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

      response "204", "удаление перевода восстанавливает балансы обеих сторон" do
        let!(:user) do
          User.create!(
            email: "transfer-delete@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:source_account) { user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 10_000) }
        let!(:destination_account) { user.accounts.create!(kind: :money, name: "Копилка", initial_balance_cents: 2_000) }
        let!(:operation) do
          user.entries.create!(
            account: source_account,
            transfer_account: destination_account,
            kind: :transfer,
            amount_cents: 2_500,
            occurred_on: Date.current
          )
        end
        let(:id) { operation.id }
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do
          expect(source_account.reload.balance_cents).to eq(10_000)
          expect(destination_account.reload.balance_cents).to eq(2_000)
          [ source_account, destination_account ].each do |account|
            get "/api/v1/accounts/#{account.id}/entries"
            expect(response.parsed_body.fetch("entries").map { |item| item.fetch("id") }).not_to include(operation.id)
          end
          get "/api/v1/entries"
          expect(response.parsed_body.fetch("entries").map { |item| item.fetch("id") }).not_to include(operation.id)
        end
      end

      response "422", "удаление перевода не может увести денежный счёт в минус" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "transfer-delete-overdraft@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:source_account) { user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 1_000) }
        let!(:destination_account) { user.accounts.create!(kind: :money, name: "Копилка", initial_balance_cents: 0) }
        let!(:category) { user.expense_categories.create!(name: "Покупка") }
        let!(:operation) do
          user.entries.create!(
            account: source_account,
            transfer_account: destination_account,
            kind: :transfer,
            amount_cents: 1_000,
            occurred_on: Date.current
          )
        end
        let!(:expense) do
          user.entries.create!(
            account: destination_account,
            kind: :expense,
            expense_category: category,
            amount_cents: 1_000,
            occurred_on: Date.current
          )
        end
        let(:id) { operation.id }
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("validation_failed")
          expect(response.parsed_body.dig("error", "details")).to include(include("field" => "account_id"))
          expect(Entry.exists?(operation.id)).to be(true)
        end
      end
    end

    patch "Редактирование дохода, расхода или перевода" do
      operationId "updateEntry"
      tags "Entries"
      consumes "application/json"
      produces "application/json"
      security [ { SessionCookie: [] } ]
      parameter name: :id, in: :path, required: true, schema: { type: :integer }
      parameter name: :entry, in: :body, schema: {
        type: :object,
        properties: {
          kind: { type: :string, enum: %w[income expense transfer] },
          account_id: { type: :integer },
          amount_cents: { type: :integer, minimum: 1 },
          occurred_on: { type: :string, format: :date },
          expense_category_id: { type: :integer, nullable: true },
          income_source_id: { type: :integer, nullable: true },
          transfer_account_id: { type: :integer, nullable: true },
          description: { type: :string, nullable: true, maxLength: 255 }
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
        let(:entry) { { amount_cents: 750, occurred_on: "2026-12-23", description: "Обновлённое описание" } }
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |updated_response|
          expect(updated_response.parsed_body.dig("entry", "amount_cents")).to eq(750)
          expect(updated_response.parsed_body.dig("entry", "occurred_on")).to eq("2026-12-23")
          expect(updated_response.parsed_body.dig("entry", "description")).to eq("Обновлённое описание")

          get "/api/v1/accounts/#{account.id}/entries"
          account_entry = response.parsed_body.fetch("entries").find { |item| item.fetch("id") == operation.id }
          expect(account_entry.fetch("amount_cents")).to eq(750)
          expect(account_entry.fetch("description")).to eq("Обновлённое описание")
          get "/api/v1/entries"
          feed_entry = response.parsed_body.fetch("entries").find { |item| item.fetch("id") == operation.id }
          expect(feed_entry.fetch("amount_cents")).to eq(750)
          expect(feed_entry.fetch("description")).to eq("Обновлённое описание")
          get "/api/v1/accounts"
          expect(response.parsed_body.dig("accounts", 0, "balance_cents")).to eq(9_250)
        end
      end

      response "200", "операция сохраняется с прежней архивной категорией" do
        schema type: :object, required: %w[entry], properties: { entry: entry_schema }

        let!(:user) do
          User.create!(
            email: "edit-archived-category@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:account) { user.accounts.create!(kind: :money, name: "Наличные", initial_balance_cents: 10_000) }
        let!(:category) { user.expense_categories.create!(name: "Такси") }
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
        let(:entry) { { amount_cents: 750, expense_category_id: category.id } }
        let(:"X-CSRF-Token") { sign_in_as(user) }

        before { category.update!(archived_at: Time.current) }

        run_test! do |updated_response|
          expect(updated_response.parsed_body.dig("entry", "amount_cents")).to eq(750)
          expect(updated_response.parsed_body.dig("entry", "expense_category_id")).to eq(category.id)
        end
      end

      response "200", "редактирование перевода обновляет обе стороны одной записи" do
        schema type: :object, required: %w[entry], properties: { entry: entry_schema }

        let!(:user) do
          User.create!(
            email: "transfer-update@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:source_account) { user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 10_000) }
        let!(:old_destination) { user.accounts.create!(kind: :money, name: "Копилка", initial_balance_cents: 2_000) }
        let!(:new_destination) { user.accounts.create!(kind: :money, name: "Резерв", initial_balance_cents: 0) }
        let!(:operation) do
          user.entries.create!(
            account: source_account,
            transfer_account: old_destination,
            kind: :transfer,
            amount_cents: 2_500,
            occurred_on: Date.current
          )
        end
        let(:id) { operation.id }
        let(:entry) do
          {
            amount_cents: 1_500,
            occurred_on: "2026-12-23",
            transfer_account_id: new_destination.id
          }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |updated_response|
          payload = updated_response.parsed_body.fetch("entry")
          expect(payload).to include(
            "id" => operation.id,
            "kind" => "transfer",
            "account_id" => source_account.id,
            "transfer_account_id" => new_destination.id,
            "transfer_account_name" => "Резерв",
            "amount_cents" => 1_500,
            "occurred_on" => "2026-12-23"
          )
          expect(source_account.reload.balance_cents).to eq(8_500)
          expect(old_destination.reload.balance_cents).to eq(2_000)
          expect(new_destination.reload.balance_cents).to eq(1_500)

          [ source_account, new_destination ].each do |account|
            get "/api/v1/accounts/#{account.id}/entries"
            expect(response.parsed_body.fetch("entries").map { |item| item.fetch("id") }).to include(operation.id)
          end
          get "/api/v1/accounts/#{old_destination.id}/entries"
          expect(response.parsed_body.fetch("entries").map { |item| item.fetch("id") }).not_to include(operation.id)
          get "/api/v1/entries"
          expect(response.parsed_body.fetch("entries").count { |item| item.fetch("id") == operation.id }).to eq(1)
        end
      end

      response "200", "редактирование перевода обновляет обе стороны одной записи" do
        schema type: :object, required: %w[entry], properties: { entry: entry_schema }

        let!(:user) do
          User.create!(
            email: "expense-to-transfer@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:source_account) { user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 10_000) }
        let!(:destination_account) { user.accounts.create!(kind: :money, name: "Копилка", initial_balance_cents: 200) }
        let!(:category) { user.expense_categories.create!(name: "Продукты") }
        let!(:operation) do
          user.entries.create!(
            account: source_account,
            kind: :expense,
            expense_category: category,
            amount_cents: 1_250,
            occurred_on: Date.current
          )
        end
        let(:id) { operation.id }
        let(:entry) do
          {
            kind: "transfer",
            transfer_account_id: destination_account.id,
            amount_cents: 750,
            occurred_on: "2026-12-23"
          }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |updated_response|
          payload = updated_response.parsed_body.fetch("entry")
          expect(payload).to include(
            "kind" => "transfer",
            "account_id" => source_account.id,
            "expense_category_id" => nil,
            "expense_category_name" => nil,
            "income_source_id" => nil,
            "income_source_name" => nil,
            "transfer_account_id" => destination_account.id,
            "amount_cents" => 750
          )
          expect(source_account.reload.balance_cents).to eq(9_250)
          expect(destination_account.reload.balance_cents).to eq(950)

          [ source_account, destination_account ].each do |account|
            get "/api/v1/accounts/#{account.id}/entries"
            expect(response.parsed_body.fetch("entries").map { |item| item.fetch("id") }).to include(operation.id)
          end
          get "/api/v1/entries"
          feed_entry = response.parsed_body.fetch("entries").find { |item| item.fetch("id") == operation.id }
          expect(feed_entry).to include("kind" => "transfer", "expense_category_id" => nil)
        end
      end

      response "200", "редактирование перевода обновляет обе стороны одной записи" do
        schema type: :object, required: %w[entry], properties: { entry: entry_schema }

        let!(:user) do
          User.create!(
            email: "income-to-transfer@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:source_account) { user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 10_000) }
        let!(:destination_account) { user.accounts.create!(kind: :money, name: "Копилка", initial_balance_cents: 200) }
        let!(:income_source) { user.income_sources.create!(name: "Возврат") }
        let!(:operation) do
          user.entries.create!(
            account: source_account,
            kind: :income,
            income_source:,
            amount_cents: 500,
            occurred_on: Date.current
          )
        end
        let(:id) { operation.id }
        let(:entry) do
          {
            kind: "transfer",
            transfer_account_id: destination_account.id,
            amount_cents: 250,
            occurred_on: "2026-12-23"
          }
        end
        let(:"X-CSRF-Token") { sign_in_as(user) }

        run_test! do |updated_response|
          payload = updated_response.parsed_body.fetch("entry")
          expect(payload).to include(
            "kind" => "transfer",
            "account_id" => source_account.id,
            "expense_category_id" => nil,
            "expense_category_name" => nil,
            "income_source_id" => nil,
            "income_source_name" => nil,
            "transfer_account_id" => destination_account.id,
            "amount_cents" => 250
          )
          expect(source_account.reload.balance_cents).to eq(9_750)
          expect(destination_account.reload.balance_cents).to eq(450)
        end
      end
    end
  end
end

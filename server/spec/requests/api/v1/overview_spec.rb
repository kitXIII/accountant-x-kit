require "swagger_helper"

RSpec.describe "Monthly overview", type: :request do
  def sign_in_as(user)
    get "/api/v1/csrf-token"
    post "/api/v1/session",
         params: { session: { email: user.email, password: TestCredentials::CURRENT } },
         headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
  end

  path "/api/v1/overview" do
    get "Обзор баланса и денежного потока за текущий месяц" do
      operationId "getMonthlyOverview"
      tags "Overview"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      response "200", "обзор текущего пользователя" do
        schema type: :object,
               required: %w[
                 total_balance_cents month_start month_end month_income_cents
                 month_expense_cents month_cash_flow_cents accounts_count operations_count
               ],
               properties: {
                 total_balance_cents: { type: :integer },
                 month_start: { type: :string, format: :date },
                 month_end: { type: :string, format: :date },
                 month_income_cents: { type: :integer },
                 month_expense_cents: { type: :integer },
                 month_cash_flow_cents: { type: :integer },
                 accounts_count: { type: :integer },
                 operations_count: { type: :integer }
               }

        let!(:user) do
          User.create!(
            email: "overview@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:money_account) do
          user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 10_000)
        end
        let!(:destination_account) do
          user.accounts.create!(kind: :money, name: "Копилка", initial_balance_cents: 5_000)
        end
        let!(:credit_account) do
          user.accounts.create!(kind: :credit, name: "Кредит", initial_balance_cents: 3_000)
        end
        let!(:category) { user.expense_categories.create!(name: "Покупки") }
        let!(:source) { user.income_sources.create!(name: "Зарплата") }

        before do
          user.entries.create!(
            account: money_account,
            kind: :income,
            amount_cents: 1_200,
            occurred_on: Date.current,
            income_source: source
          )
          user.entries.create!(
            account: money_account,
            kind: :expense,
            amount_cents: 350,
            occurred_on: Date.current,
            expense_category: category
          )
          user.entries.create!(
            account: money_account,
            transfer_account: destination_account,
            kind: :transfer,
            amount_cents: 400,
            occurred_on: Date.current
          )
          user.entries.create!(
            account: money_account,
            kind: :income,
            amount_cents: 7_000,
            occurred_on: Date.current.beginning_of_month - 1.day,
            income_source: source
          )
          user.entries.create!(
            account: money_account,
            kind: :expense,
            amount_cents: 6_000,
            occurred_on: Date.current.beginning_of_month - 1.day,
            expense_category: category
          )

          other_user = User.create!(
            email: "other-overview@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
          other_account = other_user.accounts.create!(
            kind: :money,
            name: "Чужой счёт",
            initial_balance_cents: 90_000
          )
          other_source = other_user.income_sources.create!(name: "Чужой доход")
          other_user.entries.create!(
            account: other_account,
            kind: :income,
            amount_cents: 5_000,
            occurred_on: Date.current,
            income_source: other_source
          )
          sign_in_as(user)
        end

        run_test! do |response|
          expect(response.parsed_body).to include(
            "total_balance_cents" => 13_850,
            "month_start" => Date.current.beginning_of_month.iso8601,
            "month_end" => Date.current.end_of_month.iso8601,
            "month_income_cents" => 1_200,
            "month_expense_cents" => 350,
            "month_cash_flow_cents" => 850,
            "accounts_count" => 3,
            "operations_count" => 5
          )
        end
      end

      response "401", "требуется вход" do
        schema "$ref" => "#/components/schemas/Error"

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("unauthorized")
        end
      end

      response "200", "архивные счета не входят в общий баланс и счётчик" do
        schema type: :object,
               required: %w[
                 total_balance_cents month_start month_end month_income_cents
                 month_expense_cents month_cash_flow_cents accounts_count operations_count
               ],
               properties: {
                 total_balance_cents: { type: :integer },
                 month_start: { type: :string, format: :date },
                 month_end: { type: :string, format: :date },
                 month_income_cents: { type: :integer },
                 month_expense_cents: { type: :integer },
                 month_cash_flow_cents: { type: :integer },
                 accounts_count: { type: :integer },
                 operations_count: { type: :integer }
               }

        let!(:user) do
          User.create!(
            email: "overview-archived@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:active_account) do
          user.accounts.create!(kind: :money, name: "Кошелёк", initial_balance_cents: 5_000)
        end
        let!(:archived_account) do
          user.accounts.create!(kind: :money, name: "Архив", initial_balance_cents: 90_000, archived_at: Time.current)
        end

        before { sign_in_as(user) }

        run_test! do |response|
          expect(response.parsed_body).to include(
            "total_balance_cents" => 5_000,
            "accounts_count" => 1,
            "operations_count" => 0
          )
        end
      end
    end
  end
end

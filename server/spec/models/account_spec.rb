require "rails_helper"

RSpec.describe Account, type: :model do
  let(:user) do
    User.create!(
      email: "member@example.test",
      password: TestCredentials::CURRENT,
      email_confirmed_at: Time.current
    )
  end

  describe "#balance_cents" do
    it "считает начальный остаток денежного счёта положительным" do
      account = user.accounts.create!(kind: :money, name: "Наличные", initial_balance_cents: 100_000)

      expect(account.balance_cents).to eq(100_000)
    end

    it "отражает долг кредитного счёта отрицательным балансом" do
      account = user.accounts.create!(kind: :credit, name: "Кредитка", initial_balance_cents: 50_000)

      expect(account.balance_cents).to eq(-50_000)
    end

    it "допускает положительный остаток кредитного счёта" do
      # Переплата (например, возврат) делает баланс кредитного счёта положительным.
      account = user.accounts.create!(kind: :credit, name: "Кредитка", initial_balance_cents: 0)
      source = user.income_sources.create!(name: "Возврат")
      account.entries.create!(user:, kind: :income, amount_cents: 20_000, income_source: source, occurred_on: Date.current)

      expect(account.balance_cents).to eq(20_000)
    end
  end

  describe "начальный остаток" do
    it "фиксируется отдельной записью истории вне доходов и расходов" do
      account = user.accounts.create!(kind: :money, name: "Наличные", initial_balance_cents: 100_000)

      entry = account.entries.first
      expect(entry.kind).to eq("initial_balance")
      expect(entry.amount_cents).to eq(100_000)
    end

    it "фиксирует нулевой начальный остаток отдельной записью" do
      account = user.accounts.create!(kind: :money, name: "Наличные", initial_balance_cents: 0)

      expect(account.entries.pluck(:kind, :amount_cents)).to eq([ [ "initial_balance", 0 ] ])
    end
  end
end

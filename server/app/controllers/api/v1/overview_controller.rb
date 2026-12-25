module Api
  module V1
    class OverviewController < Api::BaseController
      before_action :authenticate_user!

      def show
        month_start = Date.current.beginning_of_month
        month_end = Date.current.end_of_month
        month_entries = current_user.entries.where(occurred_on: month_start..month_end)
        month_income_cents = month_entries.income.sum(:amount_cents)
        month_expense_cents = month_entries.expense.sum(:amount_cents)

        render json: {
          total_balance_cents: current_user.accounts.active.sum(&:balance_cents),
          month_start:,
          month_end:,
          month_income_cents:,
          month_expense_cents:,
          month_cash_flow_cents: month_income_cents - month_expense_cents,
          accounts_count: current_user.accounts.active.count,
          operations_count: current_user.entries.where(kind: %w[income expense transfer]).count
        }
      end
    end
  end
end

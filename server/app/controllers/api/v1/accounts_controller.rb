module Api
  module V1
    class AccountsController < Api::BaseController
      before_action :authenticate_user!

      # Начальный остаток — виртуальный атрибут Account (хранится как запись Entry),
      # поэтому явно включаем его в обёртку параметров: иначе ParamsWrapper
      # отфильтрует его по колонкам модели Account.
      wrap_parameters :account, format: %i[json], include: %i[kind name initial_balance_cents]

      def index
        accounts = current_user.accounts.includes(:entries).order(:id).to_a
        payload = accounts.map { |account| account_payload(account) }

        render json: {
          accounts: payload,
          total_balance_cents: payload.sum { |account| account[:balance_cents] }
        }
      end

      def create
        account = current_user.accounts.new(account_params)
        account.save!

        render json: { account: account_payload(account) }, status: :created
      end

      private

      def account_params
        params.require(:account).permit(:kind, :name, :initial_balance_cents)
      end

      def account_payload(account)
        {
          id: account.id,
          kind: account.kind,
          name: account.name,
          balance_cents: account.balance_cents
        }
      end
    end
  end
end

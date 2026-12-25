module Api
  module V1
    class AccountsController < Api::BaseController
      before_action :authenticate_user!

      # Начальный остаток — виртуальный атрибут Account (хранится как запись Entry),
      # поэтому явно включаем его в обёртку параметров: иначе ParamsWrapper
      # отфильтрует его по колонкам модели Account.
      wrap_parameters :account, format: %i[json], include: %i[kind name initial_balance_cents]

      def index
        accounts = current_user.accounts.active.includes(:entries).order(:id).to_a
        payload = accounts.map { |account| account_payload(account) }

        render json: {
          accounts: payload,
          total_balance_cents: payload.sum { |account| account[:balance_cents] }
        }
      end

      def archived
        accounts = current_user.accounts.archived.includes(:entries).order(:id).to_a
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

      def archive
        account = current_user.accounts.find(params[:id])
        account.update!(archived_at: Time.current) unless account.archived?

        render json: { account: account_payload(account) }
      end

      def unarchive
        account = current_user.accounts.find(params[:id])
        account.update!(archived_at: nil) if account.archived?

        render json: { account: account_payload(account) }
      end

      def destroy
        Account.transaction do
          account = current_user.accounts.lock.find(params[:id])
          if account.entries.where.not(kind: :initial_balance, amount_cents: 0).exists? ||
             account.incoming_transfers.exists?
            raise Api::Error.new(
              code: "conflict",
              status: :conflict,
              message: I18n.t("accounts.delete_conflict")
            )
          end

          account.destroy!
        end

        head :no_content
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
          balance_cents: account.balance_cents,
          archived_at: account.archived_at
        }
      end
    end
  end
end

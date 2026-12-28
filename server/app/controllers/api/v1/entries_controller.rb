module Api
  module V1
    class EntriesController < Api::BaseController
      before_action :authenticate_user!

      wrap_parameters :entry, format: %i[json], include: %i[
        kind account_id transfer_account_id amount_cents occurred_on expense_category_id income_source_id description
      ]

      def index
        entries = current_user.entries.where(kind: %w[income expense transfer])
        if params[:account_id].present?
          entries = entries.where(account_id: params[:account_id]).or(
            current_user.entries.where(kind: %w[income expense transfer], transfer_account_id: params[:account_id])
          )
        end
        if params[:expense_category_id].present?
          entries = entries.where(kind: :expense, expense_category_id: params[:expense_category_id])
        end
        if params[:income_source_id].present?
          entries = entries.where(kind: :income, income_source_id: params[:income_source_id])
        end

        render_entries(entries.includes(:account, :transfer_account, :expense_category, :income_source))
      end

      def account_index
        account = current_user.accounts.find(params[:account_id])
        entries = current_user.entries.where(account_id: account.id).or(
          current_user.entries.where(transfer_account_id: account.id)
        )
        render_entries(entries.includes(:account, :transfer_account, :expense_category, :income_source))
      end

      def create
        attributes = entry_params
        account = current_user.accounts.find(entry_account_id)
        transfer_account = current_user.accounts.find(attributes[:transfer_account_id]) if attributes[:transfer_account_id].present?
        ensure_account_active!(account, :account_id)

        Entry.transaction do
          Account.where(id: [ account.id, transfer_account&.id ].compact).order(:id).lock.load
          entry = current_user.entries.new(attributes.except(:account_id))
          entry.account = account
          entry.transfer_account = transfer_account
          assign_classification(entry, attributes)
          ensure_operation_kind!(entry)
          ensure_transfer_account_active!(transfer_account)
          entry.save!
          validate_balances!([ account, transfer_account ], [ transfer_account ])
          render json: { entry: entry_payload(entry) }, status: :created
        end
      end

      def update
        entry = current_user.entries.where(kind: %w[income expense transfer]).find(params[:id])
        attributes = entry_params
        previous_account = entry.account
        previous_transfer_account = entry.transfer_account
        account_id = entry_account_id
        account = account_id.present? ? current_user.accounts.find(account_id) : previous_account
        transfer_account =
          if attributes[:kind].present? && attributes[:kind] != "transfer"
            nil
          elsif attributes.key?(:transfer_account_id)
            current_user.accounts.find(attributes[:transfer_account_id]) if attributes[:transfer_account_id].present?
          else
            previous_transfer_account
          end

        ensure_account_active!(account, :account_id, previous_account)

        Entry.transaction do
          Account.where(id: [ previous_account.id, previous_transfer_account&.id, account.id, transfer_account&.id ])
                 .order(:id).lock.load
          entry.assign_attributes(attributes.except(:account_id, :transfer_account_id))
          entry.account = account
          entry.transfer_account = transfer_account
          assign_classification(entry, attributes)
          ensure_operation_kind!(entry)
          ensure_transfer_account_active!(transfer_account, previous_transfer_account)
          entry.save!
          validate_balances!(
            [ previous_account, account, previous_transfer_account, transfer_account ],
            [ transfer_account ]
          )
          render json: { entry: entry_payload(entry) }
        end
      end

      def destroy
        entry = current_user.entries.where(kind: %w[income expense transfer]).find(params[:id])
        account = entry.account
        transfer_account = entry.transfer_account

        Entry.transaction do
          Account.where(id: [ account.id, transfer_account&.id ].compact).order(:id).lock.load
          entry.destroy!
          validate_balances!([ account, transfer_account ], [ transfer_account ])
          head :no_content
        end
      end

      private

      def entry_params
        params.require(:entry).permit(
          :kind, :amount_cents, :occurred_on, :expense_category_id, :income_source_id, :transfer_account_id, :description
        )
      end

      def entry_account_id
        params.require(:entry)[:account_id]
      end

      # Отклоняет операцию на архивном счёте. Редактирование записи на прежнем
      # архивном счёте разрешено: история остаётся доступной.
      def ensure_account_active!(account, field, previous = nil)
        return if !account.archived? || (previous && account.id == previous.id)

        raise_api_error(field, "entries.account_archived")
      end

      def ensure_transfer_account_active!(transfer_account, previous = nil)
        return if transfer_account.nil?
        return if !transfer_account.archived? || (previous && transfer_account.id == previous.id)

        raise_api_error(:transfer_account_id, "entries.account_archived")
      end

      def assign_classification(entry, attributes)
        if entry.expense?
          entry.expense_category = find_active_classification(
            current_user.expense_categories, attributes[:expense_category_id], entry, :expense_category_id
          ) if attributes.key?(:expense_category_id)
          entry.income_source = nil
        elsif entry.income?
          entry.income_source = find_active_classification(
            current_user.income_sources, attributes[:income_source_id], entry, :income_source_id
          ) if attributes.key?(:income_source_id)
          entry.expense_category = nil
        elsif entry.transfer?
          entry.expense_category = nil
          entry.income_source = nil
        end
      end

      def find_active_classification(scope, id, entry, field)
        return nil if id.blank?

        classification = scope.find(id)
        # Редактирование старой операции с прежней архивной категорией разрешено:
        # блокируется только переназначение на архивную категорию.
        return classification if entry.persisted? && entry.public_send(field).to_s == id.to_s
        return classification unless classification.archived?

        raise_api_error(field, "entries.classification_archived")
      end

      # Проверяет балансы всех затронутых операцией счетов после сохранения:
      # денежный счёт не может уйти в минус, а погашение кредитного счёта — превысить долг.
      def validate_balances!(money_accounts, credit_accounts)
        money_accounts.compact.each do |account|
          account.entries.reset
          account.incoming_transfers.reset
          next unless account.money? && account.balance_cents.negative?

          raise_api_error(:account_id, "entries.insufficient_funds")
        end

        credit_accounts.compact.each do |account|
          account.entries.reset
          account.incoming_transfers.reset
          next unless account.credit? && account.balance_cents.positive?

          raise_api_error(:transfer_account_id, "entries.credit_overpaid")
        end
      end

      def ensure_operation_kind!(entry)
        return if entry.income? || entry.expense? || entry.transfer?

        entry.errors.add(:kind, :inclusion)
        raise ActiveRecord::RecordInvalid, entry
      end

      def raise_api_error(field, key)
        error = Api::Error.new(
          code: "validation_failed",
          status: :unprocessable_content,
          message: I18n.t(key),
          details: [ { field: field.to_s, code: "invalid" } ]
        )
        raise error
      end

      def render_entries(entries)
        render json: { entries: entries.order(occurred_on: :desc, id: :desc).map { |entry| entry_payload(entry) } }
      end

      def entry_payload(entry)
        {
          id: entry.id,
          kind: entry.kind,
          account_id: entry.account_id,
          account_name: entry.account.name,
          amount_cents: entry.amount_cents,
          occurred_on: entry.occurred_on,
          expense_category_id: entry.expense_category_id,
          expense_category_name: entry.expense_category&.name,
          income_source_id: entry.income_source_id,
          income_source_name: entry.income_source&.name,
          transfer_account_id: entry.transfer_account_id,
          transfer_account_name: entry.transfer_account&.name,
          description: entry.description
        }
      end
    end
  end
end

module Api
  module V1
    class EntriesController < Api::BaseController
      before_action :authenticate_user!

      wrap_parameters :entry, format: %i[json], include: %i[
        kind account_id transfer_account_id amount_cents occurred_on expense_category_id income_source_id
      ]

      def index
        entries = current_user.entries
        if params[:account_id].present?
          entries = entries.where(account_id: params[:account_id]).or(
            current_user.entries.where(transfer_account_id: params[:account_id])
          )
        end
        if params[:expense_category_id].present?
          entries = entries.where(kind: :expense, expense_category_id: params[:expense_category_id])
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

        Entry.transaction do
          Account.where(id: [ account.id, transfer_account&.id ].compact).order(:id).lock.load
          entry = current_user.entries.new(attributes.except(:account_id))
          entry.account = account
          entry.transfer_account = transfer_account
          assign_classification(entry, attributes)
          ensure_operation_kind!(entry)
          entry.save!
          validate_balances!(entry)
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

        Entry.transaction do
          Account.where(id: [ previous_account.id, previous_transfer_account&.id, account.id, transfer_account&.id ])
                 .order(:id).lock.load
          entry.assign_attributes(attributes.except(:account_id, :transfer_account_id))
          entry.account = account
          entry.transfer_account = transfer_account
          assign_classification(entry, attributes)
          ensure_operation_kind!(entry)
          entry.save!

          validate_balances!(entry)
          render json: { entry: entry_payload(entry) }
        end
      end

      def destroy
        entry = current_user.entries.where(kind: %w[income expense transfer]).find(params[:id])

        Entry.transaction do
          Account.where(id: [ entry.account_id, entry.transfer_account_id ].compact).order(:id).lock.load
          entry.destroy!
          head :no_content
        end
      end

      private

      def entry_params
        params.require(:entry).permit(
          :kind, :amount_cents, :occurred_on, :expense_category_id, :income_source_id, :transfer_account_id
        )
      end

      def entry_account_id
        params.require(:entry)[:account_id]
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
        return classification unless classification.archived?

        entry.errors.add(field, :invalid)
        raise ActiveRecord::RecordInvalid, entry
      end

      def validate_balances!(entry)
        if entry.account.money? && entry.account.balance_cents.negative?
          entry.errors.add(:account_id, :invalid)
          raise ActiveRecord::RecordInvalid, entry
        end

        return unless entry.transfer? && entry.transfer_account.credit? &&
                      entry.transfer_account.balance_cents.positive?

        entry.errors.add(:transfer_account_id, :invalid)
        raise ActiveRecord::RecordInvalid, entry
      end

      def ensure_operation_kind!(entry)
        return if entry.income? || entry.expense? || entry.transfer?

        entry.errors.add(:kind, :inclusion)
        raise ActiveRecord::RecordInvalid, entry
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
          transfer_account_name: entry.transfer_account&.name
        }
      end
    end
  end
end

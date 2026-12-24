module Api
  module V1
    class EntriesController < Api::BaseController
      before_action :authenticate_user!

      wrap_parameters :entry, format: %i[json], include: %i[
        kind account_id amount_cents occurred_on expense_category_id income_source_id
      ]

      def index
        render_entries(current_user.entries.includes(:account, :expense_category, :income_source))
      end

      def account_index
        account = current_user.accounts.find(params[:account_id])
        render_entries(account.entries.includes(:account, :expense_category, :income_source))
      end

      def create
        attributes = entry_params
        account = current_user.accounts.find(entry_account_id)

        Entry.transaction do
          account.lock!
          entry = current_user.entries.new(attributes.except(:account_id))
          entry.account = account
          assign_classification(entry, attributes)
          ensure_operation_kind!(entry)
          entry.save!
          validate_balance!(entry, account.balance_cents)
          render json: { entry: entry_payload(entry) }, status: :created
        end
      end

      def update
        entry = current_user.entries.where(kind: %w[income expense]).find(params[:id])
        attributes = entry_params
        previous_account = entry.account
        account_id = entry_account_id
        account = account_id.present? ? current_user.accounts.find(account_id) : previous_account

        Entry.transaction do
          Account.where(id: [ previous_account.id, account.id ]).order(:id).lock.load
          entry.assign_attributes(attributes.except(:account_id))
          entry.account = account
          assign_classification(entry, attributes)
          ensure_operation_kind!(entry)
          entry.save!

          validate_balance!(entry, account.balance_cents)
          render json: { entry: entry_payload(entry) }
        end
      end

      def destroy
        entry = current_user.entries.where(kind: %w[income expense]).find(params[:id])

        Entry.transaction do
          entry.account.lock!
          entry.destroy!
          head :no_content
        end
      end

      private

      def entry_params
        params.require(:entry).permit(
          :kind, :amount_cents, :occurred_on, :expense_category_id, :income_source_id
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
        end
      end

      def find_active_classification(scope, id, entry, field)
        return nil if id.blank?

        classification = scope.find(id)
        return classification unless classification.archived?

        entry.errors.add(field, :invalid)
        raise ActiveRecord::RecordInvalid, entry
      end

      def validate_balance!(entry, resulting_balance)
        return if entry.account.credit? || resulting_balance >= 0

        entry.errors.add(:account_id, :invalid)
        raise ActiveRecord::RecordInvalid, entry
      end

      def ensure_operation_kind!(entry)
        return if entry.income? || entry.expense?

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
          income_source_name: entry.income_source&.name
        }
      end
    end
  end
end

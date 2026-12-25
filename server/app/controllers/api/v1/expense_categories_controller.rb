module Api
  module V1
    class ExpenseCategoriesController < Api::BaseController
      before_action :authenticate_user!
      before_action :set_category, only: %i[update archive unarchive]

      def index
        render json: { expense_categories: current_user.expense_categories.map { category_payload(_1) } }
      end

      def create
        raise_name_taken! if name_taken?(current_user.expense_categories, category_name)

        category = current_user.expense_categories.create!(category_params)
        render json: { expense_category: category_payload(category) }, status: :created
      end

      def update
        raise_name_taken! if name_taken?(current_user.expense_categories, category_name, exclude_id: @category.id)

        @category.update!(category_params)
        render json: { expense_category: category_payload(@category) }
      end

      def archive
        @category.update!(archived_at: Time.current)
        render json: { expense_category: category_payload(@category) }
      end

      def unarchive
        if @category.archived?
          raise_name_taken! if name_taken?(current_user.expense_categories.active, @category.name)
          @category.update!(archived_at: nil)
        end

        render json: { expense_category: category_payload(@category) }
      end

      private

      def set_category
        @category = current_user.expense_categories.find(params[:id])
      end

      def category_params
        params.require(:expense_category).permit(:name)
      end

      def category_name
        category_params[:name]
      end

      def name_taken?(relation, name, exclude_id: nil)
        relation = relation.where.not(id: exclude_id) if exclude_id
        relation.where("LOWER(name) = LOWER(?)", name).exists?
      end

      def raise_name_taken!
        raise Api::Error.new(
          code: "validation_failed",
          status: :unprocessable_content,
          message: I18n.t("expense_categories.name_taken"),
          details: [ { field: "name", code: "taken" } ]
        )
      end

      def category_payload(category)
        { id: category.id, name: category.name, archived_at: category.archived_at }
      end
    end
  end
end

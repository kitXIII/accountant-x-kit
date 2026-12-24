module Api
  module V1
    class ExpenseCategoriesController < Api::BaseController
      before_action :authenticate_user!
      before_action :set_category, only: %i[update archive]

      def index
        render json: { expense_categories: current_user.expense_categories.map { category_payload(_1) } }
      end

      def create
        category = current_user.expense_categories.create!(category_params)
        render json: { expense_category: category_payload(category) }, status: :created
      end

      def update
        @category.update!(category_params)
        render json: { expense_category: category_payload(@category) }
      end

      def archive
        @category.update!(archived_at: Time.current)
        render json: { expense_category: category_payload(@category) }
      end

      private

      def set_category
        @category = current_user.expense_categories.find(params[:id])
      end

      def category_params
        params.require(:expense_category).permit(:name)
      end

      def category_payload(category)
        { id: category.id, name: category.name, archived_at: category.archived_at }
      end
    end
  end
end

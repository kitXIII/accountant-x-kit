module Api
  module V1
    class IncomeSourcesController < Api::BaseController
      before_action :authenticate_user!
      before_action :set_source, only: %i[update archive unarchive]

      def index
        render json: { income_sources: current_user.income_sources.map { source_payload(_1) } }
      end

      def create
        raise_name_taken! if name_taken?(current_user.income_sources, source_name)

        source = current_user.income_sources.create!(source_params)
        render json: { income_source: source_payload(source) }, status: :created
      end

      def update
        raise_name_taken! if name_taken?(current_user.income_sources, source_name, exclude_id: @source.id)

        @source.update!(source_params)
        render json: { income_source: source_payload(@source) }
      end

      def archive
        @source.update!(archived_at: Time.current)
        render json: { income_source: source_payload(@source) }
      end

      def unarchive
        if @source.archived?
          raise_name_taken! if name_taken?(current_user.income_sources.active, @source.name)
          @source.update!(archived_at: nil)
        end

        render json: { income_source: source_payload(@source) }
      end

      private

      def set_source
        @source = current_user.income_sources.find(params[:id])
      end

      def source_params
        params.require(:income_source).permit(:name)
      end

      def source_name
        source_params[:name]
      end

      def name_taken?(relation, name, exclude_id: nil)
        relation = relation.where.not(id: exclude_id) if exclude_id
        relation.where("LOWER(name) = LOWER(?)", name).exists?
      end

      def raise_name_taken!
        raise Api::Error.new(
          code: "validation_failed",
          status: :unprocessable_content,
          message: I18n.t("income_sources.name_taken"),
          details: [ { field: "name", code: "taken" } ]
        )
      end

      def source_payload(source)
        { id: source.id, name: source.name, archived_at: source.archived_at }
      end
    end
  end
end

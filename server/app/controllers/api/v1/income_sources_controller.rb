module Api
  module V1
    class IncomeSourcesController < Api::BaseController
      before_action :authenticate_user!
      before_action :set_source, only: %i[update archive]

      def index
        render json: { income_sources: current_user.income_sources.map { source_payload(_1) } }
      end

      def create
        source = current_user.income_sources.create!(source_params)
        render json: { income_source: source_payload(source) }, status: :created
      end

      def update
        @source.update!(source_params)
        render json: { income_source: source_payload(@source) }
      end

      def archive
        @source.update!(archived_at: Time.current)
        render json: { income_source: source_payload(@source) }
      end

      private

      def set_source
        @source = current_user.income_sources.find(params[:id])
      end

      def source_params
        params.require(:income_source).permit(:name)
      end

      def source_payload(source)
        { id: source.id, name: source.name, archived_at: source.archived_at }
      end
    end
  end
end

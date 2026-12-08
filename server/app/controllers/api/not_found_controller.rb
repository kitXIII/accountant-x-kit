module Api
  class NotFoundController < Api::BaseController
    def show
      raise Api::Error.new(code: "not_found", status: :not_found, message: I18n.t("errors.route_not_found"))
    end
  end
end

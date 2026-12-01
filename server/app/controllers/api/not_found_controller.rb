module Api
  class NotFoundController < Api::BaseController
    def show
      raise Api::Error.new(code: "not_found", status: :not_found, message: "Маршрут не найден")
    end
  end
end

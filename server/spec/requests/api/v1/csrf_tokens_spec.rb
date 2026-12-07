require "swagger_helper"

RSpec.describe "CSRF token", type: :request do
  path "/api/v1/csrf-token" do
    get "Получение CSRF-токена для browser-запросов" do
      operationId "getCsrfToken"
      tags "Security"
      produces "application/json"

      response "200", "токен сессии" do
        schema type: :object,
               required: %w[csrf_token],
               properties: { csrf_token: { type: :string } }

        run_test! do |response|
          expect(response.headers["Cache-Control"]).to include("no-store")
        end
      end
    end
  end
end

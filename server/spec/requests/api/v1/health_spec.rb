require "swagger_helper"

RSpec.describe "Health", type: :request do
  path "/api/v1/health" do
    get "Проверка работоспособности API" do
      operationId "getHealth"
      tags "Health"
      produces "application/json"

      response "200", "сервис работает" do
        schema type: :object,
               required: %w[status],
               properties: { status: { type: :string, enum: %w[ok] } }

        run_test!
      end
    end
  end
end

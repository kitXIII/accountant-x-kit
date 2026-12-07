require "rails_helper"

RSpec.describe "Unknown API route", type: :request do
  it "возвращает ошибку в едином формате" do
    get "/api/v1/unknown"

    expect(response).to have_http_status(:not_found)
    expect(response.parsed_body.dig("error", "code")).to eq("not_found")
    expect(response.parsed_body.dig("error", "message")).to eq("Маршрут не найден")
    expect(response.parsed_body.dig("error", "request_id")).to be_present
  end

  it "обрабатывает неизвестный путь с любым HTTP-методом" do
    get "/api/v1/csrf-token"
    token = response.parsed_body.fetch("csrf_token")
    post "/api/v1/health", headers: { "X-CSRF-Token" => token }

    expect(response).to have_http_status(:not_found)
    expect(response.parsed_body.dig("error", "code")).to eq("not_found")
  end
end

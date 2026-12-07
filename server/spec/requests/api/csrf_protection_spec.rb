require "rails_helper"

RSpec.describe "API CSRF protection", type: :request do
  it "отклоняет запросы, изменяющие состояние, без CSRF-токена" do
    post "/api/v1/unknown"

    expect(response).to have_http_status(:forbidden)
    expect(response.parsed_body).to include(
      "error" => include(
        "code" => "forbidden",
        "message" => "Проверка CSRF-токена не пройдена",
        "details" => [],
        "request_id" => be_present
      )
    )
  end

  it "отклоняет запросы с некорректным CSRF-токеном" do
    get "/api/v1/csrf-token"
    post "/api/v1/unknown", headers: { "X-CSRF-Token" => "invalid-token" }

    expect(response).to have_http_status(:forbidden)
    expect(response.parsed_body.dig("error", "code")).to eq("forbidden")
  end

  it "принимает токен сессии из HTML-админки" do
    get "/admin"
    token = response.body.match(/name="csrf-token" content="([^"]+)"/)[1]

    post "/api/v1/unknown", headers: { "X-CSRF-Token" => token }

    expect(response).to have_http_status(:not_found)
  end

  it "сохраняет API-сессию после перехода в HTML-админку" do
    get "/api/v1/csrf-token"
    token = response.parsed_body.fetch("csrf_token")
    get "/admin"

    post "/api/v1/unknown", headers: { "X-CSRF-Token" => token }

    expect(response).to have_http_status(:not_found)
  end
end

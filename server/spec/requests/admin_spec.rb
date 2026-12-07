require "rails_helper"

RSpec.describe "Admin", type: :request do
  it "рендерит HTML-админку на /admin" do
    get "/admin"

    expect(response).to have_http_status(:ok)
    expect(response.media_type).to eq("text/html")
    expect(response.body).to include("Администрирование")
    expect(response.body).to include('name="csrf-token"')
    expect(response.body).to match(%r{href="/assets/admin-[a-f0-9]+\.css"})
    expect(response.body).not_to include("/@vite/")
    expect(response.headers["Set-Cookie"].downcase).to include("httponly", "samesite=lax")
    expect(ActiveRecord::SessionStore::Session.count).to be_positive
  end

  it "не перехватывает неизвестные маршруты API" do
    get "/api/v1/unknown"

    expect(response).to have_http_status(:not_found)
    expect(response.parsed_body.dig("error", "code")).to eq("not_found")
  end
end

require "rails_helper"

RSpec.describe "Error pages", type: :request do
  around do |example|
    env = Rails.application.env_config
    saved = env.slice("action_dispatch.show_exceptions", "action_dispatch.show_detailed_exceptions")
    env.merge!("action_dispatch.show_exceptions" => :all, "action_dispatch.show_detailed_exceptions" => false)
    example.run
  ensure
    env.merge!(saved)
  end

  it "отдаёт HTML-страницу 404 для неизвестного пути" do
    get "/unknown-page", headers: { "Accept" => "text/html" }

    expect(response).to have_http_status(:not_found)
    expect(response.media_type).to eq("text/html")
    expect(response.body).to include("Страница не найдена")
  end

  it "отдаёт HTML-страницу 500 при внутренней ошибке" do
    allow_any_instance_of(Admin::BaseController).to receive(:authenticate_admin!).and_raise(StandardError, "boom")

    get "/admin", headers: { "Accept" => "text/html" }

    expect(response).to have_http_status(:internal_server_error)
    expect(response.media_type).to eq("text/html")
    expect(response.body).to include("Внутренняя ошибка сервера")
  end

  it "отдаёт страницу 404 на корне вместо отладочной страницы Rails" do
    get "/", headers: { "Accept" => "text/html" }

    expect(response).to have_http_status(:not_found)
    expect(response.media_type).to eq("text/html")
    expect(response.body.dup.force_encoding("UTF-8")).to include("Страница не найдена")
  end

  it "оставляет публичными /up и /robots.txt" do
    get "/up"
    expect(response).to have_http_status(:ok)

    get "/robots.txt"
    expect(response).to have_http_status(:ok)
    expect(response.body).to include("robotstxt.org")
  end

  it "сохраняет JSON-ошибку для неизвестного пути под /api" do
    get "/api/unknown"

    expect(response).to have_http_status(:not_found)
    expect(response.media_type).to eq("application/json")
    expect(response.parsed_body.dig("error", "code")).to eq("not_found")
  end
end

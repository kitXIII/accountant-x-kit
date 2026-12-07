require "rails_helper"
require "active_job/test_helper"

RSpec.describe "Admin", type: :request do
  include ActiveJob::TestHelper

  it "перенаправляет неавторизованного пользователя из админки" do
    get "/admin"

    expect(response).to have_http_status(:found)
    expect(response).to redirect_to("/")
  end

  it "запрещает доступ обычному пользователю" do
    sign_in_as(role: :user)

    get "/admin"
    expect(response).to have_http_status(:forbidden)

    get "/admin/users"
    expect(response).to have_http_status(:forbidden)
  end

  it "рендерит HTML-админку на /admin" do
    sign_in_as_admin
    cookie = response.headers.fetch("Set-Cookie")
    get "/admin"

    expect(response).to have_http_status(:ok)
    expect(response.media_type).to eq("text/html")
    expect(response.body).to include("Администрирование")
    expect(response.body).to include('name="csrf-token"')
    expect(response.body).to match(%r{href="/assets/admin-[a-f0-9]+\.css"})
    expect(response.body).not_to include("/@vite/")
    expect(cookie.downcase).to include("httponly", "samesite=lax")
    expect(ActiveRecord::SessionStore::Session.count).to be_positive
  end

  it "ищет пользователей по email в админке" do
    sign_in_as_admin
    User.create!(
      email: "target@example.test",
      password: TestCredentials::CURRENT,
      password_confirmation: TestCredentials::CURRENT,
      email_confirmed_at: Time.current
    )
    User.create!(
      email: "other@example.test",
      password: TestCredentials::CURRENT,
      password_confirmation: TestCredentials::CURRENT,
      email_confirmed_at: Time.current
    )

    get "/admin/users", params: { query: "target@" }

    expect(response).to have_http_status(:ok)
    expect(response.body).to include("target@example.test")
    expect(response.body).not_to include("other@example.test")
  end

  it "отправляет подтверждение до смены email пользователя" do
    sign_in_as_admin
    ActionMailer::Base.deliveries.clear
    user = User.create!(
      email: "member@example.test",
      password: TestCredentials::CURRENT,
      password_confirmation: TestCredentials::CURRENT,
      email_confirmed_at: Time.current
    )
    get "/admin/users/#{user.id}"
    csrf_token = response.body.match(/name="csrf-token" content="([^"]+)"/)[1]

    perform_enqueued_jobs do
      patch "/admin/users/#{user.id}",
            params: { authenticity_token: csrf_token, user: { email: "new@example.test" } }
    end

    expect(response).to have_http_status(:found)
    expect(user.reload.email).to eq("member@example.test")
    expect(user.pending_email).to eq("new@example.test")

    email = ActionMailer::Base.deliveries.last
    expect(email.to).to eq([ "new@example.test" ])
    token = email.body.encoded.match(%r{/admin/email-confirmation\?token=([^\s&]+)})[1]
    get "/admin/email-confirmation", params: { token: }
    expect(response).to have_http_status(:ok)
    expect(user.reload.email).to eq("member@example.test")

    csrf_token = response.body.match(/name="csrf-token" content="([^"]+)"/)[1]
    post "/admin/email-confirmation",
         params: { authenticity_token: csrf_token, token: }

    expect(response).to redirect_to("/admin/email-confirmation?confirmed=1")
    expect(user.reload.email).to eq("new@example.test")
    expect(user.pending_email).to be_nil
  end

  it "отзывает прежнюю ссылку подтверждения при отмене смены email" do
    sign_in_as_admin
    ActionMailer::Base.deliveries.clear
    user = User.create!(
      email: "member@example.test",
      password: TestCredentials::CURRENT,
      password_confirmation: TestCredentials::CURRENT,
      email_confirmed_at: Time.current
    )
    csrf_token = admin_csrf_token(user)
    perform_enqueued_jobs do
      patch "/admin/users/#{user.id}",
            params: { authenticity_token: csrf_token, user: { email: "new@example.test" } }
    end
    token = ActionMailer::Base.deliveries.last.body.encoded
      .match(%r{/admin/email-confirmation\?token=([^\s&]+)})[1]

    csrf_token = admin_csrf_token(user)
    patch "/admin/users/#{user.id}",
          params: { authenticity_token: csrf_token, user: { email: user.email } }

    get "/admin/email-confirmation", params: { token: }

    expect(response).to have_http_status(:unprocessable_content)
    expect(user.reload.email).to eq("member@example.test")
    expect(user.pending_email).to be_nil
  end

  it "блокирует пользователя и отзывает его сессии" do
    admin = sign_in_as_admin
    user = User.create!(
      email: "member@example.test",
      password: TestCredentials::CURRENT,
      password_confirmation: TestCredentials::CURRENT,
      email_confirmed_at: Time.current
    )
    user.authentication_sessions.create!
    csrf_token = admin_csrf_token(user)

    patch "/admin/users/#{user.id}/block", params: { authenticity_token: csrf_token }

    expect(response).to have_http_status(:found)
    expect(user.reload).to be_blocked
    expect(user.authentication_sessions).to be_empty
    request_id = response.headers.fetch("X-Request-Id")
    expect(AdminAuditEvent.order(:id).last).to have_attributes(
      actor: admin,
      target: user,
      action: "user_blocked",
      request_id:
    )
    expect(AdminAuditEvent.order(:id).last.created_at).to be_present

    get "/admin/users/#{user.id}"
    expect(response.body).to include("user_blocked", request_id)
  end

  it "не блокирует последнего активного администратора" do
    admin = sign_in_as_admin
    csrf_token = admin_csrf_token(admin)

    patch "/admin/users/#{admin.id}/block", params: { authenticity_token: csrf_token }

    expect(response).to have_http_status(:unprocessable_content)
    expect(admin.reload).not_to be_blocked
  end

  it "не снимает роль у последнего активного администратора" do
    admin = sign_in_as_admin
    csrf_token = admin_csrf_token(admin)

    patch "/admin/users/#{admin.id}/role",
          params: { authenticity_token: csrf_token, user: { role: "user" } }

    expect(response).to have_http_status(:unprocessable_content)
    expect(response.body).to include("последнего активного администратора")
    expect(admin.reload).to be_admin
  end

  it "выдаёт роль admin и сохраняет запись аудита" do
    admin = sign_in_as_admin
    user = User.create!(
      email: "member@example.test",
      password: TestCredentials::CURRENT,
      password_confirmation: TestCredentials::CURRENT,
      email_confirmed_at: Time.current
    )
    csrf_token = admin_csrf_token(user)

    patch "/admin/users/#{user.id}/role",
          params: { authenticity_token: csrf_token, user: { role: "admin" } }

    expect(response).to have_http_status(:found)
    expect(user.reload).to be_admin
    expect(AdminAuditEvent.order(:id).last).to have_attributes(
      actor: admin,
      target: user,
      action: "admin_role_granted",
      request_id: response.headers.fetch("X-Request-Id")
    )
  end

  it "снимает роль admin и журналирует изменение" do
    admin = sign_in_as_admin
    target = User.create!(
      email: "other-admin@example.test",
      password: TestCredentials::CURRENT,
      password_confirmation: TestCredentials::CURRENT,
      email_confirmed_at: Time.current,
      role: :admin
    )
    csrf_token = admin_csrf_token(target)

    patch "/admin/users/#{target.id}/role",
          params: { authenticity_token: csrf_token, user: { role: "user" } }

    expect(response).to have_http_status(:found)
    expect(target.reload).to be_user
    expect(AdminAuditEvent.order(:id).last).to have_attributes(
      actor: admin,
      target:,
      action: "admin_role_revoked",
      request_id: response.headers.fetch("X-Request-Id")
    )
  end

  it "разблокирует пользователя и сохраняет запись аудита" do
    admin = sign_in_as_admin
    user = User.create!(
      email: "blocked@example.test",
      password: TestCredentials::CURRENT,
      password_confirmation: TestCredentials::CURRENT,
      email_confirmed_at: Time.current,
      blocked_at: Time.current
    )
    csrf_token = admin_csrf_token(user)

    patch "/admin/users/#{user.id}/unblock", params: { authenticity_token: csrf_token }

    expect(response).to have_http_status(:found)
    expect(user.reload).not_to be_blocked
    expect(AdminAuditEvent.order(:id).last).to have_attributes(
      actor: admin,
      target: user,
      action: "user_unblocked",
      request_id: response.headers.fetch("X-Request-Id")
    )
  end

  it "запускает password reset по email и не записывает секрет в аудит" do
    admin = sign_in_as_admin
    user = User.create!(
      email: "member@example.test",
      password: TestCredentials::CURRENT,
      password_confirmation: TestCredentials::CURRENT,
      email_confirmed_at: Time.current
    )
    csrf_token = admin_csrf_token(user)

    expect do
      post "/admin/users/#{user.id}/password-reset",
           params: { authenticity_token: csrf_token }
    end.to have_enqueued_job(ActionMailer::MailDeliveryJob)

    expect(response).to have_http_status(:found)
    expect(response.body).not_to include("password_reset_token")
    expect(AdminAuditEvent.column_names).not_to include("password", "token", "secret")
    expect(AdminAuditEvent.order(:id).last).to have_attributes(
      actor: admin,
      target: user,
      action: "password_reset_requested",
      request_id: response.headers.fetch("X-Request-Id")
    )
  end

  it "не перехватывает неизвестные маршруты API" do
    get "/api/v1/unknown"

    expect(response).to have_http_status(:not_found)
    expect(response.parsed_body.dig("error", "code")).to eq("not_found")
  end

  def sign_in_as_admin
    sign_in_as(role: :admin)
  end

  def sign_in_as(role:)
    user = User.create!(
      email: "#{role}-#{SecureRandom.hex(4)}@example.test",
      password: TestCredentials::CURRENT,
      password_confirmation: TestCredentials::CURRENT,
      email_confirmed_at: Time.current,
      role:
    )
    get "/api/v1/csrf-token"
    csrf_token = response.parsed_body.fetch("csrf_token")
    post "/api/v1/session",
         params: { session: { email: user.email, password: TestCredentials::CURRENT } },
         headers: { "X-CSRF-Token" => csrf_token }
    user
  end

  def admin_csrf_token(user)
    get "/admin/users/#{user.id}"
    response.body.match(/name="csrf-token" content="([^"]+)"/)[1]
  end
end

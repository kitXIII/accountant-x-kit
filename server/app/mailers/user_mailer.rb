class UserMailer < ApplicationMailer
  def email_confirmation
    @user = params[:user]
    @token = params[:token]
    deliver(
      to: @user.email,
      subject: I18n.t("mailer.email_confirmation_subject"),
      parameter: "email_confirmation_token"
    )
  end

  def password_reset
    @user = params[:user]
    @token = params[:token]
    deliver(
      to: @user.email,
      subject: I18n.t("mailer.password_reset_subject"),
      parameter: "password_reset_token"
    )
  end

  def email_change
    @user = params[:user]
    @token = params[:token]
    deliver(
      to: @user.pending_email,
      subject: I18n.t("mailer.email_change_subject"),
      parameter: "email_change_token"
    )
  end

  def admin_email_change
    @user = params[:user]
    @token = params[:token]
    deliver(
      to: @user.pending_email,
      subject: I18n.t("mailer.email_change_subject"),
      parameter: "token",
      path: "/admin/email-confirmation"
    )
  end

  private

  def deliver(to:, subject:, parameter:, path: "/")
    host = Rails.application.config.action_mailer.default_url_options[:host] || "localhost:3000"
    scheme = Rails.env.production? ? "https" : "http"
    url = "#{scheme}://#{host}#{path}?#{parameter}=#{ERB::Util.url_encode(@token)}"
    mail(to:, subject:, body: "#{I18n.t("mailer.link_instruction")}\n\n#{url}\n")
  end
end

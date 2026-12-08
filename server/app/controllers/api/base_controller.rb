module Api
  class BaseController < ActionController::API
    include ActionController::RequestForgeryProtection

    protect_from_forgery with: :exception

    rescue_from StandardError do |error|
      Rails.error.report(error, handled: true)
      render_error("internal_error", :internal_server_error, I18n.t("errors.internal_error"))
    end

    rescue_from Api::Error do |error|
      render_error(error.code, error.status, error.message, error.details)
    end

    rescue_from ActiveRecord::RecordNotFound do
      render_error("not_found", :not_found, I18n.t("errors.not_found"))
    end

    rescue_from ActiveRecord::RecordInvalid do |error|
      details = error.record.errors.map { |e| { field: e.attribute.to_s, code: e.type.to_s } }
      render_error("validation_failed", :unprocessable_content, I18n.t("errors.validation_failed"), details)
    end

    rescue_from ActiveRecord::RecordNotUnique do
      render_error("conflict", :conflict, I18n.t("errors.conflict"))
    end

    rescue_from ActionController::ParameterMissing do |error|
      render_error("bad_request", :bad_request, error.message)
    end

    rescue_from ActionController::InvalidAuthenticityToken do
      render_error("forbidden", :forbidden, I18n.t("errors.csrf_failed"))
    end

    private

    def render_error(code, status, message, details = [])
      render json: {
        error: { code:, message:, details:, request_id: request.request_id }
      }, status:
    end

    def current_user
      current_authentication_session&.user
    end

    def current_authentication_session
      return @current_authentication_session if defined?(@current_authentication_session)

      @current_authentication_session = AuthenticationSession.includes(:user).find_by(
        id: session[:authentication_session_id]
      )
    end

    def authenticate_user!
      user = current_user
      return if user && user.email_confirmed? && !user.blocked?

      reset_session
      raise Api::Error.new(code: "unauthorized", status: :unauthorized, message: I18n.t("auth.login_required"))
    end
  end
end

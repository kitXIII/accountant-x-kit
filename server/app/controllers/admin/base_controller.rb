module Admin
  class BaseController < ActionController::Base
    layout "admin"

    protect_from_forgery with: :exception
    before_action :authenticate_admin!

    private

    def authenticate_admin!
      user = AuthenticationSession.includes(:user).find_by(id: session[:authentication_session_id])&.user
      unless user&.email_confirmed? && !user.blocked?
        reset_session
        redirect_to "/"
        return
      end

      @current_admin = user
      head :forbidden unless user.admin?
    end

    attr_reader :current_admin
  end
end

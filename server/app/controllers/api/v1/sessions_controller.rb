module Api
  module V1
    class SessionsController < Api::BaseController
      before_action :authenticate_user!, only: :show

      rate_limit to: 5, within: 15.minutes,
                 by: -> { params.dig(:session, :email).to_s.strip.downcase },
                 name: "email",
                 with: -> { render_error("too_many_requests", :too_many_requests, "Слишком много попыток. Попробуйте позже") },
                 only: :create
      rate_limit to: 20, within: 1.hour,
                 by: -> { request.remote_ip },
                 name: "ip",
                 with: -> { render_error("too_many_requests", :too_many_requests, "Слишком много попыток. Попробуйте позже") },
                 only: :create

      def show
        render json: { user: user_payload(current_user) }
      end

      def create
        user = User.authenticate_by(email: normalized_email, password: session_params[:password])
        unless user && user.email_confirmed? && !user.blocked?
          raise Api::Error.new(code: "unauthorized", status: :unauthorized, message: "Неверный адрес или пароль")
        end

        reset_session
        authentication_session = user.authentication_sessions.create!
        session[:authentication_session_id] = authentication_session.id
        render json: { user: user_payload(user) }, status: :created
      end

      def destroy
        current_authentication_session&.destroy!
        reset_session
        head :no_content
      end

      private

      def session_params
        params.require(:session).permit(:email, :password)
      end

      def normalized_email
        session_params[:email].to_s.strip.downcase
      end

      def user_payload(user)
        {
          email: user.email,
          role: user.role,
          email_confirmed: user.email_confirmed?
        }
      end
    end
  end
end

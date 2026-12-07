module Api
  module V1
    class EmailChangesController < Api::BaseController
      before_action :authenticate_user!

      rate_limit to: 5, within: 15.minutes,
                 by: -> { current_user.id },
                 name: "user-create",
                 with: -> { render_error("too_many_requests", :too_many_requests, "Слишком много попыток. Попробуйте позже") },
                 only: :create
      rate_limit to: 20, within: 1.hour,
                 by: -> { request.remote_ip },
                 name: "ip-create",
                 with: -> { render_error("too_many_requests", :too_many_requests, "Слишком много попыток. Попробуйте позже") },
                 only: :create
      rate_limit to: 10, within: 15.minutes,
                 by: -> { current_user.id },
                 name: "user-update",
                 with: -> { render_error("too_many_requests", :too_many_requests, "Слишком много попыток. Попробуйте позже") },
                 only: :update
      rate_limit to: 40, within: 1.hour,
                 by: -> { request.remote_ip },
                 name: "ip-update",
                 with: -> { render_error("too_many_requests", :too_many_requests, "Слишком много попыток. Попробуйте позже") },
                 only: :update

      def create
        email = email_change_params[:email].to_s.strip.downcase
        if email.blank? || email == current_user.email || User.where(email:).where.not(id: current_user.id).exists?
          raise Api::Error.new(code: "conflict", status: :conflict, message: "Невозможно использовать этот адрес электронной почты")
        end

        current_user.update!(pending_email: email)
        token = current_user.issue_token!(:email_change, expires_in: 24.hours)
        UserMailer.with(user: current_user, token:).email_change.deliver_later

        render json: { message: "Письмо подтверждения отправлено на новый адрес" }, status: :accepted
      end

      def update
        token = email_change_params[:token]
        user = current_user

        user.with_lock do
          unless user.token_matches?(:email_change, token)
            raise Api::Error.new(code: "unauthorized", status: :unauthorized, message: "Ссылка смены адреса недействительна")
          end

          user.update!(
            email: user.pending_email,
            email_confirmed_at: Time.current,
            pending_email: nil,
            email_change_token_digest: nil,
            email_change_token_expires_at: nil
          )
        end

        render json: {
          user: {
            email: user.email,
            role: user.role,
            email_confirmed: user.email_confirmed?
          }
        }
      end

      private

      def email_change_params
        params.require(:email_change).permit(:email, :token)
      end
    end
  end
end

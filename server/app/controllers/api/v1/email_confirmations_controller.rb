module Api
  module V1
    class EmailConfirmationsController < Api::BaseController
      rate_limit to: 3, within: 15.minutes,
                 by: -> { params.dig(:email_confirmation, :email).to_s.strip.downcase },
                 name: "email",
                 with: -> { render_error("too_many_requests", :too_many_requests, "Слишком много попыток. Попробуйте позже") },
                 only: :create
      rate_limit to: 20, within: 1.hour,
                 by: -> { request.remote_ip },
                 name: "ip",
                 with: -> { render_error("too_many_requests", :too_many_requests, "Слишком много попыток. Попробуйте позже") },
                 only: :create
      rate_limit to: 10, within: 15.minutes,
                 by: -> { request.remote_ip },
                 with: -> { render_error("too_many_requests", :too_many_requests, "Слишком много попыток. Попробуйте позже") },
                 only: :update

      def create
        user = User.find_by(email: normalized_email)
        if user && !user.email_confirmed?
          token = user.issue_token!(:email_confirmation, expires_in: 24.hours)
          UserMailer.with(user:, token:).email_confirmation.deliver_later
        end

        render json: { message: "Если адрес можно подтвердить, письмо отправлено" }, status: :accepted
      end

      def update
        token = confirmation_params[:token]
        digest = Digest::SHA256.hexdigest(token.to_s)
        user = User.find_by(email_confirmation_token_digest: digest)

        unless user
          raise Api::Error.new(code: "unauthorized", status: :unauthorized, message: "Ссылка подтверждения недействительна")
        end

        user.with_lock do
          unless user.token_matches?(:email_confirmation, token)
            raise Api::Error.new(code: "unauthorized", status: :unauthorized, message: "Ссылка подтверждения недействительна")
          end

          user.update!(
            email_confirmed_at: Time.current,
            email_confirmation_token_digest: nil,
            email_confirmation_token_expires_at: nil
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

      def confirmation_params
        params.require(:email_confirmation).permit(:token)
      end

      def email_confirmation_request_params
        params.require(:email_confirmation).permit(:email)
      end

      def normalized_email
        email_confirmation_request_params[:email].to_s.strip.downcase
      end
    end
  end
end

module Api
  module V1
    class RegistrationsController < Api::BaseController
      rate_limit to: 3, within: 15.minutes,
                 by: -> { params.dig(:registration, :email).to_s.strip.downcase },
                 name: "email",
                 with: -> { render_error("too_many_requests", :too_many_requests, "Слишком много попыток. Попробуйте позже") }
      rate_limit to: 20, within: 1.hour,
                 by: -> { request.remote_ip },
                 name: "ip",
                 with: -> { render_error("too_many_requests", :too_many_requests, "Слишком много попыток. Попробуйте позже") }

      def create
        attributes = registration_params
        unless attributes[:password_confirmation].present?
          raise Api::Error.new(
            code: "validation_failed",
            status: :unprocessable_content,
            message: "Подтвердите пароль",
            details: [ { field: "password_confirmation", code: "blank" } ]
          )
        end

        user = User.new(attributes)
        user.save!

        token = user.issue_token!(:email_confirmation, expires_in: 24.hours)
        UserMailer.with(user:, token:).email_confirmation.deliver_later

        render json: {
          user: {
            email: user.email,
            role: user.role,
            email_confirmed: user.email_confirmed?
          }
        }, status: :created
      end

      private

      def registration_params
        params.require(:registration).permit(:email, :password, :password_confirmation)
      end
    end
  end
end

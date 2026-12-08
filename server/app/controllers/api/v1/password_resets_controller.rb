module Api
  module V1
    class PasswordResetsController < Api::BaseController
      rate_limit to: 3, within: 15.minutes,
                 by: -> { params.dig(:password_reset, :email).to_s.strip.downcase },
                 name: "email",
                 with: -> { render_error("too_many_requests", :too_many_requests, I18n.t("errors.too_many_requests")) },
                 only: :create
      rate_limit to: 20, within: 1.hour,
                 by: -> { request.remote_ip },
                 name: "ip",
                 with: -> { render_error("too_many_requests", :too_many_requests, I18n.t("errors.too_many_requests")) },
                 only: :create
      rate_limit to: 10, within: 15.minutes,
                 by: -> { request.remote_ip },
                 with: -> { render_error("too_many_requests", :too_many_requests, I18n.t("errors.too_many_requests")) },
                 only: :update

      def create
        user = User.find_by(email: normalized_email)
        if user && !user.blocked?
          token = user.issue_token!(:password_reset, expires_in: 1.hour)
          UserMailer.with(user:, token:).password_reset.deliver_later
        end

        render json: { message: I18n.t("auth.password_reset_sent") }, status: :accepted
      end

      def update
        token = password_reset_params[:token]
        unless password_reset_params[:password].present? && password_reset_params[:password_confirmation].present?
          raise Api::Error.new(
            code: "validation_failed",
            status: :unprocessable_content,
            message: I18n.t("auth.password_reset_fields_required"),
            details: [
              { field: "password", code: "blank" },
              { field: "password_confirmation", code: "blank" }
            ]
          )
        end

        user = User.find_by(password_reset_token_digest: Digest::SHA256.hexdigest(token.to_s))

        unless user
          raise Api::Error.new(code: "unauthorized", status: :unauthorized, message: I18n.t("auth.password_reset_invalid"))
        end

        user.with_lock do
          unless user.token_matches?(:password_reset, token)
            raise Api::Error.new(code: "unauthorized", status: :unauthorized, message: I18n.t("auth.password_reset_invalid"))
          end

          user.update!(
            password: password_reset_params[:password],
            password_confirmation: password_reset_params[:password_confirmation],
            password_reset_token_digest: nil,
            password_reset_token_expires_at: nil
          )
          user.authentication_sessions.destroy_all
        end

        render json: { message: I18n.t("auth.password_changed") }
      end

      private

      def password_reset_params
        params.require(:password_reset).permit(:email, :token, :password, :password_confirmation)
      end

      def normalized_email
        password_reset_params[:email].to_s.strip.downcase
      end
    end
  end
end

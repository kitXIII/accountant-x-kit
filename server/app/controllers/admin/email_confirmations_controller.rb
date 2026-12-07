module Admin
  class EmailConfirmationsController < ActionController::Base
    layout "admin"

    protect_from_forgery with: :exception

    def show
      return if params[:confirmed] == "1"

      @token = params[:token].to_s
      @user = user_for_token
      return if @user&.token_matches?(:email_change, @token)

      render :show, status: :unprocessable_content
    end

    def create
      token = params[:token].to_s
      user = User.find_by(email_change_token_digest: Digest::SHA256.hexdigest(token))
      invalid = false

      if user
        user.with_lock do
          if user.token_matches?(:email_change, token) && user.pending_email.present?
            user.update!(
              email: user.pending_email,
              email_confirmed_at: Time.current,
              pending_email: nil,
              email_change_token_digest: nil,
              email_change_token_expires_at: nil
            )
          else
            invalid = true
          end
        end
      else
        invalid = true
      end

      if invalid
        @user = nil
        render :show, status: :unprocessable_content
      else
        redirect_to admin_email_confirmation_path(confirmed: "1")
      end
    rescue ActiveRecord::RecordInvalid, ActiveRecord::RecordNotUnique
      @user = nil
      render :show, status: :unprocessable_content
    end

    private

    def user_for_token
      user = User.find_by(email_change_token_digest: Digest::SHA256.hexdigest(@token))
      user if user&.pending_email.present?
    end
  end
end

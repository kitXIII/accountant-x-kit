module Admin
  class UsersController < BaseController
    def index
      @users = User.order(:email)
      return if params[:query].blank?

      query = User.sanitize_sql_like(params[:query].to_s.strip)
      @users = @users.where("email ILIKE ?", "%#{query}%")
    end

    def show
      @user = User.find(params[:id])
      load_audit_events
    end

    def update
      @user = User.find(params[:id])
      email = user_params[:email].to_s.strip.downcase
      if email == @user.email
        cancel_pending_email_change!
        return redirect_to admin_user_path(@user)
      end

      if User.where(email: email).or(User.where(pending_email: email)).where.not(id: @user.id).exists?
        @user.errors.add(:email, I18n.t("admin.users.update.email_taken"))
        load_audit_events
        return render :show, status: :unprocessable_entity
      end

      token = nil
      @user.with_lock do
        if @user.update(pending_email: email)
          token = @user.issue_token!(:email_change, expires_in: 24.hours)
        end
      end

      if token
        UserMailer.with(user: @user, token:).admin_email_change.deliver_later
        redirect_to admin_user_path(@user, notice: I18n.t("admin.users.update.email_change_sent"))
      else
        @user.errors.add(:email, @user.errors.delete(:pending_email).join(", "))
        load_audit_events
        render :show, status: :unprocessable_entity
      end
    end

    def block
      @user = User.find(params[:id])
      with_users_locked(@user) do
        if last_active_admin?(@user)
          @user.errors.add(:base, I18n.t("admin.users.block.last_active_admin"))
        elsif !@user.blocked?
          @user.update!(blocked_at: Time.current)
          create_audit_event!(@user, "user_blocked")
        end
      end

      if @user.errors.any?
        load_audit_events
        render :show, status: :unprocessable_entity
      else
        redirect_to admin_user_path(@user, notice: I18n.t("admin.users.block.blocked"))
      end
    end

    def unblock
      @user = User.find(params[:id])
      User.transaction do
        @user.with_lock do
          if @user.blocked?
            @user.update!(blocked_at: nil)
            create_audit_event!(@user, "user_unblocked")
          end
        end
      end
      redirect_to admin_user_path(@user, notice: I18n.t("admin.users.unblock.unblocked"))
    end

    def role
      @user = User.find(params[:id])
      requested_role = params.require(:user).fetch(:role).to_s
      with_users_locked(@user) do
        if !User.roles.key?(requested_role)
          @user.errors.add(:role, I18n.t("admin.users.role.role_invalid"))
        elsif @user.admin? && requested_role != "admin" && last_active_admin?(@user)
          @user.errors.add(:base, I18n.t("admin.users.role.last_active_admin"))
        elsif requested_role == "admin"
          unless @user.admin?
            @user.admin!
            create_audit_event!(@user, "admin_role_granted")
          end
        else
          if @user.admin?
            @user.user!
            create_audit_event!(@user, "admin_role_revoked")
          end
        end
      end

      if @user.errors.any?
        load_audit_events
        render :show, status: :unprocessable_entity
      else
        redirect_to admin_user_path(@user, notice: I18n.t("admin.users.role.updated"))
      end
    end

    def password_reset
      @user = User.find(params[:id])
      token = nil
      User.transaction do
        @user.with_lock do
          token = @user.issue_token!(:password_reset, expires_in: 1.hour)
          create_audit_event!(@user, "password_reset_requested")
        end
      end
      UserMailer.with(user: @user, token:).password_reset.deliver_later
      redirect_to admin_user_path(@user, notice: I18n.t("admin.users.password_reset.sent"))
    end

    private

    def user_params
      params.require(:user).permit(:email)
    end

    def active_admin?(user)
      user.admin? && !user.blocked? && user.email_confirmed?
    end

    def active_admin_count
      User.where(role: :admin, blocked_at: nil).where.not(email_confirmed_at: nil).count
    end

    def last_active_admin?(user)
      active_admin?(user) && active_admin_count <= 1
    end

    def with_users_locked(user)
      User.transaction do
        User.order(:id).lock.load
        user.reload
        yield
      end
    end

    def create_audit_event!(target, action)
      AdminAuditEvent.create!(
        actor: current_admin,
        target:,
        action:,
        request_id: request.request_id
      )
    end

    def load_audit_events
      @audit_events = AdminAuditEvent.includes(:actor).where(target: @user).order(created_at: :desc)
    end

    def cancel_pending_email_change!
      return unless @user.pending_email.present? || @user.email_change_token_digest.present?

      @user.update!(
        pending_email: nil,
        email_change_token_digest: nil,
        email_change_token_expires_at: nil
      )
    end
  end
end

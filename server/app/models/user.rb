class User < ApplicationRecord
  has_secure_password

  has_many :authentication_sessions, dependent: :destroy
  has_many :accounts, dependent: :destroy
  has_many :entries, dependent: :destroy
  has_many :expense_categories, dependent: :destroy
  has_many :income_sources, dependent: :destroy

  enum :role, { user: "user", admin: "admin" }, default: :user

  before_validation :normalize_email
  after_update :revoke_authentication_sessions, if: -> { saved_change_to_blocked_at? && blocked? }

  validates :email, presence: true, uniqueness: { case_sensitive: false }
  validates :email, format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :password, length: { minimum: 8 }, allow_nil: true
  validates :pending_email, format: { with: URI::MailTo::EMAIL_REGEXP }, allow_nil: true
  validates :role, inclusion: { in: roles.keys }

  def email_confirmed?
    email_confirmed_at.present?
  end

  def blocked?
    blocked_at.present?
  end

  def issue_token!(purpose, expires_in:)
    token = SecureRandom.urlsafe_base64(32)
    update!(
      "#{purpose}_token_digest" => Digest::SHA256.hexdigest(token),
      "#{purpose}_token_expires_at" => expires_in.from_now
    )
    token
  end

  def token_matches?(purpose, token)
    return false if token.blank?

    digest = public_send("#{purpose}_token_digest")
    expires_at = public_send("#{purpose}_token_expires_at")
    digest.present? && expires_at&.future? &&
      ActiveSupport::SecurityUtils.secure_compare(digest, Digest::SHA256.hexdigest(token))
  end

  private

  def normalize_email
    self.email = email.to_s.strip.downcase
  end

  def revoke_authentication_sessions
    authentication_sessions.destroy_all
  end
end

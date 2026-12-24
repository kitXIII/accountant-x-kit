class ExpenseCategory < ApplicationRecord
  belongs_to :user

  validates :name, presence: true
  validates :name, uniqueness: { scope: :user_id, case_sensitive: false }, if: :name_changed?

  def archived?
    archived_at.present?
  end
end

class Entry < ApplicationRecord
  belongs_to :user
  belongs_to :account
  belongs_to :transfer_account, class_name: "Account", optional: true
  belongs_to :expense_category, optional: true
  belongs_to :income_source, optional: true

  enum :kind, {
    initial_balance: "initial_balance",
    income: "income",
    expense: "expense",
    transfer: "transfer"
  }, validate: true

  validates :amount_cents, presence: true
  validates :amount_cents, numericality: { only_integer: true, greater_than: 0 }, unless: :initial_balance?
  validates :amount_cents, numericality: { only_integer: true, greater_than_or_equal_to: 0 }, if: :initial_balance?
  validates :occurred_on, presence: true
  validates :description, length: { maximum: 255 }
  validate :classification_matches_kind
  validate :classifications_belong_to_user
  validate :transfer_accounts_match

  # Вклад записи в баланс счёта в копейках. Начальный остаток кредитного счёта
  # означает долг и идёт со знаком «минус», денежного — средства со знаком «плюс».
  # Доход увеличивает баланс, расход и перевод уменьшают баланс исходного счёта.
  # Входящий перевод учитывается балансом целевого счёта.
  def balance_effect_cents
    return -amount_cents if account.credit? && initial_balance?
    return -amount_cents if expense? || transfer?

    amount_cents
  end

  private

  def classification_matches_kind
    if expense? && (expense_category.nil? || income_source.present?)
      errors.add(:expense_category_id, :blank) if expense_category.nil?
      errors.add(:income_source_id, :present) if income_source.present?
    elsif income? && (income_source.nil? || expense_category.present?)
      errors.add(:income_source_id, :blank) if income_source.nil?
      errors.add(:expense_category_id, :present) if expense_category.present?
    elsif !income? && !expense? && (expense_category.present? || income_source.present?)
      errors.add(:kind, :invalid)
    end
  end

  def classifications_belong_to_user
    if expense_category && expense_category.user_id != user_id
      errors.add(:expense_category_id, :invalid)
    end
    if income_source && income_source.user_id != user_id
      errors.add(:income_source_id, :invalid)
    end
  end

  def transfer_accounts_match
    if transfer?
      errors.add(:transfer_account_id, :blank) if transfer_account.nil?
      errors.add(:transfer_account_id, :invalid) if transfer_account_id == account_id
      if transfer_account && transfer_account.user_id != user_id
        errors.add(:transfer_account_id, :invalid)
      end
    elsif transfer_account.present?
      errors.add(:transfer_account_id, :invalid)
    end
  end
end

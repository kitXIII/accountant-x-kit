class Entry < ApplicationRecord
  belongs_to :user
  belongs_to :account

  enum :kind, {
    initial_balance: "initial_balance",
    income: "income",
    expense: "expense",
    transfer: "transfer"
  }, validate: true

  validates :amount_cents, presence: true, numericality: { only_integer: true, greater_than: 0 }

  # Вклад записи в баланс счёта в копейках. Начальный остаток кредитного счёта
  # означает долг и идёт со знаком «минус», денежного — средства со знаком «плюс».
  # Доход увеличивает баланс, расход уменьшает. Перевод — одна запись на обе
  # стороны (откуда «минус», куда «плюс») — будет реализован в тикете переводов.
  def balance_effect_cents
    return -amount_cents if account.credit? && initial_balance?
    return -amount_cents if expense?

    amount_cents
  end
end

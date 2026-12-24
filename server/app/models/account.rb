class Account < ApplicationRecord
  belongs_to :user
  has_many :entries, dependent: :destroy
  has_many :incoming_transfers, class_name: "Entry", foreign_key: :transfer_account_id

  enum :kind, { money: "money", credit: "credit" }, validate: true

  # Начальный остаток вводится при создании счёта и фиксируется отдельной записью истории.
  attr_accessor :initial_balance_cents

  validates :name, presence: true
  validates :initial_balance_cents,
            presence: true,
            numericality: { only_integer: true, greater_than_or_equal_to: 0 }

  after_create :record_initial_balance, if: -> { initial_balance_cents.to_i.positive? }

  # Баланс счёта в копейках — сумма вкладов его записей.
  def balance_cents
    entries.sum(&:balance_effect_cents) + incoming_transfers.sum(:amount_cents)
  end

  private

  def record_initial_balance
    entries.create!(user:, kind: :initial_balance, amount_cents: initial_balance_cents.to_i, occurred_on: Date.current)
  end
end

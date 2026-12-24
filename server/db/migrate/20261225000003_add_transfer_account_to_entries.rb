class AddTransferAccountToEntries < ActiveRecord::Migration[8.1]
  def change
    add_reference :entries, :transfer_account, foreign_key: { to_table: :accounts }, index: true
  end
end

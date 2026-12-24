class CreateAccountsAndEntries < ActiveRecord::Migration[8.1]
  def change
    create_table :accounts do |t|
      t.references :user, null: false, foreign_key: true
      t.string :kind, null: false
      t.string :name, null: false
      t.timestamps
    end

    create_table :entries do |t|
      t.references :user, null: false, foreign_key: true
      t.references :account, null: false, foreign_key: true
      t.string :kind, null: false
      t.integer :amount_cents, null: false
      t.timestamps
    end
  end
end

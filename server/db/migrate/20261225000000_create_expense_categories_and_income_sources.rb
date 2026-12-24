class CreateExpenseCategoriesAndIncomeSources < ActiveRecord::Migration[8.1]
  def change
    create_table :expense_categories do |t|
      t.references :user, null: false, foreign_key: true
      t.string :name, null: false
      t.datetime :archived_at
      t.timestamps
    end
    add_index :expense_categories, "user_id, LOWER(name)", unique: true,
      name: "index_expense_categories_on_user_id_and_lower_name"

    create_table :income_sources do |t|
      t.references :user, null: false, foreign_key: true
      t.string :name, null: false
      t.datetime :archived_at
      t.timestamps
    end
    add_index :income_sources, "user_id, LOWER(name)", unique: true,
      name: "index_income_sources_on_user_id_and_lower_name"
  end
end

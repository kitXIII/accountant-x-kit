class AddOperationDetailsToEntries < ActiveRecord::Migration[8.1]
  def up
    add_column :entries, :occurred_on, :date
    add_column :entries, :expense_category_id, :bigint
    add_column :entries, :income_source_id, :bigint

    execute "UPDATE entries SET occurred_on = created_at::date"
    change_column_null :entries, :occurred_on, false

    add_index :entries, :expense_category_id
    add_index :entries, :income_source_id
    add_foreign_key :entries, :expense_categories
    add_foreign_key :entries, :income_sources
  end

  def down
    remove_foreign_key :entries, :income_sources
    remove_foreign_key :entries, :expense_categories
    remove_index :entries, :income_source_id
    remove_index :entries, :expense_category_id
    remove_column :entries, :income_source_id
    remove_column :entries, :expense_category_id
    remove_column :entries, :occurred_on
  end
end

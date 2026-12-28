class AddDescriptionToEntries < ActiveRecord::Migration[8.1]
  def change
    add_column :entries, :description, :string, limit: 255
  end
end

class CreateAdminAuditEvents < ActiveRecord::Migration[8.1]
  def change
    create_table :admin_audit_events do |t|
      t.references :actor, null: false, foreign_key: { to_table: :users }
      t.references :target, null: false, foreign_key: { to_table: :users }
      t.string :action, null: false
      t.string :request_id, null: false
      t.timestamps
    end

    add_index :admin_audit_events, %i[target_id created_at]
  end
end

class CreateUsersAndAuthenticationSessions < ActiveRecord::Migration[8.1]
  def change
    create_table :users do |t|
      t.string :email, null: false
      t.string :password_digest, null: false
      t.string :role, null: false, default: "user"
      t.datetime :email_confirmed_at
      t.datetime :blocked_at
      t.string :email_confirmation_token_digest
      t.datetime :email_confirmation_token_expires_at
      t.string :password_reset_token_digest
      t.datetime :password_reset_token_expires_at
      t.string :email_change_token_digest
      t.datetime :email_change_token_expires_at
      t.string :pending_email
      t.timestamps
    end
    add_index :users, "LOWER(email)", unique: true, name: "index_users_on_lower_email"

    create_table :authentication_sessions do |t|
      t.references :user, null: false, foreign_key: true
      t.timestamps
    end
  end
end

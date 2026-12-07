# This file should ensure the existence of records required to run the application in every environment (production,
# development, test). The code here should be idempotent so that it can be executed at any point in every environment.
# The data can then be loaded with the bin/rails db:seed command (or created alongside the database with db:setup).
#
# Example:
#
#   ["Action", "Comedy", "Drama", "Horror"].each do |genre_name|
#     MovieGenre.find_or_create_by!(name: genre_name)
#   end

if Rails.env.development?
  dev_admin_email = ENV.fetch("DEV_ADMIN_EMAIL", "admin@example.test").strip.downcase
  dev_admin_password = ENV.fetch("DEV_ADMIN_PASSWORD", "Password123!")

  raise "DEV_ADMIN_EMAIL не может быть пустым" if dev_admin_email.blank?
  raise "DEV_ADMIN_PASSWORD не может быть пустым" if dev_admin_password.blank?

  dev_admin = User.find_by(email: dev_admin_email)

  if dev_admin
    unless dev_admin.admin? && dev_admin.email_confirmed? && dev_admin.authenticate(dev_admin_password)
      raise "Пользователь #{dev_admin_email} уже существует и не является dev-администратором"
    end
  else
    User.create!(
      email: dev_admin_email,
      password: dev_admin_password,
      password_confirmation: dev_admin_password,
      email_confirmed_at: Time.current,
      role: :admin
    )
  end
end

admin_email = ENV.fetch("ADMIN_EMAIL", "").strip.downcase

if admin_email.present?
  admin = User.find_by(email: admin_email)
  raise "Пользователь #{admin_email} не найден" unless admin
  raise "Email пользователя #{admin_email} не подтверждён" unless admin.email_confirmed?

  admin.admin! unless admin.admin?
end

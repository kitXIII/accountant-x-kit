# This file should ensure the existence of records required to run the application in every environment (production,
# development, test). The code here should be idempotent so that it can be executed at any point in every environment.
# The data can then be loaded with the bin/rails db:seed command (or created alongside the database with db:setup).
#
# Example:
#
#   ["Action", "Comedy", "Drama", "Horror"].each do |genre_name|
#     MovieGenre.find_or_create_by!(name: genre_name)
#   end

admin_email = ENV.fetch("ADMIN_EMAIL", "").strip.downcase
raise "ADMIN_EMAIL не задан" if admin_email.blank?

admin = User.find_by(email: admin_email)
raise "Пользователь #{admin_email} не найден" unless admin
raise "Email пользователя #{admin_email} не подтверждён" unless admin.email_confirmed?

admin.admin! unless admin.admin?

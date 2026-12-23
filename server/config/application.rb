require_relative "boot"

require "rails"
# Pick the frameworks you want:
require "active_model/railtie"
require "active_job/railtie"
require "active_record/railtie"
# require "active_storage/engine"
require "action_controller/railtie"
require "action_mailer/railtie"
# require "action_mailbox/engine"
# require "action_text/engine"
require "action_view/railtie"
# require "action_cable/engine"
# require "rails/test_unit/railtie"

# Require the gems listed in Gemfile, including any gems
# you've limited to :test, :development, or :production.
Bundler.require(*Rails.groups)

module Server
  class Application < Rails::Application
    # Initialize configuration defaults for originally generated Rails version.
    config.load_defaults 8.1

    # Please, add to the `ignore` list any other `lib` subdirectories that do
    # not contain `.rb` files, or that should not be reloaded or eager loaded.
    # Common ones are `templates`, `generators`, or `middleware`, for example.
    config.autoload_lib(ignore: %w[assets tasks])

    # Configuration for the application, engines, and railties goes here.
    #
    # These settings can be overridden in specific environments using the files
    # in config/environments, which are processed later.
    #
    # config.time_zone = "Central Time (US & Canada)"
    # config.eager_load_paths << Rails.root.join("extras")

    # Only loads a smaller set of middleware suitable for API only apps.
    # Middleware like session, flash, cookies can be added back manually.
    # Skip views, helpers and assets when generating a new resource.
    config.api_only = true

    # Все тексты приложения хранятся в config/locales/ru.yml; переключение языка отложено (см. ADR-0002).
    config.i18n.default_locale = :ru
    config.i18n.available_locales = [ :ru ]

    mailer_credentials = Rails.application.credentials.dig(:action_mailer) || {}
    config.action_mailer.default_options = {
      from: ENV["MAILER_SENDER"] || mailer_credentials[:from]
    }.compact
    config.action_mailer.default_url_options = {
      host: ENV["APP_HOST"] || mailer_credentials[:host] || ("localhost:8080" if Rails.env.development?)
    }.compact
    smtp_credentials = mailer_credentials[:smtp] || {}
    config.action_mailer.smtp_settings = {
      address: ENV["SMTP_ADDRESS"] || smtp_credentials[:address],
      port: ENV.fetch("SMTP_PORT", smtp_credentials[:port] || 587).to_i,
      user_name: ENV["SMTP_USERNAME"] || smtp_credentials[:user_name],
      password: ENV["SMTP_PASSWORD"] || smtp_credentials[:password],
      authentication: ENV["SMTP_AUTHENTICATION"] || smtp_credentials[:authentication]
    }.compact

    config.session_store :active_record_store,
                         key: "_accountant_x_session",
                         secure: Rails.env.production?,
                         httponly: true,
                         same_site: :lax
    config.middleware.use ActionDispatch::Cookies
    config.middleware.use config.session_store, config.session_options
    config.middleware.use Rack::MethodOverride
  end
end

Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  get "admin", to: "admin/dashboard#show"

  namespace :api do
    namespace :v1 do
      get "health", to: "health#show"
      get "csrf-token", to: "csrf_tokens#show"
      resources :registrations, only: :create
      resource :session, only: %i[show create destroy]
      resource :email_confirmation, only: %i[create update], path: "email-confirmation"
      resource :password_reset, only: %i[create update], path: "password-reset"
      resource :email_change, only: %i[create update], path: "email-change"
    end

    match "*unmatched", to: "not_found#show", via: :all
  end
end

Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  get "admin", to: "admin/dashboard#show"

  namespace :api do
    namespace :v1 do
      get "health", to: "health#show"
      get "csrf-token", to: "csrf_tokens#show"
    end

    match "*unmatched", to: "not_found#show", via: :all
  end
end

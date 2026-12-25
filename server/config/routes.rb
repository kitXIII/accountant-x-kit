Rails.application.routes.draw do
  root to: "error_pages#not_found"
  get "up" => "rails/health#show", as: :rails_health_check

  mount LetterOpenerWeb::Engine, at: "/letter_opener" if Rails.env.development? && defined?(LetterOpenerWeb::Engine)

  get "admin", to: "admin/dashboard#show"
  get "admin/users", to: "admin/users#index", as: :admin_users
  get "admin/email-confirmation", to: "admin/email_confirmations#show", as: :admin_email_confirmation
  post "admin/email-confirmation", to: "admin/email_confirmations#create"
  get "admin/users/:id", to: "admin/users#show", as: :admin_user
  patch "admin/users/:id", to: "admin/users#update"
  patch "admin/users/:id/block", to: "admin/users#block", as: :block_admin_user
  patch "admin/users/:id/unblock", to: "admin/users#unblock", as: :unblock_admin_user
  patch "admin/users/:id/role", to: "admin/users#role", as: :role_admin_user
  post "admin/users/:id/password-reset", to: "admin/users#password_reset", as: :password_reset_admin_user

  namespace :api do
    namespace :v1 do
      get "health", to: "health#show"
      get "csrf-token", to: "csrf_tokens#show"
      get "overview", to: "overview#show"
      resources :registrations, only: :create
      resource :session, only: %i[show create destroy]
      resource :email_confirmation, only: %i[create update], path: "email-confirmation"
      resource :password_reset, only: %i[create update], path: "password-reset"
      resource :email_change, only: %i[create update], path: "email-change"
      resources :accounts, only: %i[index create destroy] do
        collection do
          get :archived
        end
        member do
          patch :archive
          patch :unarchive
        end
      end
      get "accounts/:account_id/entries", to: "entries#account_index"
      resources :entries, only: %i[index create update destroy]
      resources :expense_categories, only: %i[index create update], path: "expense-categories" do
        patch "archive", on: :member
        patch "unarchive", on: :member
      end
      resources :income_sources, only: %i[index create update], path: "income-sources" do
        patch "archive", on: :member
        patch "unarchive", on: :member
      end
    end

    match "*unmatched", to: "not_found#show", via: :all
  end
end

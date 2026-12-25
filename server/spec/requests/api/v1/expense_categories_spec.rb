require "swagger_helper"

RSpec.describe "Expense categories", type: :request do
  path "/api/v1/expense-categories" do
    get "Список категорий расходов" do
      operationId "listExpenseCategories"
      tags "ExpenseCategories"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      response "200", "категории текущего пользователя (активные и архивные)" do
        schema type: :object,
               required: %w[expense_categories],
               properties: {
                 expense_categories: {
                   type: :array,
                   items: { "$ref" => "#/components/schemas/ExpenseCategory" }
                 }
               }

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end

        before do
          get "/api/v1/csrf-token"
          post "/api/v1/session",
               params: { session: { email: user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
        end

        run_test! do |response|
          expect(response.parsed_body).to eq("expense_categories" => [])
        end
      end

      response "401", "требуется вход в систему" do
        schema "$ref" => "#/components/schemas/Error"

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("unauthorized")
        end
      end
    end

    post "Создание категории расходов" do
      operationId "createExpenseCategory"
      tags "ExpenseCategories"
      consumes "application/json"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      parameter name: :expense_category, in: :body, schema: {
        type: :object,
        required: %w[name],
        properties: { name: { type: :string } }
      }
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "201", "категория создана" do
        schema type: :object,
               required: %w[expense_category],
               properties: {
                 expense_category: { "$ref" => "#/components/schemas/ExpenseCategory" }
               }

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let(:expense_category) { { name: "Продукты" } }
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        before do
          get "/api/v1/csrf-token"
          post "/api/v1/session",
               params: { session: { email: user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
        end

        run_test! do |response|
          body = response.parsed_body.fetch("expense_category")
          expect(body.fetch("name")).to eq("Продукты")
          expect(body.fetch("archived_at")).to be_nil
        end
      end

      response "422", "пустое или дублирующееся имя" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:existing) { user.expense_categories.create!(name: "Продукты") }
        let(:expense_category) { { name: "продукты" } }
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        before do
          get "/api/v1/csrf-token"
          post "/api/v1/session",
               params: { session: { email: user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
        end

        run_test! do |response|
          expect(response).to have_http_status(:unprocessable_content)
          expect(response.parsed_body.dig("error", "code")).to eq("validation_failed")
          expect(response.parsed_body.dig("error", "message")).to eq("Категория с таким названием уже существует.")
          expect(response.parsed_body.dig("error", "details")).to include(
            include("field" => "name", "code" => "taken")
          )
        end
      end
    end
  end

  path "/api/v1/expense-categories/{id}" do
    parameter name: :id, in: :path, required: true, schema: { type: :integer }

    patch "Переименование категории расходов" do
      operationId "renameExpenseCategory"
      tags "ExpenseCategories"
      consumes "application/json"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      parameter name: :expense_category, in: :body, schema: {
        type: :object,
        required: %w[name],
        properties: { name: { type: :string } }
      }
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "200", "категория переименована" do
        schema type: :object,
               required: %w[expense_category],
               properties: {
                 expense_category: { "$ref" => "#/components/schemas/ExpenseCategory" }
               }

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:category) { user.expense_categories.create!(name: "Продукты") }
        let(:id) { category.id }
        let(:expense_category) { { name: "Еда" } }
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        before do
          get "/api/v1/csrf-token"
          post "/api/v1/session",
               params: { session: { email: user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
        end

        run_test! do |response|
          expect(response.parsed_body.fetch("expense_category").fetch("name")).to eq("Еда")
        end
      end

      response "404", "категория не найдена" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:other_user) do
          User.create!(
            email: "other@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:category) { other_user.expense_categories.create!(name: "Чужая") }
        let(:id) { category.id }
        let(:expense_category) { { name: "Еда" } }
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        before do
          get "/api/v1/csrf-token"
          post "/api/v1/session",
               params: { session: { email: user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
        end

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("not_found")
        end
      end
    end
  end

  path "/api/v1/expense-categories/{id}/archive" do
    parameter name: :id, in: :path, required: true, schema: { type: :integer }

    patch "Архивация категории расходов" do
      operationId "archiveExpenseCategory"
      tags "ExpenseCategories"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "200", "категория архивирована" do
        schema type: :object,
               required: %w[expense_category],
               properties: {
                 expense_category: { "$ref" => "#/components/schemas/ExpenseCategory" }
               }

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:category) { user.expense_categories.create!(name: "Продукты") }
        let(:id) { category.id }
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        before do
          get "/api/v1/csrf-token"
          post "/api/v1/session",
               params: { session: { email: user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
        end

        run_test! do |response|
          body = response.parsed_body.fetch("expense_category")
          expect(body.fetch("archived_at")).to be_present
          expect(category.reload.archived_at).to be_present
        end
      end

      response "404", "категория не найдена" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let(:id) { 999_999 }
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        before do
          get "/api/v1/csrf-token"
          post "/api/v1/session",
               params: { session: { email: user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
        end

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("not_found")
        end
      end
    end
  end

  path "/api/v1/expense-categories/{id}/unarchive" do
    parameter name: :id, in: :path, required: true, schema: { type: :integer }

    patch "Разархивация категории расходов" do
      operationId "unarchiveExpenseCategory"
      tags "ExpenseCategories"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "200", "категория возвращена в активные" do
        schema type: :object,
               required: %w[expense_category],
               properties: {
                 expense_category: { "$ref" => "#/components/schemas/ExpenseCategory" }
               }

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:category) { user.expense_categories.create!(name: "Продукты", archived_at: Time.current) }
        let(:id) { category.id }
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        before do
          get "/api/v1/csrf-token"
          post "/api/v1/session",
               params: { session: { email: user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
        end

        run_test! do |response|
          body = response.parsed_body.fetch("expense_category")
          expect(body.fetch("archived_at")).to be_nil
          expect(category.reload.archived_at).to be_nil
        end
      end

      response "404", "категория не найдена" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let(:id) { 999_999 }
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        before do
          get "/api/v1/csrf-token"
          post "/api/v1/session",
               params: { session: { email: user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
        end

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("not_found")
        end
      end

      response "422", "имя занято активной категорией" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        # Уникальный индекс покрывает и архивные записи, поэтому состояние
        # «архивная + активная с одним именем» невозможно получить штатно:
        # временно снимаем индекс внутри транзакции теста.
        let!(:category) do
          ActiveRecord::Base.connection.execute(
            "DROP INDEX index_expense_categories_on_user_id_and_lower_name"
          )
          user.expense_categories.create!(name: "Продукты", archived_at: Time.current)
        end
        let!(:active_category) do
          active = user.expense_categories.build(name: "продукты")
          active.save!(validate: false)
          active
        end
        let(:id) { category.id }
        let(:"X-CSRF-Token") do
          get "/api/v1/csrf-token"
          response.parsed_body.fetch("csrf_token")
        end

        before do
          get "/api/v1/csrf-token"
          post "/api/v1/session",
               params: { session: { email: user.email, password: TestCredentials::CURRENT } },
               headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
        end

        run_test! do |response|
          expect(response).to have_http_status(:unprocessable_content)
          expect(response.parsed_body.dig("error", "code")).to eq("validation_failed")
          expect(response.parsed_body.dig("error", "message")).to eq("Категория с таким названием уже существует.")
          expect(response.parsed_body.dig("error", "details")).to include(
            include("field" => "name", "code" => "taken")
          )
          expect(category.reload.archived_at).to be_present
        end
      end

      it "не меняет уже активную категорию" do
        user = User.create!(
          email: "active@example.test",
          password: TestCredentials::CURRENT,
          email_confirmed_at: Time.current
        )
        category = user.expense_categories.create!(name: "Продукты")

        get "/api/v1/csrf-token"
        post "/api/v1/session",
             params: { session: { email: user.email, password: TestCredentials::CURRENT } },
             headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
        get "/api/v1/csrf-token"
        csrf_token = response.parsed_body.fetch("csrf_token")

        patch "/api/v1/expense-categories/#{category.id}/unarchive", headers: { "X-CSRF-Token" => csrf_token }

        expect(response).to have_http_status(:ok)
        expect(response.parsed_body.dig("expense_category", "archived_at")).to be_nil
      end
    end
  end
end

require "swagger_helper"

RSpec.describe "Income sources", type: :request do
  path "/api/v1/income-sources" do
    get "Список источников дохода" do
      operationId "listIncomeSources"
      tags "IncomeSources"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      response "200", "источники текущего пользователя (активные и архивные)" do
        schema type: :object,
               required: %w[income_sources],
               properties: {
                 income_sources: {
                   type: :array,
                   items: { "$ref" => "#/components/schemas/IncomeSource" }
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
          expect(response.parsed_body).to eq("income_sources" => [])
        end
      end

      response "401", "требуется вход в систему" do
        schema "$ref" => "#/components/schemas/Error"

        run_test! do |response|
          expect(response.parsed_body.dig("error", "code")).to eq("unauthorized")
        end
      end
    end

    post "Создание источника дохода" do
      operationId "createIncomeSource"
      tags "IncomeSources"
      consumes "application/json"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      parameter name: :income_source, in: :body, schema: {
        type: :object,
        required: %w[name],
        properties: { name: { type: :string } }
      }
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "201", "источник создан" do
        schema type: :object,
               required: %w[income_source],
               properties: {
                 income_source: { "$ref" => "#/components/schemas/IncomeSource" }
               }

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let(:income_source) { { name: "Зарплата" } }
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
          body = response.parsed_body.fetch("income_source")
          expect(body.fetch("name")).to eq("Зарплата")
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
        let!(:existing) { user.income_sources.create!(name: "Зарплата") }
        let(:income_source) { { name: "зарплата" } }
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
          expect(response.parsed_body.dig("error", "message")).to eq("Источник с таким названием уже существует.")
          expect(response.parsed_body.dig("error", "details")).to include(
            include("field" => "name", "code" => "taken")
          )
        end
      end
    end
  end

  path "/api/v1/income-sources/{id}" do
    parameter name: :id, in: :path, required: true, schema: { type: :integer }

    patch "Переименование источника дохода" do
      operationId "renameIncomeSource"
      tags "IncomeSources"
      consumes "application/json"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      parameter name: :income_source, in: :body, schema: {
        type: :object,
        required: %w[name],
        properties: { name: { type: :string } }
      }
      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "200", "источник переименован" do
        schema type: :object,
               required: %w[income_source],
               properties: {
                 income_source: { "$ref" => "#/components/schemas/IncomeSource" }
               }

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:source) { user.income_sources.create!(name: "Зарплата") }
        let(:id) { source.id }
        let(:income_source) { { name: "Оклад" } }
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
          expect(response.parsed_body.fetch("income_source").fetch("name")).to eq("Оклад")
        end
      end

      response "404", "источник не найден" do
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
        let!(:source) { other_user.income_sources.create!(name: "Чужой") }
        let(:id) { source.id }
        let(:income_source) { { name: "Оклад" } }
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

  path "/api/v1/income-sources/{id}/archive" do
    parameter name: :id, in: :path, required: true, schema: { type: :integer }

    patch "Архивация источника дохода" do
      operationId "archiveIncomeSource"
      tags "IncomeSources"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "200", "источник архивирован" do
        schema type: :object,
               required: %w[income_source],
               properties: {
                 income_source: { "$ref" => "#/components/schemas/IncomeSource" }
               }

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:source) { user.income_sources.create!(name: "Зарплата") }
        let(:id) { source.id }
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
          body = response.parsed_body.fetch("income_source")
          expect(body.fetch("archived_at")).to be_present
          expect(source.reload.archived_at).to be_present
        end
      end

      response "404", "источник не найден" do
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

  path "/api/v1/income-sources/{id}/unarchive" do
    parameter name: :id, in: :path, required: true, schema: { type: :integer }

    patch "Разархивация источника дохода" do
      operationId "unarchiveIncomeSource"
      tags "IncomeSources"
      produces "application/json"
      security [ { SessionCookie: [] } ]

      parameter name: :"X-CSRF-Token", in: :header, required: true, schema: { type: :string }

      response "200", "источник возвращён в активные" do
        schema type: :object,
               required: %w[income_source],
               properties: {
                 income_source: { "$ref" => "#/components/schemas/IncomeSource" }
               }

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        let!(:source) { user.income_sources.create!(name: "Зарплата", archived_at: Time.current) }
        let(:id) { source.id }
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
          body = response.parsed_body.fetch("income_source")
          expect(body.fetch("archived_at")).to be_nil
          expect(source.reload.archived_at).to be_nil
        end
      end

      response "404", "источник не найден" do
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

      response "422", "имя занято активным источником" do
        schema "$ref" => "#/components/schemas/Error"

        let!(:user) do
          User.create!(
            email: "member@example.test",
            password: TestCredentials::CURRENT,
            email_confirmed_at: Time.current
          )
        end
        # Уникальный индекс покрывает и архивные записи, поэтому состояние
        # «архивный + активный с одним именем» невозможно получить штатно:
        # временно снимаем индекс внутри транзакции теста.
        let!(:source) do
          ActiveRecord::Base.connection.execute(
            "DROP INDEX index_income_sources_on_user_id_and_lower_name"
          )
          user.income_sources.create!(name: "Зарплата", archived_at: Time.current)
        end
        let!(:active_source) do
          active = user.income_sources.build(name: "зарплата")
          active.save!(validate: false)
          active
        end
        let(:id) { source.id }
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
          expect(response.parsed_body.dig("error", "message")).to eq("Источник с таким названием уже существует.")
          expect(response.parsed_body.dig("error", "details")).to include(
            include("field" => "name", "code" => "taken")
          )
          expect(source.reload.archived_at).to be_present
        end
      end

      it "не меняет уже активный источник" do
        user = User.create!(
          email: "active@example.test",
          password: TestCredentials::CURRENT,
          email_confirmed_at: Time.current
        )
        source = user.income_sources.create!(name: "Зарплата")

        get "/api/v1/csrf-token"
        post "/api/v1/session",
             params: { session: { email: user.email, password: TestCredentials::CURRENT } },
             headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }
        get "/api/v1/csrf-token"
        csrf_token = response.parsed_body.fetch("csrf_token")

        patch "/api/v1/income-sources/#{source.id}/unarchive", headers: { "X-CSRF-Token" => csrf_token }

        expect(response).to have_http_status(:ok)
        expect(response.parsed_body.dig("income_source", "archived_at")).to be_nil
      end
    end
  end
end

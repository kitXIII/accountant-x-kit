require "swagger_helper"

module Api
  module V1
    class TestErrorsController < Api::BaseController
      class Sample
        include ActiveModel::Model
        include ActiveModel::Validations

        attr_accessor :email

        validates :email, presence: true
      end

      def show
        case params[:kind]
        when "parameter_missing" then params.require(:required_param)
        when "record_not_found" then raise ActiveRecord::RecordNotFound
        when "record_invalid"
          sample = Sample.new
          sample.validate
          raise ActiveRecord::RecordInvalid, sample
        when "unauthorized" then raise Api::Error.new(code: "unauthorized", status: :unauthorized, message: "Нужна авторизация")
        when "forbidden" then raise Api::Error.new(code: "forbidden", status: :forbidden, message: "Доступ запрещён")
        when "conflict" then raise Api::Error.new(code: "conflict", status: :conflict, message: "Конфликт состояния")
        when "unexpected" then raise "unexpected failure"
        end
      end
    end
  end
end

RSpec.describe "Error responses", type: :request do
  around do |example|
    Rails.application.routes.draw do
      namespace :api do
        namespace :v1 do
          get "test_errors/:kind", to: "test_errors#show"
        end
      end
    end
    example.run
  ensure
    Rails.application.reload_routes!
  end

  {
    "bad_request" => [ "parameter_missing", :bad_request ],
    "not_found" => [ "record_not_found", :not_found ],
    "validation_failed" => [ "record_invalid", :unprocessable_content ],
    "unauthorized" => [ "unauthorized", :unauthorized ],
    "forbidden" => [ "forbidden", :forbidden ],
    "conflict" => [ "conflict", :conflict ],
    "internal_error" => [ "unexpected", :internal_server_error ]
  }.each do |code, (kind, status)|
    it "возвращает код #{code} со статусом #{status} в едином формате" do
      get "/api/v1/test_errors/#{kind}"

      expect(response).to have_http_status(status)
      error = response.parsed_body.fetch("error")
      expect(error.fetch("code")).to eq(code)
      expect(error.fetch("message")).to be_a(String).and be_present
      expect(error.fetch("details")).to be_an(Array)
      expect(error.fetch("request_id")).to be_present
    end
  end

  it "возвращает поля ошибки валидации в details" do
    get "/api/v1/test_errors/record_invalid"

    expect(response.parsed_body.dig("error", "details")).to include(
      { "field" => "email", "code" => "blank" }
    )
  end

  it "коды ошибок совпадают с enum в схеме OpenAPI" do
    schema = RSpec.configuration.openapi_specs.fetch("v1/openapi.yaml")
    schema_codes = schema.dig(:components, :schemas, :Error, :properties, :error, :properties, :code, :enum)

    expect(schema_codes).to match_array(Api::Error::CODES)
  end
end

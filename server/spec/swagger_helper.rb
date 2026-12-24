# frozen_string_literal: true

require 'rails_helper'

RSpec.configure do |config|
  config.openapi_root = Rails.root.join('swagger').to_s

  config.openapi_specs = {
    'v1/openapi.yaml' => {
      openapi: '3.0.1',
      info: {
        title: 'Accountant X API',
        version: 'v1'
      },
      paths: {},
      servers: [
        {
          url: 'http://localhost:3000'
        }
      ],
      components: {
        securitySchemes: {
          SessionCookie: {
            type: :apiKey,
            in: :cookie,
            name: "_accountant_x_session"
          }
        },
        schemas: {
          ExpenseCategory: {
            type: :object,
            required: %w[id name archived_at],
            properties: {
              id: { type: :integer },
              name: { type: :string },
              archived_at: { type: :string, format: "date-time", nullable: true }
            }
          },
          IncomeSource: {
            type: :object,
            required: %w[id name archived_at],
            properties: {
              id: { type: :integer },
              name: { type: :string },
              archived_at: { type: :string, format: "date-time", nullable: true }
            }
          },
          Error: {
            type: :object,
            required: %w[error],
            properties: {
              error: {
                type: :object,
                required: %w[code message details request_id],
                properties: {
                  code: {
                    type: :string,
                    enum: %w[bad_request unauthorized forbidden not_found conflict validation_failed too_many_requests internal_error]
                  },
                  message: { type: :string },
                  details: {
                    type: :array,
                    items: {
                      type: :object,
                      required: %w[field code],
                      properties: {
                        field: { type: :string },
                        code: { type: :string }
                      }
                    }
                  },
                  request_id: { type: :string }
                }
              }
            }
          }
        }
      }
    }
  }

  config.openapi_format = :yaml
end

module Api
  class Error < StandardError
    CODES = %w[bad_request unauthorized forbidden not_found conflict validation_failed too_many_requests internal_error].freeze

    attr_reader :code, :status, :details

    def initialize(code:, status:, message:, details: [])
      raise ArgumentError, "unknown error code: #{code}" unless CODES.include?(code.to_s)

      @code = code.to_s
      @status = status
      @details = details
      super(message)
    end
  end
end

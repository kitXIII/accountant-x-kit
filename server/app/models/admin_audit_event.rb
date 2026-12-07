class AdminAuditEvent < ApplicationRecord
  belongs_to :actor, class_name: "User"
  belongs_to :target, class_name: "User"

  validates :action, presence: true
  validates :request_id, presence: true
end

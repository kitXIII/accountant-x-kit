require "rails_helper"

RSpec.describe "Admin bootstrap seed", type: :request do
  before(:all) do
    Rails.application.load_tasks
  end

  around do |example|
    original_admin_email = ENV["ADMIN_EMAIL"]
    example.run
  ensure
    ENV["ADMIN_EMAIL"] = original_admin_email
  end

  it "does not fail or promote an account when ADMIN_EMAIL is missing" do
    user = User.create!(
      email: "member@example.test",
      password: TestCredentials::CURRENT,
      password_confirmation: TestCredentials::CURRENT,
      email_confirmed_at: Time.current
    )
    ENV.delete("ADMIN_EMAIL")

    expect { run_seed }.not_to raise_error
    expect(user.reload).to be_user
  end

  it "fails closed when the account does not exist" do
    ENV["ADMIN_EMAIL"] = "missing@example.test"

    expect { run_seed }.to raise_error(RuntimeError, /не найден/)
  end

  it "does not promote an account before its email is confirmed" do
    user = User.create!(
      email: "pending@example.test",
      password: TestCredentials::CURRENT,
      password_confirmation: TestCredentials::CURRENT
    )
    ENV["ADMIN_EMAIL"] = user.email

    expect { run_seed }.to raise_error(RuntimeError, /не подтверждён/)
    expect(user.reload).to be_user
  end

  it "promotes the confirmed account idempotently" do
    user = User.create!(
      email: "admin@example.test",
      password: TestCredentials::CURRENT,
      password_confirmation: TestCredentials::CURRENT,
      email_confirmed_at: Time.current
    )
    ENV["ADMIN_EMAIL"] = user.email

    run_seed
    run_seed

    expect(user.reload).to be_admin
  end

  def run_seed
    task = Rake::Task["db:seed"]
    task.reenable
    task.invoke
  end
end

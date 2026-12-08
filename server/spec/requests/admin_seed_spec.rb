require "rails_helper"

RSpec.describe "Admin bootstrap seed", type: :request do
  before(:all) do
    Rails.application.load_tasks
  end

  around do |example|
    original_admin_email = ENV["ADMIN_EMAIL"]
    original_dev_admin_email = ENV["DEV_ADMIN_EMAIL"]
    original_dev_admin_password = ENV["DEV_ADMIN_PASSWORD"]
    example.run
  ensure
    ENV["ADMIN_EMAIL"] = original_admin_email
    ENV["DEV_ADMIN_EMAIL"] = original_dev_admin_email
    ENV["DEV_ADMIN_PASSWORD"] = original_dev_admin_password
  end

  it "creates a confirmed development admin with the configured credentials" do
    allow(Rails).to receive(:env).and_return(ActiveSupport::StringInquirer.new("development"))
    ENV["DEV_ADMIN_EMAIL"] = "dev-admin@example.test"
    ENV["DEV_ADMIN_PASSWORD"] = TestCredentials::CURRENT

    expect { run_seed }.to change(User, :count).by(1)

    admin = User.find_by!(email: "dev-admin@example.test")
    expect(admin).to be_admin
    expect(admin).to be_email_confirmed
    expect(admin.authenticate(TestCredentials::CURRENT)).to eq(admin)
  end

  it "uses a default development admin password that meets the minimum length" do
    allow(Rails).to receive(:env).and_return(ActiveSupport::StringInquirer.new("development"))
    ENV["DEV_ADMIN_EMAIL"] = "default-dev-admin@example.test"
    ENV.delete("DEV_ADMIN_PASSWORD")

    expect { run_seed }.to change(User, :count).by(1)

    admin = User.find_by!(email: "default-dev-admin@example.test")
    expect(admin.authenticate("Password123!")).to eq(admin)
  end

  it "creates a development admin idempotently without changing its password" do
    allow(Rails).to receive(:env).and_return(ActiveSupport::StringInquirer.new("development"))
    ENV["DEV_ADMIN_EMAIL"] = "dev-admin@example.test"
    ENV["DEV_ADMIN_PASSWORD"] = TestCredentials::CURRENT

    expect { 2.times { run_seed } }.to change(User, :count).by(1)

    admin = User.find_by!(email: "dev-admin@example.test")
    expect(admin).to be_admin
    expect(admin.authenticate(TestCredentials::CURRENT)).to eq(admin)
  end

  it "does not take over an existing account with the development admin email" do
    allow(Rails).to receive(:env).and_return(ActiveSupport::StringInquirer.new("development"))
    user = User.create!(
      email: "dev-admin@example.test",
      password: TestCredentials::CURRENT,
      password_confirmation: TestCredentials::CURRENT,
      email_confirmed_at: Time.current
    )
    ENV["DEV_ADMIN_EMAIL"] = user.email
    ENV["DEV_ADMIN_PASSWORD"] = TestCredentials::CURRENT

    expect { run_seed }.to raise_error(RuntimeError, /уже существует/)
    expect(user.reload).to be_user
  end

  it "does not fail or promote an account when ADMIN_EMAIL is missing" do
    user = User.create!(
      email: "member@example.test",
      password: TestCredentials::CURRENT,
      password_confirmation: TestCredentials::CURRENT,
      email_confirmed_at: Time.current
    )
    ENV.delete("ADMIN_EMAIL")
    ENV["DEV_ADMIN_EMAIL"] = "dev-admin@example.test"
    ENV["DEV_ADMIN_PASSWORD"] = TestCredentials::CURRENT

    expect { run_seed }.not_to change(User, :count)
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

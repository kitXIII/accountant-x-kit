require "rails_helper"

RSpec.describe "Конфигурация Action Mailer" do
  it "использует тестовые адаптеры без внешней доставки" do
    expect(Rails.application.config.active_job.queue_adapter).to be :test
    expect(Rails.application.config.action_mailer.delivery_method).to be :test
  end

  it "берет отправителя и хост ссылок из переменных окружения" do
    expect(Rails.application.config.action_mailer.default_options).to include(from: "test-sender@example.test")
    expect(Rails.application.config.action_mailer.default_url_options).to include(host: "example.test")
  end

  it "ставит отложенную доставку письма в тестовую очередь" do
    expect {
      ApplicationMailer.mail(
        from: "noreply@example.test",
        to: "user@example.test",
        subject: "Проверка"
      ).deliver_later
    }.to have_enqueued_job(ActionMailer::MailDeliveryJob)
  end
end

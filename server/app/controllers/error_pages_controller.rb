class ErrorPagesController < ActionController::API
  def not_found
    send_file Rails.public_path.join("404.html"), type: "text/html", status: :not_found, disposition: "inline"
  end
end

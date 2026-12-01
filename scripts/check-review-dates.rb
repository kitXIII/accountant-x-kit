#!/usr/bin/env ruby
# Каждое исключение в .betterleaks.toml должно содержать дату пересмотра "(review YYYY-MM-DD)".
# Дата должна быть настоящей и ещё не наступившей.

require "date"

CONFIG = ".betterleaks.toml"

failed = false
today = Date.today

File.read(CONFIG).split(/^\[\[allowlists\]\]\s*$/).drop(1).each do |block|
  description = block[/^description\s*=\s*"(.*)"\s*$/, 1].to_s
  match = description.match(/\(review (\d{4}-\d{2}-\d{2})\)/)

  unless match
    warn "#{CONFIG}: исключение без даты пересмотра: #{description.inspect}"
    failed = true
    next
  end

  begin
    review = Date.strptime(match[1], "%Y-%m-%d")
  rescue ArgumentError
    warn "#{CONFIG}: несуществующая дата #{match[1]}: #{description.inspect}"
    failed = true
    next
  end

  if review < today
    warn "#{CONFIG}: срок пересмотра истёк #{match[1]}: #{description.inspect}"
    failed = true
  end
end

exit(failed ? 1 : 0)

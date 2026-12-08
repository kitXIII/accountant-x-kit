#!/usr/bin/env ruby
# Пользовательские тексты с кириллицей должны жить в i18n-файлах, а не в коде.
# Проверяются строковые литералы, шаблоны, текст вне строк (JSX и HTML в ERB), но не комментарии.
# Ruby и ERB разбираются стандартным Ripper и сегментацией ERB; TS/TSX — простым лексером без парсера.
# Ограничение лексера TS/TSX: регулярные литералы распознаются эвристикой, а кириллица вне строк и
# комментариев считается JSX-текстом. Это не полный разбор грамматики, но лишних срабатываний на комментариях нет.

require "ripper"

CYRILLIC = /\p{Cyrillic}/
REGEX_PREFIXES = "(,=:[!&|?{};".freeze

SCOPES = [
  { root: "server/app", extensions: %w[.rb .erb] },
  { root: "server/config", extensions: %w[.rb .erb .yml], exclude: %r{\Aserver/config/locales/.*\.yml\z} },
  { root: "client/src", extensions: %w[.ts .tsx .js .jsx],
    exclude: %r{\Aclient/src/(i18n/|test/)|\.test\.[^/]+\z} }
].freeze

def ruby_violations(source)
  Ripper.lex(source).filter_map do |(pos, type, token)|
    next if %i[on_comment on_embdoc_beg on_embdoc on_embdoc_end].include?(type)

    pos.first if token.match?(CYRILLIC)
  end
end

def erb_violations(source)
  found = []
  text = source.gsub(/<%#.*?%>|<!--.*?-->/m) { |match| match.gsub(/[^\n]/, " ") }

  text = text.gsub(/<%(?!#)(.*?)%>/m) do
    segment = Regexp.last_match
    start_line = source[0...segment.begin(0)].count("\n") + 1
    ruby_violations(segment[1]).each { |offset| found << start_line + offset - 1 }
    segment[0].gsub(/[^\n]/, " ")
  end

  text.each_line.with_index(1) { |line, number| found << number if line.match?(CYRILLIC) }
  found
end

def yaml_violations(source)
  source.each_line.with_index(1).filter_map do |line, number|
    next if line.lstrip.start_with?("#")

    number if line.sub(/(\A|\s)#[^\n]*/, "").match?(CYRILLIC)
  end
end

def script_violations(src)
  found = []
  flag = ->(line) { found << line }
  i = 0
  line = 1
  prev = ""
  stack = []
  len = src.length

  scan_template = lambda do |start|
    j = start
    text_start = start
    expr = false
    while j < len
      break if src[j] == "`"

      if src[j, 2] == "${"
        expr = true
        break
      end
      j += src[j] == "\\" ? 2 : 1
    end
    j = [ j, len ].min
    text = src[text_start...j]
    flag.call(line) if text.match?(CYRILLIC)
    line += text.count("\n")
    consumed = expr ? j + 2 : j + 1
    [ consumed, expr ]
  end

  while i < len
    c = src[i]
    nxt = src[i + 1]

    if c == "\n"
      line += 1
      i += 1
      next
    end

    if c == "/" && nxt == "/"
      i = src.index("\n", i) || len
      next
    end

    if c == "/" && nxt == "*"
      j = src.index("*/", i + 2)
      j = j ? j + 2 : len
      line += src[i...j].count("\n")
      i = j
      next
    end

    if c == "'" || c == '"'
      j = i + 1
      while j < len && src[j] != c && src[j] != "\n"
        j += src[j] == "\\" ? 2 : 1
      end
      j += 1 if j < len && src[j] == c
      j = [ j, len ].min
      flag.call(line) if src[i...j].match?(CYRILLIC)
      i = j
      prev = c
      next
    end

    if c == "`"
      i, expr = scan_template.call(i + 1)
      stack.push(0) if expr
      prev = expr ? "" : "`"
      next
    end

    if c == "/" && (prev.empty? || REGEX_PREFIXES.include?(prev))
      j = i + 1
      in_class = false
      while j < len && src[j] != "\n"
        ch = src[j]
        if ch == "\\"
          j += 2
          next
        elsif ch == "["
          in_class = true
        elsif ch == "]"
          in_class = false
        elsif ch == "/" && !in_class
          break
        end
        j += 1
      end
      j += 1 if j < len && src[j] == "/"
      j += 1 while j < len && src[j].match?(/[a-z]/)
      j = [ j, len ].min
      flag.call(line) if src[i...j].match?(CYRILLIC)
      i = j
      prev = "/"
      next
    end

    if c == "{"
      stack[-1] += 1 unless stack.empty?
    elsif c == "}" && !stack.empty?
      if stack[-1].zero?
        stack.pop
        i, expr = scan_template.call(i + 1)
        stack.push(0) if expr
        prev = expr ? "" : "`"
        next
      end
      stack[-1] -= 1
    end

    flag.call(line) if c.match?(CYRILLIC)
    prev = c unless c.match?(/\s/)
    i += 1
  end

  found
end

def file_violations(path)
  source = File.read(path, encoding: "UTF-8")
  case File.extname(path)
  when ".rb" then ruby_violations(source)
  when ".erb" then erb_violations(source)
  when ".yml" then yaml_violations(source)
  else script_violations(source)
  end
end

failed = false

SCOPES.each do |scope|
  Dir.glob("#{scope[:root]}/**/*").sort.each do |path|
    next unless File.file?(path)
    next unless scope[:extensions].include?(File.extname(path))
    next if scope[:exclude] && path.match?(scope[:exclude])

    lines = File.read(path, encoding: "UTF-8").lines
    file_violations(path).uniq.sort.each do |number|
      warn "#{path}:#{number}: кириллица вне i18n-файлов: #{lines[number - 1].to_s.strip}"
      failed = true
    end
  end
end

if failed
  warn "Тексты на русском языке переносите в server/config/locales/ru.yml (I18n.t) или client/src/i18n/ru.ts (t())."
end

exit(failed ? 1 : 0)

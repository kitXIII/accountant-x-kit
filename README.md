# Accountant X

Rails API и React-клиент в одном репозитории.

## Границы приложения

- **React SPA** — пользовательский интерфейс на `/`. В разработке Vite доступен на `http://localhost:8080`.
- **JSON API** — Rails на `/api/v1`. В разработке API доступен на `http://localhost:3000`, а Vite проксирует запросы `/api` на него.
- **Rails admin** — HTML-интерфейс на `/admin`, доступный в разработке на `http://localhost:3000/admin`. Он написан на ERB и оформлен Bootstrap; это отдельный от React интерфейс.

В production reverse proxy должен направлять `/api`, `/admin` и `/assets` в Rails, а клиентские маршруты React — в SPA. Конфигурация production-раздачи в репозитории не задана и должна быть определена при развёртывании.

Регистрация и подтверждение email реализованы в Rails API. API и admin используют общую DB-backed Rails-сессию: браузер хранит её идентификатор в cookie `HttpOnly` с `SameSite=Lax` (в production cookie также `Secure`). Для изменяющих запросов API требуется CSRF-токен; клиент получает его с `/api/v1/csrf-token` и передаёт в `X-CSRF-Token`.

React-клиент поддерживает регистрацию, подтверждение email, вход, выход и восстановление сессии. В разработке ссылки из писем ведут на SPA в Vite (`localhost:8080`). Пароль должен содержать не менее 8 символов. Более строгая парольная политика с минимумом 12 символов запланирована в #23. Ссылка самостоятельной смены email пока не обрабатывается в React; интерфейс этого сценария отслеживается в #24. Администраторы переходят в Rails admin по `/admin`; в разработке Vite проксирует `/admin` и `/assets` на Rails.

Новые аккаунты получают роль `user`. Для разработки `mise run setup` создаёт подтверждённую dev-учётку администратора. Для выдачи роли другому аккаунту используйте `ADMIN_EMAIL` и `mise run db:seed` (подробности ниже). Google OAuth пока не реализован и остаётся отдельным будущим этапом.

## Стек

- **Backend** — Rails 8.1 в API-режиме, Ruby 4.0, PostgreSQL 18. Код в `server/`.
- **Frontend** — React 19, Vite, TypeScript, TanStack Query. Код в `client/`.
- **API-клиент** — генерируется из OpenAPI через orval, в `client/src/api/generated/`.
- **Инструменты** — mise, Docker Compose, hk (git-хуки), commitlint.

## Зависимости проекта

- **[mise](https://mise.jdx.dev)** — обязательная зависимость. Через него ставятся все инструменты проекта, и все команды запускаются через `mise run <задача>`. Прямые вызовы `rails`, `rspec` и `pnpm` в обход задач не используются.
- **Docker** — нужен для PostgreSQL и dev-контейнера API.

Версии инструментов закреплены в `mise.toml`: Ruby 4.0.10, Node 26.13.0, pnpm 12.18.0, а также hk, betterleaks, osv-scanner, hadolint, jactionlint, shellcheck, oasdiff, agnix и commitlint. Свои версии Ruby и Node ставить не нужно: mise берёт их из `mise.toml`.

Список задач: `mise tasks`.

### Зависимости пакетов

Пакеты устанавливаются и удаляются через менеджеры пакетов, а не правкой манифестов вручную:

- Клиент, из корня репозитория: `pnpm -C client add <пакет>`, `pnpm -C client add -D <пакет>`, `pnpm -C client remove <пакет>`.
- Сервер, из каталога `server/`: `bundle add <gem>`, `bundle add <gem> --group <группа>`, `bundle remove <gem>`.

После изменения зависимостей запустите `mise run check:client` или `mise run check:server`.

## Установка

```sh
mise install        # Устанавливает инструменты из mise.toml
mise run setup      # Поднимает PostgreSQL, ставит git-хуки, gems и npm-пакеты, готовит базу
```

## Запуск для разработки

```sh
mise run dev
```

Запускает API в Docker на `localhost:3000` и Vite на хосте. Клиент открывается на `http://localhost:8080`, порт задан в `client/vite.config.ts`. Vite проксирует `/api` на API, клиент обращается к относительным путям `/api/...`.

### Транзакционные письма и фоновые задачи

Письма отправляет Action Mailer; их доставка выполняется как фоновые задания Active Job.

В development Active Job использует `:async`, в тестах — тестовый адаптер. В production задания сохраняются в Solid Queue в основной PostgreSQL-БД. Worker запускается отдельно от Puma из той же версии приложения и с теми же настройками БД:

Команда запуска: `mise run worker`.

До production-запуска выберите почтового провайдера и настройте адрес отправителя (`MAILER_SENDER` или `action_mailer.from` в Rails credentials), хост ссылок (`APP_HOST` или `action_mailer.host`) и SMTP-параметры (`SMTP_ADDRESS`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, при необходимости `SMTP_AUTHENTICATION`, либо `action_mailer.smtp` в credentials). Провайдер и его учётные данные в репозитории не заданы.

### Первый администратор

В development `mise run setup` автоматически создаёт администратора для локальной разработки:

```sh
Email: admin@example.test
Пароль: Password123!
```

Переопределите данные входа переменными `DEV_ADMIN_EMAIL` и `DEV_ADMIN_PASSWORD`. Эти параметры используются только в development. Если указанный email уже занят другой учёткой, seed завершится ошибкой и не изменит её.

Пароль dev-администратора по умолчанию содержит не менее 12 символов. Уже созданные локальные базы сохраняют прежний пароль; чтобы `mise run db:seed` распознал существующую dev-учётку, задайте `DEV_ADMIN_PASSWORD` равным её текущему паролю.

Чтобы назначить администратора другому аккаунту, зарегистрируйте его обычным способом, подтвердите email, затем выполните:

```sh
ADMIN_EMAIL=admin@example.com mise run db:seed
```

Если `ADMIN_EMAIL` не задан, этот механизм ничего не меняет. Если указанный аккаунт не найден или его email ещё не подтверждён, seed завершится ошибкой. Повторный запуск безопасен.

Только база данных:

```sh
mise run db
```

### Несколько worktree

Host-порт PostgreSQL задаётся переменной `PGPORT` и по умолчанию равен `5432`. Внутри Compose база всегда слушает `5432`, поэтому меняется только порт на хосте. Rails на хосте читает тот же `PGPORT`, так что задавать его нужно и для `mise run db`, и для задач `check`:

```sh
PGPORT=5433 mise run db
PGPORT=5433 mise run check:server
```

Host-порт API задаётся переменной `APIPORT` и по умолчанию равен `3000`. Vite проксирует `/api`, `/admin` и `/assets` на тот же порт, поэтому задавать его нужно и для `mise run dev`, и для `mise run check:e2e`:

```sh
APIPORT=3100 mise run check:e2e
```

Каждый worktree получает собственный Compose-проект и volume, поэтому базы разных worktree не пересекаются, если у них разные `PGPORT`. Порт Vite (`8080`) этой настройкой не меняется: `mise run dev` одновременно в двух worktree по-прежнему конфликтует из-за него.

## Сборка

```sh
mise run assets:build  # Bootstrap CSS для Rails admin
pnpm -C client build   # tsc -b и vite build
```

Rails assets собираются независимо от React/Vite. Сборка клиента проверяет типы. Полный прогон проверок описан ниже.

## Контракт API

- Источник правды — rswag-спеки в `server/spec/requests/api/v1/`.
- Спека генерируется в `server/swagger/v1/openapi.yaml`, клиент — в `client/src/api/generated/`.
- Эти два каталога **не редактируются вручную**. Их перегенерирует `mise run check`.
- Версия API в URL (`/api/v1/...`). В `v1` допустимы только обратно совместимые изменения. Ломающие изменения идут в новую версию.
- Ошибки имеют единый вид `{ "error": { "code", "message", "details", "request_id" } }`. Коды перечислены в `server/app/errors/api/error.rb`.

Новый эндпоинт: сначала rswag-спека с `operationId`, затем реализация, затем `mise run check`. Задача `check:contract` сравнивает спеку с веткой `main` через oasdiff и падает на ломающих изменениях.

## Проверки и тесты

| Команда | Что делает |
| --- | --- |
| `mise run check` | Все проверки, как в CI |
| `mise run check:server` | Rails asset precompile, rspec, актуальность спеки, rubocop, brakeman |
| `mise run check:client` | orval, актуальность клиента, typecheck, oxlint, vitest |
| `mise run check:repo` | betterleaks (секреты), hk (workflow, Dockerfile, формат), agnix, даты исключений |
| `mise run check:contract` | Совместимость API с `origin/main` |
| `mise run check:commits` | Сообщения коммитов относительно `origin/main` |
| `mise run check:deps` | Уязвимости в `Gemfile.lock` и клиентском/серверном `pnpm-lock.yaml` через OSV-Scanner |

Тесты идут против PostgreSQL из `compose.yaml`. SQLite и PGLite не используются.

`check:contract` и `check:commits` сравнивают с `origin/main`. Если ветка не загружена, выполните `git fetch`. В CI база задаётся через `BASE_REF`.

Проверки запускаются последовательно: `orval` переписывает сгенерированный клиент, и параллельный запуск даёт ложные срабатывания.

## Git-хуки и коммиты

`mise run setup` ставит хуки hk:

- `pre-commit` — betterleaks, hadolint, jactionlint, oxfmt на изменённых файлах.
- `commit-msg` — commitlint.

Хуки не заменяют `mise run check`: CI запускает именно его.

Сообщения коммитов — Conventional Commits: `<type>(<scope>): <description>`. Правила описаны в `commitlint.config.mjs` и в `AGENTS.md`.

## Ветки и слияние

`main` защищён: изменения идут через pull request с зелёными проверками `check` и `deps`. Прямой пуш в `main`, force-push и удаление ветки запрещены. Мерж PR делает человек, см. `AGENTS.md`.

## Исключения из проверок

Исключения линтеров и секретов узкие, с причиной. Исключения секретов в `.betterleaks.toml` имеют дату пересмотра `(review YYYY-MM-DD)`. Просроченная дата роняет `mise run check`.

## Для агентов

Правила для AI-агентов — в `AGENTS.md`.

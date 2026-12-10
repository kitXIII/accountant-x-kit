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

- **Backend** — Rails 8.1 в API-режиме, Ruby 4.0, PostgreSQL 19. Код в `server/`.
- **Frontend** — React 19, Vite, TypeScript, TanStack Query. Код в `client/`.
- **API-клиент** — генерируется из OpenAPI через orval, в `client/src/api/generated/`.
- **Инструменты** — mise, Docker Compose, hk (git-хуки), commitlint.

## Зависимости проекта

- **[mise](https://mise.jdx.dev)** — обязательная зависимость. Через него ставятся все инструменты проекта, и все команды запускаются через `mise run <задача>`. Прямые вызовы `rails`, `rspec` и `pnpm` в обход задач не используются.
- **Docker** — нужен для PostgreSQL и dev-контейнера API.

Версии инструментов закреплены в `mise.toml`: Ruby 4.0.10, Node 26.13.0, pnpm 12.18.0, а также hk, betterleaks, osv-scanner, hadolint, jactionlint, shellcheck, oasdiff, agnix и commitlint. Свои версии Ruby и Node ставить не нужно: mise берёт их из `mise.toml`.

Список задач: `mise tasks`.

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

### Переход локальной БД с PostgreSQL 18 на 19

PostgreSQL 19 не может автоматически использовать кластер PostgreSQL 18: формат данных между major-версиями может меняться. В Compose том `pgdata` смонтирован в `/var/lib/postgresql`; официальный образ хранит кластеры 18 и 19 в разных подкаталогах этого тома. Перед переходом сделайте логический дамп и восстановите его в новый кластер. Не используйте `docker compose down -v`: эта команда удаляет тома.

Сделайте дамп **до первого запуска Compose с конфигурацией PostgreSQL 19**. Запустите только сервер 18, остановите API и другие процессы, записывающие данные, но не останавливайте `db`. Дамп содержит все базы и роли, включая хеши паролей. Храните его вне репозитория и ограничьте доступ:

```sh
set -eu
umask 077
backup_dir="$HOME/.local/share/accountant-x/postgres-backups"
mkdir -p "$backup_dir"
backup_file="$backup_dir/pg18-$(date +%Y%m%d-%H%M%S).sql"

db_container="$(docker compose ps -q db)"
test -n "$db_container"
db_network="$(docker inspect "$db_container" \
  --format '{{range $name, $_ := .NetworkSettings.Networks}}{{println $name}}{{end}}')"
test -n "$db_network"

docker run --rm --network "$db_network" \
  -e PGPASSWORD=postgres postgres:19 \
  pg_dumpall -h db -U postgres --quote-all-identifiers > "$backup_file"
test -s "$backup_file"
```

Используется `pg_dumpall` из PostgreSQL 19, рекомендованный для переноса в новую major-версию.

После сохранения дампа обновите образ в `compose.yaml` до 19 и выполните:

```sh
mise run db:stop
docker compose run -d --no-deps --service-ports \
  --name accountant-x-pg19-restore \
  -e POSTGRES_USER=restore_admin \
  -e POSTGRES_PASSWORD="$(openssl rand -hex 32)" \
  db
```

Восстановление запускается после готовности временного контейнера:

```sh
attempt=0
until docker exec accountant-x-pg19-restore \
  pg_isready -U restore_admin -d postgres; do
  attempt=$((attempt + 1))
  if [ "$attempt" -ge 60 ]; then
    echo "PostgreSQL 19 не запустился; остановите процедуру и сохраните старый кластер" >&2
    exit 1
  fi
  sleep 1
done

docker exec -i accountant-x-pg19-restore \
  psql -X -v ON_ERROR_STOP=1 -U restore_admin -d postgres < "$backup_file"

docker exec accountant-x-pg19-restore \
  psql -X -U restore_admin -d postgres -c '\l'
```

Проверьте, что восстановление завершилось без ошибок, а базы приложения и нужные роли присутствуют. Если восстановление не удалось, не запускайте API, не повторяйте восстановление поверх частично заполненного кластера и не удаляйте том или исходный кластер PostgreSQL 18.

После успешной проверки запретите вход временной роли и переключите сервис на штатный контейнер:

```sh
docker exec accountant-x-pg19-restore \
  psql -X -v ON_ERROR_STOP=1 -U restore_admin -d postgres \
  -c 'ALTER ROLE restore_admin NOLOGIN'
docker stop accountant-x-pg19-restore
docker rm accountant-x-pg19-restore
mise run db
```

Временный контейнер и штатный сервис используют тот же том Compose. Исходный кластер 18 остаётся в своём подкаталоге, а восстановленный кластер 19 — в новом. После запуска проверьте, что настройки `PGUSER` и `PGPASSWORD` подходят к восстановленной роли, затем запустите приложение и `mise run check:server`. Не продолжайте при ошибке восстановления; сохраните SQL-дамп и старый кластер, а целевой кластер подготовьте заново только после проверки резервной копии и точного каталога данных.

Источники: [обновление кластера PostgreSQL 19](https://www.postgresql.org/docs/19/upgrading.html), [`pg_dumpall` PostgreSQL 19](https://www.postgresql.org/docs/19/app-pg-dumpall.html), [каталог данных в официальном Docker-образе](https://github.com/docker-library/docs/blob/master/postgres/README.md#pgdata), [заметки о выпуске PostgreSQL 19](https://www.postgresql.org/docs/19/release-19.html).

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

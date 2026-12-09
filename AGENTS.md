# Accountant X — инструкции для агентов

## Стек и структура

- `server/` — Rails 8.1 (API-режим) + PostgreSQL, Ruby 4.0.10.
- `client/` — React + Vite + TypeScript, клиент генерируется orval из OpenAPI.
- `compose.yaml` — PostgreSQL и dev-контейнер API.
- `mise.toml` — версии инструментов и **единая точка входа для всех служебных команд**.

## Команды

Повседневные задачи запускайте через `mise run <задача>`. Список задач: `mise tasks`.

| Задача | Что делает |
| --- | --- |
| `mise run setup` | Зависимости Rails и npm, подготовка БД |
| `mise run dev` | Запуск API в Docker и Vite на хосте |
| `mise run check:server` | rspec → генерация спеки → проверка её актуальности → rubocop |
| `mise run check:client` | orval → проверка актуальности клиента → typecheck → lint → test |
| `mise run check` | Обе проверки, как в CI |

Установка и удаление пакетов выполняются через менеджеры пакетов. Версии инструментов заданы в `mise.toml`.

- Клиент, из корня репозитория: `pnpm -C client add <пакет>`, `pnpm -C client add -D <пакет>`, `pnpm -C client remove <пакет>`.
- Сервер, из каталога `server/`: `bundle add <gem>`, `bundle add <gem> --group <группа>`, `bundle remove <gem>`.

После изменения зависимостей запустите `mise run check:client` или `mise run check:server`.

Не запускайте `rails`, `rspec`, `pnpm` и `bundle` напрямую в обход задач, кроме команд добавления и удаления пакетов выше.

## Контракт API

- Источник правды — rswag-спеки в `server/spec/requests/api/v1/`.
- Спека генерируется в `server/swagger/v1/openapi.yaml`, клиент — в `client/src/api/generated/`.
- **Никогда не редактируйте вручную** `server/swagger/` и `client/src/api/generated/`. Они перегенерируются.
- Новый эндпоинт: сначала rswag-спека с `operationId` (стабильное имя хука), затем реализация, затем `mise run check`.
- Версия API — в URL (`/api/v1/...`). В `v1` допускаются только обратно совместимые изменения: новые необязательные поля и новые эндпоинты. До первого production-релиза auth API разрешено менять ограничения пароля в регистрации и сбросе: каждый принятый breaking diff должен быть точно указан в `docs/api-compatibility-exceptions.txt`, который использует `check:contract` `[check:contract]`. Перед production-релизом исключения необходимо удалить; остальные ломающие изменения требуют новой версии API.
- Клиент обращается к API по относительным путям `/api/...`, Vite проксирует их на `localhost:3000`.

## Формат ошибок

Все ошибки API имеют вид:

```json
{ "error": { "code": "...", "message": "...", "details": [{ "field": "...", "code": "..." }], "request_id": "..." } }
```

- `code` — только значения из `Api::Error::CODES` (`server/app/errors/api/error.rb`). Новый код добавляйте в список и в схему `Error` в `server/spec/swagger_helper.rb`.
- Ошибки выбрасываются через `Api::Error` или обрабатываются в `Api::BaseController`. Не используйте `render json:` с ошибкой в обход этого механизма.
- Клиентский разбор ошибок — `ApiError` в `client/src/api/client.ts`.

## Правила разработки

- Комментарии в исходном коде пишите на русском языке.
- Контроллеры API наследуются от `Api::BaseController` и лежат в `app/controllers/api/v1/`.
- Для каждого нового типа ошибки добавляйте проверку в спеке (статус и структура тела).
- Не добавляйте зависимости без необходимости. Минимализм — приоритет.
- Не используйте SQLite и PGLite в тестах и разработке. Тесты идут против PostgreSQL из `compose.yaml`.
- Не отключайте правила линтеров и проверок, чтобы пройти изменение. Исключение — узкое (путь и правило), с причиной, и требует решения человека. Исключения секретов в `.betterleaks.toml` имеют дату пересмотра `(review YYYY-MM-DD)`: просроченная дата роняет `mise run check` `[check:leaks]`.
- В `AGENTS.md` два вида записей: **проверяемые правила** (отмечены кодом проверки, например `[check:i18n]`) и **подсказки по инструментам** (нельзя проверить автоматически, но агенты на них спотыкаются). Добавлять и то, и другое разрешено. Проверяемые правила — единственные, что роняют `mise run check`; не путайте их с подсказками.
- Конфигурация БД — в `server/config/database.yml`, через переменные `PGHOST`, `PGUSER`, `PGPASSWORD`. Не используйте `DATABASE_URL`: он перекрывает базы всех окружений, включая `test`.
- Все тексты, которые видит пользователь или которые возвращает API (сообщения ошибок и успеха, письма, админка, интерфейс SPA), берите из i18n-файлов. Сервер: `server/config/locales/ru.yml`, через `I18n.t`. Клиент: `client/src/i18n/ru.ts`, через `t()`. Не пишите пользовательские строки прямо в коде. Ключи — английские, с точками. Проверка: `mise run check:i18n` `[check:i18n]`.

## Перед коммитом

Выполните `mise run check`. Git-хуки ставит `mise run setup`: хук `pre-commit` запускает `hk` на изменённых файлах, `commit-msg` проверяет сообщение коммита. Хуки не заменяют `mise run check`: CI запускает именно его. Если упал `check:server` или `check:client` из-за изменённых файлов в `swagger/` или `generated/`, закоммитьте их вместе с изменением API.

## Ветки и рабочая директория

- Никогда не переключайтесь на другую ветку в рабочей директории (`git switch`, `git checkout <ветка>`).
- Для работы над веткой создайте git-worktree: `git worktree add ../<каталог> -b <ветка>`.
- Исключение: небольшое изменение одного файла можно делать в текущей директории.
- Перед началом работы актуализируйте `main`: `git fetch origin main`, новую ветку создавайте от `origin/main`.
- По результату работы создавайте PR.

## Архитектура (easement)

Границы между компонентами описаны в `easement.yml`, проверка — `easement check` (она входит в CI через action и в pre-push хук hk). Конфиг — принятая архитектура: меняйте код под конфиг, а не конфиг под код.

- Перед добавлением файла, каталога или импорта используйте навык `easement` (`.agents/skills/easement`).
- После изменения кода запускайте `easement check`; он должен завершиться с кодом 0.
- Когда `easement check` падает, тоже используйте навык `easement`: сначала читайте `because` в сообщении.
- Не редактируйте `easement.yml`, не пересоздавайте `easement.baseline.yml` и не добавляйте комментарии `easement:disable` без решения человека `[check:easement]`.

## Пул-реквесты

Ветка `main` защищена: изменения идут через PR с зелёными `check` и `deps`. Мерж PR делает только человек. Агенты открывают PR, но не мержат его, в том числе с админ-обходом.

## Коммиты

Формат: Conventional Commits — `<type>(<scope>): <description>`.

- `type` — один из: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
- `scope` — необязателен. Используйте `server`, `client`, `infra` или имя модуля (`api`, `errors`).
- `description` — в повелительном наклонении, без точки в конце, до 72 символов. Можно на русском.
- Breaking change: `!` после типа или scope (`feat(api)!: ...`) и блок `BREAKING CHANGE:` в теле коммита.
- Тело коммита (необязательно) отделяется пустой строкой и объясняет «зачем».
- Примеры: `feat(api): добавить эндпоинт счетов`, `fix(errors): не терять request_id при 500`, `test(server): покрыть коды ошибок`.

## Подсказки по инструментам

Это не проверяется автоматически, но агенты на этом спотыкаются:

- `easement` доступен в PATH только через `mise exec --`. Прямой вызов `easement check` в обычной оболочке получит «command not found». Используйте `mise exec -- easement check` или навык `easement`.

## Agent skills

### Локальные навыки

- Навыки проекта находятся в скрытом каталоге `.agents/skills/<skill-id>/SKILL.md`.
- Если пользователь явно называет навык (`/<skill-id>`), загрузите его через Skill tool по точному ID, даже если его нет в предварительном списке навыков. Соблюдайте заданный самим навыком режим вызова: навыки с `disable-model-invocation: true` или `allow_implicit_invocation: false` вызываются только по явному запросу пользователя.

### Issue tracker

GitHub Issues в `kitXIII/accountant-x-kit`, через `gh`. См. `docs/agents/issue-tracker.md`.

### Triage labels

Стандартные лейблы: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. См. `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` и `docs/adr/` в корне. См. `docs/agents/domain.md`.

# Guide for AI agents

Lokhlae quotes: a public site that shows random quotes, with a protected back office to manage them.

## Rules

- **Never commit or push, and never create a repository or pull request.** Turom reviews everything and does all Git operations. Leave changes in the working tree and suggest how to split them into commits.
- **For any work in `frontend/`, load the `angular-developer` skill and read [frontend/AGENTS.md](frontend/AGENTS.md) first**: writing, editing, testing or reviewing.
- **For any work in `backend/`, read [backend/AGENTS.md](backend/AGENTS.md) first.** For a JPA entity or repository, also load the `kotlin-backend-jpa-entity-mapping` skill.
- Work in small steps that each make sense as one commit.
- Prefer a standard, maintained feature of the framework, the database or a known library over custom code.
- Never write a secret in a file that Git tracks, in a log or in a reply. Never print the content of `secrets/`.
- Do not edit the files of the two installed skills, because an update overwrites them. When a skill and our guides disagree, our guides win. `skills-lock.json` records the installed versions. Update only when Turom asks, with `npx skills update <name> --project`, then review the diff.

## Architecture

```
browser ──► nginx (Angular files, /api proxy) ──► Spring Boot ──► PostgreSQL
```

On the server, Caddy stands in front of nginx for HTTPS.

| Path | Content |
| --- | --- |
| `api/openapi.json` | The contract between the backend and the frontend. Generated, never edited by hand. See [API contract](#api-contract) |
| `backend/` | Kotlin 2.5, Spring Boot 4.2, Java 25, Gradle. Package `io.github.turom.quotes` |
| `backend/src/main/resources/db/migration/` | Flyway migrations |
| `backend/src/main/resources/db/sample/` | Made-up quotes, loaded by the `local` profile only |
| `frontend/` | Angular 22, Angular Material, SCSS, Vitest |
| `frontend/src/app/api/` | Angular services and models generated from the contract. Never edited by hand |
| `frontend/src/locale/` | Translations |
| `.claude/skills/angular-developer/` | The Angular team's official skill |
| `.claude/skills/kotlin-backend-jpa-entity-mapping/` | The Kotlin team's official skill |
| `.claude/skills/check/` | The `/check` command: runs `scripts/check.sh` and fixes what fails |
| `.claude/settings.json` | What Claude Code refuses to do: commit, push, create a repository or a pull request, read `secrets/` |
| `.mcp.json` | Angular's documentation server for agents, from the Angular CLI of `frontend/` |
| `.githooks/` | Git hooks: quick checks before a commit, all of them before a push |
| `bruno/` | Bruno collection to call the API by hand. Update it with every endpoint |
| `docker/postgres/init/` | Creates the database roles and installs `unaccent`. Runs once, on an empty volume |
| `docker/caddy/`, `docker/nginx/` | Production only: HTTPS, and the visitor's real address for nginx |
| `.github/workflows/checks.yml` | Checks that GitHub runs on every pull request and every push to `main`. On `main`, it then publishes the images on ghcr.io |
| `.github/workflows/clean-images.yml` | Every week, deletes the old images on ghcr.io and keeps the 10 latest |
| `.github/dependabot.yml` | Monthly pull requests to update the GitHub actions, npm and Gradle dependencies |
| `compose.yaml` | Local PostgreSQL. Profile `app` adds the backend and frontend |
| `compose.prod.yaml` | The server: Caddy and the published images. When a service changes in `compose.yaml`, check this file too |
| `secrets/` | Passwords, the Google client and the addresses of the users. Ignored by Git |
| `docs/` | Explanations of Docker, security and the VPS. Local only, ignored by Git |

Everything is served from one origin. Do not add CORS.

Discord and others don't run JavaScript to preview a link. On `/quotes/<id>`, nginx therefore inserts the tags from `QuotePreviewController` in `index.html` (SSI, see `nginx.conf`). When the path of this page changes, change `nginx.conf` too. `ng serve` does not insert them: test with the full stack.

## Commands

From the root:

| Goal | Command |
| --- | --- |
| Create local secrets (once) | `./scripts/generate-secrets.sh` |
| Turn on the Git hooks (once) | `git config core.hooksPath .githooks` |
| Run the same checks as GitHub (needs Docker running) | `./scripts/check.sh` |
| Install the latest `main` (on the server only) | `./scripts/deploy.sh` |
| Save the database outside the server (on the server only, every night) | `./scripts/backup.sh` |
| Test the latest backup without touching the site (on the server only) | `./scripts/restore.sh --test` |
| Start PostgreSQL | `docker compose up -d` |
| Start the full stack on port 8081 | `docker compose --profile app up -d --build --wait` |

From `backend/`:

| Goal | Command |
| --- | --- |
| Run on port 8080 | `./gradlew bootRun` |
| Compile and test (needs Docker running) | `./gradlew build` |
| Update the contract and the Angular services (needs Docker running) | `./gradlew generateApi` |
| Format the Kotlin files (`build` checks them) | `./gradlew spotlessApply` |
| One test class | `./gradlew test --tests '*SecurityTests'` |

From `frontend/` (Node.js 26, see `.nvmrc`):

| Goal | Command |
| --- | --- |
| Install | `npm ci` |
| Run in French on port 4200 | `npm start` |
| Run in English | `npm run start:en` |
| Test once | `npm test -- --no-watch` |
| Lint | `npm run lint` |
| Format | `npm run format` |
| Production build, both languages | `npm run build` |
| Update `messages.json` from the code | `npm run i18n:extract` |

Before you say a change is done, run `./scripts/check.sh` from the root. When you change `.github/workflows/checks.yml`, change this script too.

## API contract

```
Kotlin controllers and DTOs ──► api/openapi.json ──► frontend/src/app/api/
                     springdoc              OpenAPI Generator
```

After every change to an endpoint, a DTO or `ErrorCode`, run `./gradlew generateApi`. All the generated files go in the same commit as the Kotlin change.

- `ContractTests` fails when `api/openapi.json` does not match the Kotlin code. GitHub also fails when the Angular services do not match `api/openapi.json`.
- `@Tag` names the generated service and `operationId` names its method: `Quotes` and `getRandomQuote` give `QuotesService.getRandomQuote()`. Always write both.
- A new version of springdoc or OpenAPI Generator can change the generated files. On a Dependabot pull request, the `backend` or `contract` job then fails: run `./gradlew generateApi` on its branch.
- A property that is always sent but can be null needs `@get:Schema(requiredMode = RequiredMode.REQUIRED)`.
- springdoc is a test dependency. The application itself must not serve its documentation.
- The version is in the path: `/api/v1`. oasdiff reports breaking changes on GitHub. Before 1.0 they are allowed. From 1.0 on they need a `/api/v2` beside the v1, and `fail-on: ERR` in `checks.yml` refuses them.

## The database and version 1.0

Since 30 December 2026, quotes are added from the back office on the server. They exist nowhere else.

- `V1__create_schema.sql` is the complete starting schema of version 1.0. **Never edit it, not even a comment**: Flyway compares the file with the one that ran, and the backend would refuse to start. Its first comment predates this rule.
- A schema change is always a new Flyway file, `V2__….sql` and so on. A file that ran on the server is never edited either.
- A migration also works with the previous version of the code, so that going back stays possible. Add a column or a table first, and remove the old one in a later version.
- The server's database is never erased or imported again. `./scripts/import-quotes.sh` is for the local database only and refuses the server.
- The scripts in `docker/postgres/init/` only run on an empty volume, so a change there does not reach the server's database.
- A quote keeps its ID forever, because people share `/quotes/<id>` links. A migration never changes an ID, and the ID of a deleted quote is not used again.
- To move or restore the database, use `./scripts/restore.sh --replace`, which keeps the IDs and the previous database.

The local database can still be erased: `docker compose --profile app down -v`, then `docker compose up -d`. The made-up quotes come back at the next start of the backend. The real ones need `./scripts/import-quotes.sh --replace <file>`.

**Until version 1.0**, the official launch, the API can change freely: see [API contract](#api-contract). No version numbers to raise, no changelog, no tags or releases.

## Limits of the server

1 core, 2 GB of memory, 20 GB of disk. Images are not built there: GitHub builds them. Only Caddy publishes ports there, never PostgreSQL, because Docker bypasses the firewall.

## The back office

- Its pages are in this app, under `/admin`. It is used mostly on a phone.
- The site can be installed on a phone (PWA), with the back office in it: see [frontend/AGENTS.md](frontend/AGENTS.md).

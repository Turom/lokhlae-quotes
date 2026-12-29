# Guide for AI agents

Lokhlae quotes: a public site that shows random quotes, with a protected back office to manage them.

## Rules

- **Never commit or push, and never create a repository or pull request.** Turom reviews everything and does all Git operations. Leave changes in the working tree and suggest how to split them into commits.
- **For any work in `frontend/`, load the `angular-developer` skill first**: writing, editing, testing or reviewing. See [Angular skill](#angular-skill).
- **Before you write, change or review a JPA entity or repository, load the `kotlin-backend-jpa-entity-mapping` skill.** See [JPA skill](#jpa-skill).
- Work in small steps that each make sense as one commit.
- Prefer a standard, maintained feature of the framework, the database or a known library over custom code.
- Never write a secret in a file that Git tracks, in a log or in a reply. Never print the content of `secrets/`.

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
| `.claude/skills/angular-developer/` | The Angular team's official skill. Do not edit it |
| `.claude/skills/kotlin-backend-jpa-entity-mapping/` | The Kotlin team's official skill. Do not edit it |
| `.claude/skills/check/` | The `/check` command: runs `scripts/check.sh` and fixes what fails |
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

## Before version 1.0

Version 1.0 is the first one deployed to production. Until then nothing needs to stay compatible, so keep it simple:

- One schema file, `V1__create_schema.sql`. Edit it directly and never add a `V2`.
- After editing it, or the scripts in `docker/postgres/init/`, erase the local database, which Flyway would otherwise refuse, then import the quotes again with `./scripts/import-quotes.sh <file>` (the made-up ones come back by themselves): `docker compose --profile app down -v`, then `docker compose up -d`.
- No version numbers to raise, no changelog, no tags or releases, no code to support an older API or schema.

From 1.0 on:

- A schema change is always a new Flyway file, and a file that ran in production is never edited.
- The production database is never erased or imported again. A quote keeps its ID forever, because people share `/quotes/<id>` links. A migration never changes an ID, and the ID of a deleted quote is not used again.
- To move or restore the database, use a PostgreSQL backup, which keeps the IDs. Do not run the import again.

## Backend conventions

- One package per feature (`quote`, `auth`), not per technical layer. `config` and `error` hold what is shared.
- REST paths start with `/api/v1`. nginx forwards only `/api` to the backend.
- Controllers receive and return DTOs, never JPA entities.
- Errors use the standard problem format (RFC 9457) plus a `code` from `ErrorCode`. Throw `ApiException`. The frontend translates the code and never shows `title` or `detail`.
- The login is OpenID Connect with Google, through Spring Security's `oauth2Login`, and a session cookie. `UserService` lets in only the addresses of `secrets/user_emails`, at the login and at every request. The browser never receives a token.
- Sessions are in PostgreSQL, with Spring Session, for 30 days. They contain Java objects of Spring Security: after a major update of Spring, empty the table `spring_session`, and the users log in again.
- Quotes do not record who added them, and there is no table of users.
- `LoginTests` tests the login with `mock-oauth2-server` in the role of Google. Never call the real Google in a test.
- Every endpoint is private by default. To open one, add a rule in `SecurityConfig` and a test for both the allowed and the refused case.
- `PUBLIC_ENDPOINTS`, at the top of `PublicEndpointsTests`, lists the endpoints open to everyone and the page of the frontend that calls each one. Keep it up to date with the Angular routes. The tests check that none of them reads the session, so that the login never slows down the public pages.
- The schema lives in Flyway files. Hibernate only validates. Before 1.0 there is a single file, see [Before version 1.0](#before-version-10).
- The application's database role can read and write rows but not change tables. Tables created by Flyway get these rights automatically.
- Constructor injection, immutable `val`, no `!!`.
- ktlint formats the Kotlin files, with its default rules. Run `./gradlew spotlessApply` and do not disable a rule to keep another layout.
- Data classes and entities have one property per line, with a trailing comma.
- A function that returns something declares its type: `fun notFound(): ApiException = …`. A local `val` does not need one when the line makes it clear.
- Name the arguments when you copy values into a DTO: `content = this.content`.
- Search with the `searchable()` SQL function and the `search_text` column, which only compare letters and digits, without case or accents (`unaccent` extension). `shared/highlight/split-matches.ts` in the frontend repeats this rule to highlight the results: change both together.
- Lists continue after the last ID received (`after`), never with page numbers or SQL `offset`.
- Tests use a real PostgreSQL through Testcontainers, never H2.

## JPA skill

`kotlin-backend-jpa-entity-mapping` is written by JetBrains and comes from [Kotlin/kotlin-agent-skills](https://github.com/Kotlin/kotlin-agent-skills). It covers entities, identity and equality, relationships, unique constraints and fetching. It does not cover the rest of the backend: for that, follow the conventions above and the current Spring documentation.

1. Load the skill before you work on an entity or a repository. If your tool does not support skills, read `.claude/skills/kotlin-backend-jpa-entity-mapping/SKILL.md`.
2. Declare every constraint and index in a Flyway migration. The skill shows them as annotations, but Hibernate does not create the schema here.
3. Finish with `./gradlew build`.

If the skill and this file disagree, this file wins. Do not edit the skill's files. Update only when Turom asks, with `npx skills update kotlin-backend-jpa-entity-mapping --project`, then review the diff.

## Angular skill

`angular-developer` is written by the Angular team and comes from [angular/skills](https://github.com/angular/skills).

1. Load the skill before you open or change anything in `frontend/`. If your tool does not support skills, read `.claude/skills/angular-developer/SKILL.md`.
2. Read the reference files it lists for the task, such as `references/signal-forms.md` for a form. Do not rely on memory for Angular APIs.
3. Finish with the frontend checks listed under [Commands](#commands), which include the build the skill asks for.

If the skill and this file disagree, this file wins, because it describes this project. For example, the skill also covers Tailwind CSS and reactive forms, which this project does not use.

Do not edit the skill's files, because an update overwrites them. `skills-lock.json` records the installed version. Update only when Turom asks, with `npx skills update angular-developer --project`, then review the diff like any other code.

## Frontend conventions

- Standalone components, `inject()`, signals, and `input()` / `output()`. The app has no zone.js, so state shown in a template must be a signal.
- Declare types with `type`, not `interface`. ESLint checks it. The generated files in `src/app/api/` are the exception.
- Folders in `src/app/`:
  - `model/`: our types, one per file, such as `theme.model.ts`.
  - `services/`: one folder per service, with the service and its spec, such as `services/theme/theme.ts` for `ThemeService`.
  - `shared/`: the components that several pages use, or that are on every page.
  - `testing/`: what several specs use.
  - `scss/`: the styles that belong to no single component. `src/styles.scss` loads the ones of the whole app.
  - `feature/`: one folder per feature, such as `feature/home/` and `feature/quote/`, with its components inside.
- Styles always go in the component's `.scss` file, even for one line, never in the `.ts` file. ESLint checks it.
- Forms use Signal Forms (`@angular/forms/signals`), not reactive or template-driven forms.
- The paths of the pages are declared once, in `src/app/app.paths.ts`. The routes and every link use them. Only the tests write a path in full, to notice when one changes.
- Route parameters arrive as component inputs.
- Call the API through the generated services, with `rxResource` to read data: `stream: () => this.quotesService.getQuote({ id })`. No API path in a component.
- When a page cannot be shown, replace its content with `<app-error-page [code]="…" (retry)="…" />`, and get the code with `toErrorCode(resource.error())`. A new `ErrorCode` needs a text in `shared/error-page/error-page.ts`, or the build fails.
- Pages are lazy loaded, the back office included. Heavy modules, such as the forms and Material's form fields, must stay out of what the home page downloads: never import them in the toolbar, the footer or a component that the home page uses.
- In the tests, find an element with `byTestId('…')`, or several with `allByTestId('…')`, from `src/app/testing/by-test-id.ts`, and give it a `data-test-id` in the template. No `querySelector` with a tag or a class, and no search by text. Check a text only when it comes from the data of the test, such as the content of a quote.
- Every page has one `h1`, and one element with `data-page-focus`, which gets the focus after a navigation (`PageFocusService`). It is the `h1` with `tabindex="-1"`, unless something else is more useful to a screen reader. It must be there before the data arrives.
- The tab title is only the name of the site, except on the list, where it also contains the `h1`.
- Mobile first. Check every page at 375 px wide, in light and dark.
- No width written in a media query. Use `ScreenService`, which follows the breakpoints of Angular's CDK.
- The footer stays on screen, but not the header. On the list, the search stays too, and the footer has a link to the home page. Anything else that sticks to the bottom goes above the footer, with `bottom: var(--footer-height)`.
- Colours come from Material's `--mat-sys-*` variables. No fixed colours, which break one of the themes. The purples of the brand are set once, as theme overrides in `src/app/scss/_material.scss`.
- Change the look of a Material component only with Material's tokens: `mat.theme` and `mat.<component>-overrides` in `src/app/scss/_material.scss` for the whole app, `mat.<component>-overrides` in a component for one place. Never write custom CSS or `!important` on a Material component. To position one, style an element around it.
- No `<svg>` in a template: use `<app-icon name="…" />`. The drawings are in `src/app/shared/icon/icons.ts`, which every page downloads. The icons that only the back office uses go in a separate file in `feature/admin/`, which `shared/icon/` must not import, so that the other pages do not download them.
- Animate with CSS only, inside `@media (prefers-reduced-motion: no-preference)`. The animations of the whole page are in `src/app/scss/_animations.scss`.
- No external scripts, styles, fonts or images: the Content-Security-Policy in `nginx.conf` blocks them.

### Languages

- French is the source language: write French text directly in the code.
- Mark every visible text with an explicit ID: `i18n="@@home.title"`, or `` $localize`:@@home.title:…` `` in TypeScript.
- After adding a text, run `npm run i18n:extract` and add the English version to `messages.en.json`.
- Each language is a separate build: French at `/`, English at `/en/`.
- Quotes are content, not interface text. They are not translated.

## Limits of the server

1 core, 2 GB of memory, 20 GB of disk. Images are not built there: GitHub builds them. Only Caddy publishes ports there, never PostgreSQL, because Docker bypasses the firewall.

## Not decided yet

- The back office is planned as pages of this app, under `/admin`, that can be installed on a phone (PWA). It is used mostly on a phone.

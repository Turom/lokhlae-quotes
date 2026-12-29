# Backend guide

The rules and commands of the whole project are in [../AGENTS.md](../AGENTS.md).

## Conventions

- One package per feature (`quote`, `auth`), not per technical layer. `config` and `error` hold what is shared.
- REST paths start with `/api/v1`. nginx forwards only `/api` to the backend.
- Controllers receive and return DTOs, never JPA entities.
- Errors use the standard problem format (RFC 9457) plus a `code` from `ErrorCode`. Throw `ApiException`. The frontend translates the code and never shows `title` or `detail`.
- The login is OpenID Connect with Google, through Spring Security's `oauth2Login`, and a session cookie. `UserService` lets in only the addresses of `secrets/user_emails`, at the login and at every request. The browser never receives a token.
- Sessions are in PostgreSQL, with Spring Session, for 30 days. They contain Java objects of Spring Security: after a major update of Spring, empty the table `spring_session`, and the users log in again.
- After the login, the backend sends the browser to `/admin` or `/login-error`. These paths are in `SecurityConfig` and in `app.paths.ts` of the frontend: change both together.
- In a MockMvc test, `with(backOfficeUser())` sends the request as a user who is logged in.
- Quotes do not record who added them, and there is no table of users.
- `LoginTests` tests the login with `mock-oauth2-server` in the role of Google. Never call the real Google in a test.
- Every endpoint is private by default. To open one, add a rule in `SecurityConfig` and a test for both the allowed and the refused case. Every `GET` under `/api/v1/quotes/` is already public: a read for the users only needs another path.
- `PUBLIC_ENDPOINTS`, at the top of `PublicEndpointsTests`, lists the endpoints open to everyone and the page of the frontend that calls each one. Keep it up to date with the Angular routes. The tests check that none of them reads the session, so that the login never slows down the public pages.
- The schema lives in Flyway files. Hibernate only validates. Before you change it, read [The database and version 1.0](../AGENTS.md#the-database-and-version-10).
- The application's database role can read and write rows but not change tables. Tables created by Flyway get these rights automatically.
- Constructor injection, immutable `val`, no `!!`.
- ktlint formats the Kotlin files, with its default rules. Run `./gradlew spotlessApply` and do not disable a rule to keep another layout.
- Data classes and entities have one property per line, with a trailing comma.
- A function that returns something declares its type: `fun notFound(): ApiException = …`. A local `val` does not need one when the line makes it clear.
- Name the arguments when you copy values into a DTO: `content = this.content`.
- Search with the `searchable()` SQL function and the `search_text` column, which only compare letters and digits, without case or accents (`unaccent` extension). `frontend/src/app/shared/highlight/split-matches.ts` repeats this rule to highlight the results: change both together.
- Lists continue after the last ID received (`after`), never with page numbers or SQL `offset`.
- Tests use a real PostgreSQL through Testcontainers, never H2.

## To do with the first endpoints that write

Write the conventions for create, edit and delete here, once Turom has reviewed the first one.

- An `INVALID_REQUEST` answer lists the invalid fields, so that the form can show them.
- Refuse the null character in JSON bodies. PostgreSQL fails on it, and `httpFirewall()` only checks the parameters.
- When the quote used as `after` is deleted, `findAfter` returns nothing, so the list stops without an error. Fix it with the delete endpoint.

## JPA skill

`kotlin-backend-jpa-entity-mapping` is written by JetBrains and comes from [Kotlin/kotlin-agent-skills](https://github.com/Kotlin/kotlin-agent-skills). It covers entities, identity and equality, relationships, unique constraints and fetching. It does not cover the rest of the backend: for that, follow the conventions above and the current Spring documentation.

1. If your tool does not support skills, read `.claude/skills/kotlin-backend-jpa-entity-mapping/SKILL.md`.
2. Declare every constraint and index in a Flyway migration. The skill shows them as annotations, but Hibernate does not create the schema here.
3. Finish with `./gradlew build`.

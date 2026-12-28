# Lokhlae quotes

A web application that shows random quotes, without context.

- `backend/`: REST API in Kotlin with Spring Boot
- `frontend/`: Angular application, in French (default) and English
- `api/openapi.json`: the contract between the two, generated from the Kotlin code
- `compose.yaml`: PostgreSQL and the full stack in Docker
- `compose.prod.yaml`: the same on a server, with HTTPS and the images built by GitHub

## Two ways to run it

| | Address | What you start | Use it to |
| --- | --- | --- | --- |
| **Everything in Docker** | http://localhost:8081 | One command | See the app as in production, in both languages |
| **Development servers** | http://localhost:4200 | Three terminals | Write code: the page reloads when you save |

Each address only answers while its own servers are running. Starting Docker does not start port 4200.

## First start

You need Docker Desktop. Create the local passwords, once:

```bash
./scripts/generate-secrets.sh
```

Then turn on the Git hooks, once. They run the quick checks before a commit, and the same checks as GitHub before a push:

```bash
git config core.hooksPath .githooks
```

## Everything in Docker

```bash
docker compose --profile app up -d --build
```

Open http://localhost:8081 (French) or http://localhost:8081/en/ (English). To stop it and keep the data:

```bash
docker compose --profile app down
```

## Open the project in VS Code

Open `lokhlae-quotes.code-workspace` (**File > Open Workspace from File**), not the folder. It lists `backend/` separately, because the Kotlin extension only looks for a Gradle project at the root of a listed folder. Without it, Kotlin files have colours but no types or navigation. It lists `frontend/` too, so that Prettier finds its settings there.

## Development servers

You also need any JDK from 17 up to start Gradle, which downloads the JDK 25 that compiles the project if you don't have it, and Node.js 26. Angular 22 refuses older versions such as 22.15. Install it once:

```bash
nvm install 26
```

Then open three terminals, each at the root of the project, and leave the last two running.

1. The database:

   ```bash
   docker compose up -d
   ```

2. The backend, on port 8080:

   ```bash
   cd backend && ./gradlew bootRun
   ```

3. The frontend, on port 4200:

   ```bash
   cd frontend && nvm use && npm ci && npm start
   ```

Open http://localhost:4200 when the third terminal shows that address. `npm run start:en` serves the English version instead: in development, Angular serves one language at a time.

## Change the API

The Angular services and models in `frontend/src/app/api/` are generated from the Kotlin controllers. After a change to the API, with Docker running:

```bash
cd backend && ./gradlew generateApi
```

Commit the generated files with the Kotlin change.

## Check before a push

```bash
./scripts/check.sh
```

The hook runs it before each push. In Claude Code, `/check` runs it and fixes what fails.

## Read more

- [Guide for AI agents](AGENTS.md), also a good summary of the architecture and conventions

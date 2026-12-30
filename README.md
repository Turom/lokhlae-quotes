# Lokhlae quotes

A web application that shows random quotes, without context. It started as an account on Twitter/X with about 500 posts. It is now a complete product: a public website, a protected back office, a database, and the server that runs them.

**Visit the site: [nocontext.lokhlae.me](https://nocontext.lokhlae.me)** (the quotes are in French)

I also use this project to work with an AI coding agent the way a team would, with written rules, automatic checks and a human review of every change. See [How I work with AI](#how-i-work-with-ai).

## In short

| Area | Technologies |
| --- | --- |
| **Website** | Angular 22, TypeScript, Angular Material, SCSS |
| **Server application** | Kotlin, Spring Boot 4, Java 25, REST API |
| **Database** | PostgreSQL 18, with Flyway to manage its structure |
| **Login and security** | Sign in with Google (OpenID Connect), Spring Security |
| **Automated tests** | Vitest, JUnit, Testcontainers |
| **Hosting** | Docker, Caddy (HTTPS), nginx, a Linux server |
| **Automation** | GitHub Actions, Dependabot, Git hooks |
| **AI** | Claude Code, with project guides, skills and an MCP server |

## Features

**For visitors**

- Show a random quote, and another one with a single button, never the same twice in a row
- Browse all the quotes in a list that loads more while you scroll
- Search by text or author. Accents, capitals and punctuation don't matter, and the matches are highlighted
- Share a quote with the phone's own share menu, or copy its link
- See the quote itself in the link preview, in Discord for example
- Use the site in French or English, with a dark or light theme
- Use it on any screen size. It is designed for phones first
- Install it on a phone, where it opens like an app (PWA)
- **Accessibility**: the site is designed for keyboard and screen reader use, and it respects the setting that reduces animations. Automatic checks look for accessibility mistakes in the code of the pages

**For managing the quotes**

- Log in with a Google account. Only the invited addresses get in, and the site never sees a password
- Stay logged in for 30 days, even when the server restarts
- Add, edit and delete quotes, from a phone or a computer

## Behind the scenes

- **One contract between the two sides.** The description of the API is generated from the Kotlin code, and the Angular code that calls it is generated from that description. An automatic check fails when they no longer match.
- **Tests in realistic conditions.** More than 170 automated tests. Those of the server application use a real PostgreSQL database, and a stand-in for Google to test the login.
- **Security by default.** Every new API address is private until a rule opens it. The application cannot change the structure of its own database, passwords stay out of the code, and the number of requests per visitor is limited.
- **Automated delivery.** GitHub checks every change, then builds the version to install. One command updates the server and keeps the previous version, to go back quickly.
- **Backups that were really restored.** The database is encrypted and saved outside the server every night, and a restore was tested with the real data.
- **Small on purpose.** Everything runs on a server with 1 processor core and 2 GB of memory. The pages of the back office are only downloaded by the people who open them.

## Performance

Measured on the live site on 30 December 2026.

**What the browser downloads**

A first visit to the home page downloads 301 kB in total. The other parts are only downloaded when somebody opens them.

```mermaid
%%{init: {"themeVariables": {"pie1": "#3a8ae6", "pie2": "#569be9", "pie3": "#70acee", "pie4": "#8abcf1", "pie5": "#a4cbf5", "pie6": "#bcd9f8", "pie7": "#d3e6fb", "pie8": "#f47230", "pie9": "#f2a600", "pieSectionTextColor": "#191919", "pieOpacity": "1", "pieStrokeColor": "#ffffff", "pieStrokeWidth": "2px", "pieOuterStrokeWidth": "0px"}}}%%
pie showData
    title Download size by part of the site, in kB
    "Home page: Angular and RxJS" : 100
    "Home page: fonts" : 82
    "Home page: installable app" : 32
    "Home page: Angular's router" : 27
    "Home page: Angular Material" : 23
    "Home page: icon, styles, page and quote" : 21
    "Home page: this project's own code" : 15
    "Added by the list and its search" : 47
    "Added by the back office" : 39
```

| Part | Size | What it is |
| --- | --- | --- |
| **Home page** | **301 kB** | Downloaded at the first visit. The browser then keeps the code, the styles and the fonts |
| &emsp;↳ Angular | 92 kB | The framework that runs the pages |
| &emsp;↳ Fonts | 82 kB | Lora for the quotes, Roboto for the rest |
| &emsp;↳ Installable app | 32 kB | Angular's service worker, which keeps the files of the site on the device, and the icon of the app. Most of it is downloaded after the first quote is shown |
| &emsp;↳ Angular's router | 27 kB | Goes from one page to another without reloading the site |
| &emsp;↳ Angular Material | 23 kB | Buttons, top bar and loading indicator, with their styles, and tools for accessibility |
| &emsp;↳ Icon, styles, page and quote | 21 kB | The icon of the browser tab is most of it, with 15 kB |
| &emsp;↳ This project's own code | 15 kB | The home page, the top bar, the footer, and the code that calls the API |
| &emsp;↳ RxJS | 8 kB | The library that Angular uses for the answers of the API |
| **List and search** | **+ 47 kB** | Downloaded when somebody opens the list. Most of it is the form components of Angular Material |
| **Back office** | **+ 39 kB** | Only for the people who manage the quotes. It also uses the form components of the list |

The sizes are the compressed ones, as they travel on the network. The files mix several libraries, so the share of each one is an estimate, made from the source maps of the build, and rounded.

**How fast the server answers**

Average time before the first byte of the answer, network included. 80 requests of each kind, one after the other, from a home internet connection to the live server (1 processor core, 2 GB of memory).

| Request | Average | 95% of the answers in less than |
| --- | --- | --- |
| A page | 14 ms | 17 ms |
| A random quote | 32 ms | 52 ms |
| The list, 20 quotes | 39 ms | 72 ms |
| A search | 38 ms | 84 ms |

**Lighthouse scores**

[Lighthouse](https://developer.chrome.com/docs/lighthouse) is Google's tool to grade web pages, out of 100. Each score is the median of several runs: 3 for a computer and 8 for a phone, where the scores vary more. The mobile test simulates a mid-range phone on a slow 4G connection.

| Page | Performance, computer | Performance, phone | Accessibility | Best practices |
| --- | --- | --- | --- | --- |
| Home page | 100 | 87 | 100 | 100 |
| List and search | 97 | 79 | 100 | 100 |
| Back office, new quote (*) | 100 | 89 | 100 | 100 |

(*) This page needs a login, so its scores come from a copy of the site with the same version.

The search engine score is left out, because the site asks search engines not to list it until its official launch.

## Code structure

- `backend/`: REST API in Kotlin with Spring Boot
- `frontend/`: Angular application, in French (default) and English
- `api/openapi.json`: the contract between the two, generated from the Kotlin code
- `compose.yaml`: PostgreSQL and the full stack in Docker
- `compose.prod.yaml`: the same on a server, with HTTPS and the images built by GitHub

## Architecture

This part is more technical.

```
browser ──► Caddy (HTTPS) ──► nginx (Angular files, /api proxy) ──► Spring Boot ──► PostgreSQL
```

**Frontend: Angular without zone.js**

- Zoneless: the state of the pages is in signals, so Angular updates only what changed
- Signal Forms for the search and the back office, and `rxResource` to read the API
- Standalone components. Every page except the home page is loaded only when it is opened

**Backend: a layered architecture**

- Controllers receive the requests, services contain the logic and the transactions, and repositories talk to the database. A controller never calls a repository
- The API exchanges its own objects (DTOs), never the database entities
- The code is grouped by feature, such as quotes and login, and errors follow a standard format (RFC 9457)

**Docker: each container gets only what it needs**

- On the server, separate private networks: only Caddy can be reached from the internet, and the database only by the backend
- The backend and nginx don't run as root. All the containers except the database have a read-only file system and lose the Linux privileges they don't need. On the server, none can gain new ones
- Passwords are given as secret files, only to the containers that use them, and never as environment variables
- Docker Compose profiles start only what is needed: the database alone for daily work, the full application on demand, and the backup tool only while a backup or a restore runs
- Every container has a memory limit

## How I work with AI

Claude, the AI model made by Anthropic, writes code in this project. I decide what to build, and I answer for the result.

**My method**

1. **I set the goal and the limits.** I choose the features, the technologies and what to leave out. For example, a search that tolerates typing errors was refused, because it was too much for this site.
2. **One subject at a time.** The login, the backups or the search each get their own conversation and end in small changes that are easy to review.
3. **I ask why.** I want the reasons and the alternatives behind a choice of architecture, security or hosting, and I challenge them before I accept it.
4. **I review everything.** The AI never commits or publishes code. I do it myself, after reading it.
5. **A correction becomes a rule.** When I correct something that could happen again, it goes in the written guides, so that the next conversation starts with it.

**The harness: what surrounds the AI to keep its work reliable**

- **Written guides**: [one for the whole project](AGENTS.md), [one for the backend](backend/AGENTS.md) and [one for the frontend](frontend/AGENTS.md). They contain the architecture, the conventions and the reasons behind them, and the AI reads only the ones it needs.
- **Limits**: [the settings](.claude/settings.json) refuse commits, pushes and pull requests by the AI, and access to the folder of passwords.
- **Expert knowledge**: the official skills of the Angular and Kotlin teams are installed, and the AI can search Angular's current documentation instead of relying on its memory.
- **The same checks for everyone**: [one command](scripts/check.sh) runs the tests, the code style and the builds. The AI runs it before it says that a change is done, Git runs it before each push, and GitHub runs the same checks again. The AI may not remove a test or weaken a rule to make it pass.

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

- [Guide for AI agents](AGENTS.md), also a more in-depth summary of the architecture and conventions

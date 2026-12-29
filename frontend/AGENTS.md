# Frontend guide

The rules and commands of the whole project are in [../AGENTS.md](../AGENTS.md).

## Angular skill

`angular-developer` is written by the Angular team and comes from [angular/skills](https://github.com/angular/skills).

1. If your tool does not support skills, read `.claude/skills/angular-developer/SKILL.md`.
2. Read the reference files it lists for the task, such as `references/signal-forms.md` for a form. Do not rely on memory for Angular APIs.
3. When a reference file is not enough, search angular.dev with the `search_documentation` tool of the `angular-cli` server. Its other tools are not needed here, even if the server asks to call them first.
4. The build that the skill asks for is part of `./scripts/check.sh`.

The skill also covers Tailwind CSS, reactive forms, `httpResource` and component harnesses. This project uses the conventions below instead.

## Conventions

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
- The paths of the pages are declared once, in `src/app/app.paths.ts`. The routes and every link use them. Only the tests write a path in full, to notice when one changes. Outside the frontend, `SecurityConfig.kt` contains `/admin` and `/login-error`, and `nginx.conf` the page of a quote.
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
- No `<svg>` in a template: use `<app-icon icon="…" />`. The drawings are in `src/app/shared/icon/icons.ts`, which every page downloads. The icons that only the back office uses go in a separate file in `feature/admin/`, as `IconShape` objects, and the template passes the drawing: `<app-icon [icon]="…" />`. `shared/icon/` must not import this file, so that the other pages do not download it.
- Animate with CSS only, inside `@media (prefers-reduced-motion: no-preference)`. The animations of the whole page are in `src/app/scss/_animations.scss`.
- No external scripts, styles, fonts or images: the Content-Security-Policy in `nginx.conf` blocks them.

### Languages

- French is the source language: write French text directly in the code.
- Mark every visible text with an explicit ID: `i18n="@@home.title"`, or `` $localize`:@@home.title:…` `` in TypeScript.
- After adding a text, run `npm run i18n:extract` and add the English version to `messages.en.json`.
- Each language is a separate build: French at `/`, English at `/en/`.
- Quotes are content, not interface text. They are not translated.

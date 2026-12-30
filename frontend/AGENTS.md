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
  - `util/`: the functions that belong to no single component or service, one per file with its spec, such as `util/route-path.ts`.
  - `testing/`: what several specs use.
  - `scss/`: the styles that belong to no single component. `src/styles.scss` loads the ones of the whole app.
  - `feature/`: one folder per feature, such as `feature/home/` and `feature/quote/`, with its components inside.
- A component never decides its own place: no `position`, `z-index`, `order`, `margin` or `flex` in its `:host`. The component that contains it sets them, on its tag, because the place depends on where it is used. When several pages place it the same way, they share a mixin, such as the ones of `scss/_sticky-bars.scss`. Only a page fills the screen by itself, with `flex: 1`: the router creates its element, so no parent can style it.
- Styles always go in the component's `.scss` file, even for one line, never in the `.ts` file. ESLint checks it.
- Forms use Signal Forms (`@angular/forms/signals`), not reactive or template-driven forms.
- The paths of the pages are declared once, in `src/app/app.paths.ts`. The routes and every link use them. Only the tests write a path in full, to notice when one changes. Outside the frontend, `SecurityConfig.kt` contains `/admin` and `/login-error`, and `nginx.conf` the page of a quote.
- Route parameters arrive as component inputs.
- Call the API through the generated services, with `rxResource` to read data: `stream: () => this.quotesService.getQuote({ id })`. No API path in a component.
- For the other calls, such as the ones that change something, use the observable: `pipe()` and `subscribe()`, no `async` / `await`. A promise is only for a function of Angular or of the browser that has nothing else, such as the submission of a Signal Form (`quote-form.ts`), `injectAsync` or the share menu.
- When a page cannot be shown, replace its content with `<app-error-page [code]="…" (retry)="…" />`, and get the code with `toErrorCode(resource.error())`. A new `ErrorCode` needs a text in `shared/error-page/error-page.ts`, or the build fails.
- Show an error in the page, next to what failed, whenever there is room for it, such as `<app-action-error>` under a form. A snackbar is the last choice, for an action that has no such place, like the logout in the footer. An error in a snackbar has no `duration` and a "Fermer" button, so it stays until the visitor closes it or a new message replaces it. A new try removes it.
- Pages are lazy loaded, the back office included, except the home page, which is also the page of a quote (one route and one component, so that the big button and its animation stay when the visitor goes from a shared quote to a random one): it is the entrance of the site, and it shows its quote sooner this way. Heavy modules, such as the forms and Material's form fields, must stay out of what the home page downloads: never import them in the toolbar, the footer or a component that the home page uses.
- In the tests, find an element with `byTestId('…')`, or several with `allByTestId('…')`, from `src/app/testing/by-test-id.ts`, and give it a `data-test-id` in the template. No `querySelector` with a tag or a class, and no search by text. Check a text only when it comes from the data of the test, such as the content of a quote.
- Accessibility attributes, such as `role`, `tabindex` and `aria-*`, go in the `.html` file, never in the `host` of a component, so that a review finds them all in the templates. Only the options of a Material dialog stay in the `.ts` file.
- Every page has one `h1`, and one element with `data-page-focus`, which gets the focus after a navigation (`PageFocusService`). It is the `h1` with `tabindex="-1"`, unless something else is more useful to a screen reader. It must be there before the data arrives.
- The tab title is only the name of the site, except on the list and the help page, where it also contains the `h1`, and in the back office, where it starts with "Admin".
- Mobile first. Check every page at 375 px wide, in light and dark.
- No width written in a media query. Use `ScreenService`, which follows the breakpoints of Angular's CDK.
- The footer stays on screen, but not the header. On the list, the search stays too. The footer has a link to the home page everywhere except on the home page and the page of a quote: see `homeLink` in `footer.ts`. In the back office, a logout button replaces the footer's link to it. The other pages never ask who is logged in, so they keep the link. Anything else that sticks to the bottom goes above the footer, with `bottom: var(--footer-height)`. The bars are in `scss/_sticky-bars.scss`.
- Every page of the back office contains `<app-admin-nav />`, its two links above the footer. It ends the page, except before a long list, so that the keyboard reaches it. Each page puts it there with `@include sticky-admin-nav`, from `scss/_sticky-bars.scss`. What the user typed in a page of the back office and must find again is in `BackOfficeStateService`.
- Colours come from Material's `--mat-sys-*` variables. No fixed colours, which break one of the themes. The purples of the brand are set once, as theme overrides in `src/app/scss/_material.scss`.
- Change the look of a Material component only with Material's tokens: `mat.theme` and `mat.<component>-overrides` in `src/app/scss/_material.scss` for the whole app, `mat.<component>-overrides` in a component for one place. Never write custom CSS or `!important` on a Material component. To position one, style an element around it.
- No `<svg>` in a template: use `<app-icon [icon]="icons.share" />`, with `protected readonly icons = ICONS;` in the component. The drawings are in `src/app/shared/icon/icons.ts`, which every page downloads. The icons that only the back office uses go in a separate file in `feature/admin/`. `shared/icon/` must not import this file, so that the other pages do not download it.
- Animate with CSS only, inside `@media (prefers-reduced-motion: no-preference)`. The animations of the whole page are in `src/app/scss/_animations.scss`.
- The site can be installed on a phone. Only the production build has the service worker: test it with the full stack, not with `ng serve`. In `ngsw-config.json`:
  - Only the files of the home page are downloaded in advance. The rest is kept once a page needs it, so a visitor never downloads the back office. A new file of the home page that is not a `chunk-*.js` goes in the group `home`.
  - The pages come from the server first (`freshness`), and from the device only without a connection. With the default strategy, a page could open with an old list of files that the server no longer has.
  - No answer of the API is ever kept: do not add `dataGroups`.
  - The French worker also sees the addresses of the backend (`/api/`) and of the English site (`/en/`), and must not answer them: see `navigationUrls`.
- The icons of the installed app, in `public/icons/`, are exported from `app-icon.svg`.
- No external scripts, styles, fonts or images: the Content-Security-Policy in `nginx.conf` blocks them.

### Languages

- French is the source language: write French text directly in the code.
- Mark every visible text with an explicit ID: `i18n="@@home.title"`, or `` $localize`:@@home.title:…` `` in TypeScript.
- After adding a text, run `npm run i18n:extract` and add the English version to `messages.en.json`.
- Each language is a separate build: French at `/`, English at `/en/`.
- Quotes are content, not interface text. They are not translated.

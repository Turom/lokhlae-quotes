export type Language = {
  code: string;
  /** In the language itself, so that the people who look for it can read it. */
  name: string;
  /** Where its build is served. */
  basePath: string;
};

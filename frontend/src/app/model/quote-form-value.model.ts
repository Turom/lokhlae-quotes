/** What the fields of a quote contain. A field that is not filled in is an empty text. */
export type QuoteFormValue = {
  content: string;
  author: string;
  /** In the time zone of the user, as a `datetime-local` field writes it: `2026-12-29T18:30`. */
  postedAt: string;
};

# How the highlight works

The backend finds the quotes, but does not say where the search is in them. The frontend finds the place again, in the text it received.

Example: the quote `Un Été à la mer` and the search `ete a`.

1. **Simplify both texts.** `toSearchable()` removes the case and the accents, and turns the signs and line breaks between two words into one space. The quote becomes `un ete a la mer`.
2. **Remember the original positions.** The simplified text can have another length: "œ" becomes "oe", and "…" followed by a space becomes one space. For each simplified character, `starts` and `ends` keep the place in the original of the one it comes from.
3. **Search and cut.** `splitMatches()` looks for the search with `indexOf`, then uses these positions to cut the original text into parts. Put together, the parts always give the original text back.

   | Part      | Match |
   | --------- | ----- |
   | `Un `     | no    |
   | `Été à`   | yes   |
   | ` la mer` | no    |

4. **Display.** `app-highlight` puts the matches in a `<mark>` and the other parts in a `<span>`.

## Good to know

- **The rule exists twice.** `toSearchable()` repeats the SQL function `searchable()`, in `backend/src/main/resources/db/migration/V1__create_schema.sql`. Change both together, or the list shows quotes where nothing is highlighted. No test compares the two.
- **A quote or a search cannot inject HTML.** Angular displays the parts as text, without `innerHTML`.
- **The search is not a regular expression.** Its special characters count as signs.
- **`Intl.Collator` cannot replace this.** It ignores case and accents, but only compares two whole texts. It does not find one inside the other.

The special cases, such as half of an "œ" or an emoji, are in `split-matches.spec.ts`.

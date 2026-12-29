import { TextPart } from '../../model/text-part.model';

/** Letters that Unicode does not split into a letter and an accent. */
const LIGATURES: Record<string, string> = { œ: 'oe', æ: 'ae' };

/** What the search compares, with the place of each character in the original text. */
type Searchable = {
  text: string;
  starts: number[];
  ends: number[];
};

/**
 * Cuts a text around each place where the search is found. The parts put together give the text back.
 *
 * It must find what the backend finds, so it repeats the rule of the SQL function `searchable()`:
 * only letters and digits, without case or accents. Anything between them counts as one space.
 *
 * `highlight.md` in this folder explains the steps with an example.
 */
export function splitMatches(text: string, search: string): TextPart[] {
  const wanted = toSearchable(search).text.trim();
  if (!wanted) {
    return [{ text, isMatch: false }];
  }

  const { text: searchable, starts, ends } = toSearchable(text);
  const parts: TextPart[] = [];
  let done = 0;
  let found = searchable.indexOf(wanted);
  while (found !== -1) {
    const next = found + wanted.length;
    // Half of an "œ" can match. The whole letter is then highlighted, and only once.
    const start = Math.max(starts[found], done);
    const end = ends[next - 1];
    if (start > done) {
      parts.push({ text: text.slice(done, start), isMatch: false });
    }
    if (end > start) {
      parts.push({ text: text.slice(start, end), isMatch: true });
    }
    done = end;
    found = searchable.indexOf(wanted, next);
  }
  if (done < text.length) {
    parts.push({ text: text.slice(done), isMatch: false });
  }
  return parts;
}

/**
 * Simplifies a text like the SQL function `searchable()`, and remembers where each character comes from.
 *
 * The result can be shorter or longer than the original: "Ma sœur… Été" gives "ma soeur ete". For each
 * character of the result, `starts` and `ends` give the place in the original of the one it comes from.
 * Both letters of "oe" therefore point to the same "œ".
 *
 * Unlike the SQL function, it keeps a space at the start and at the end.
 */
function toSearchable(original: string): Searchable {
  const result: Searchable = { text: '', starts: [], ends: [] };
  let start = 0;
  for (const character of original) {
    const end = start + character.length;
    const letters = simplify(character);
    if (!letters && result.ends.length > 0) {
      // An accent written as a separate character belongs to the letter before it.
      result.ends[result.ends.length - 1] = end;
    }
    for (const letter of letters) {
      if (letter !== ' ' || !result.text.endsWith(' ')) {
        result.text += letter;
        // An index counts UTF-16 units, and some letters have two.
        for (let unit = 0; unit < letter.length; unit++) {
          result.starts.push(start);
          result.ends.push(end);
        }
      }
    }
    start = end;
  }
  return result;
}

/** "É" gives "e", "œ" gives "oe", and a sign gives a space. */
function simplify(character: string): string {
  const letter = character.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  return (LIGATURES[letter] ?? letter).replace(/[^\p{L}\p{Nd}]/gu, ' ');
}

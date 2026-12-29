import { splitMatches } from './split-matches';

describe('splitMatches', () => {
  /** The text with brackets around what is highlighted. */
  function highlight(text: string, search: string): string {
    return splitMatches(text, search)
      .map((part) => (part.isMatch ? `[${part.text}]` : part.text))
      .join('');
  }

  it.each([
    ['a part of a word', 'Du fromage', 'froma', 'Du [froma]ge'],
    ['every place', 'Une soupe, deux soupes', 'soupe', 'Une [soupe], deux [soupe]s'],
    ['without case or accents', 'Un Été à la mer', 'ete a', 'Un [Été à] la mer'],
    ['an accent that is only in the search', 'Un ete', 'Été', 'Un [ete]'],
    [
      'an accent written as a separate character',
      'Un e\u0301te\u0301.',
      'ete',
      'Un [e\u0301te\u0301].',
    ],
    ['letters that count for two', 'Ma sœur', 'soeur', 'Ma [sœur]'],
    ['half of a letter that counts for two', 'Un œuf', 'o', 'Un [œ]uf'],
    ['across signs and lines', "Aujourd'hui…\nnon !", 'hui non', "Aujourd'[hui…\nnon] !"],
    ['with other signs in the search', 'Porte-clés', ' porte clés !', '[Porte-clés]'],
    ['after an emoji', '🐸🐸 Grenouille', 'gre', '🐸🐸 [Gre]nouille'],
  ])('finds %s', (_, text, search, expected) => {
    expect(highlight(text, search)).toBe(expected);
  });

  it.each(['', '  ', '?!', 'absent'])('highlights nothing for "%s"', (search) => {
    expect(highlight('Quoi ?!', search)).toBe('Quoi ?!');
  });

  it('takes the special characters of a regular expression as signs', () => {
    expect(highlight('Un (petit) test', '.*(petit')).toBe('Un ([petit]) test');
  });
});

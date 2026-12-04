import { describe, expect, it } from 'vitest';
import { acronym, matchesSchool, matchRank } from './schoolSearch';
import { realSchools } from '../../logic/fixtures';

const find = (q: string) => realSchools.filter((s) => matchesSchool(q, s)).map((s) => s.id);

describe('school search', () => {
  it('builds acronyms without filler words', () => {
    expect(acronym('Massachusetts Institute of Technology')).toBe('mit');
    expect(acronym('University of California, Los Angeles')).toBe('ucla');
  });

  it('finds schools by short form, words or id', () => {
    expect(find('mit')).toContain('mit');
    expect(find('ucla')).toEqual(['ucla']);
    expect(find('unc')).toContain('unc');
    expect(find('georgia tech')).toEqual(['gatech']);
    expect(find('Johns')).toEqual(['jhu']);
  });

  it('matches everything for an empty query and nothing for nonsense', () => {
    expect(find('')).toHaveLength(realSchools.length);
    expect(find('zzzz')).toEqual([]);
  });
});

describe('matchRank', () => {
  const ranked = (q: string) =>
    realSchools
      .filter((s) => matchesSchool(q, s))
      .map((s, i) => ({ s, i, r: matchRank(q, s) }))
      .sort((a, b) => a.r - b.r || a.i - b.i)
      .map((x) => x.s.id);

  it('puts a whole-word match first: "william" → William & Mary', () => {
    expect(ranked('william')[0]).toBe('william-and-mary');
    expect(ranked('william')).toContain('williams');
  });

  it('puts an exact acronym or id first', () => {
    expect(ranked('mit')[0]).toBe('mit');
    expect(ranked('ucla')[0]).toBe('ucla');
    expect(ranked('umbc')[0]).toBe('umbc');
  });
});

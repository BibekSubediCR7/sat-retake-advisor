import { describe, expect, it } from 'vitest';
import { toSuggestionRecord, validateSuggestion } from './schoolSuggestion';

const states = ['FL', 'MD'];

describe('validateSuggestion', () => {
  it('needs only a name', () => {
    expect(validateSuggestion({ name: 'Florida Polytechnic University', state: '', website: '' }, states)).toEqual({});
  });
  it('rejects short names, links or emails in the name, unknown states and non-https links', () => {
    expect(Object.keys(validateSuggestion({ name: 'x', state: '', website: '' }, states))).toEqual(['name']);
    expect(Object.keys(validateSuggestion({ name: 'me@x.com', state: '', website: '' }, states))).toEqual(['name']);
    expect(Object.keys(validateSuggestion({ name: 'Good U', state: 'ZZ', website: '' }, states))).toEqual(['state']);
    expect(Object.keys(validateSuggestion({ name: 'Good U', state: 'FL', website: 'http://a.edu' }, states))).toEqual(['website']);
    expect(Object.keys(validateSuggestion({ name: 'Good U', state: 'FL', website: 'a.edu' }, states))).toEqual(['website']);
    expect(Object.keys(validateSuggestion({ name: 'a'.repeat(101), state: '', website: '' }, states))).toEqual(['name']);
  });
  it('stores trimmed values only', () => {
    expect(toSuggestionRecord({ name: '  Good   U ', state: 'MD', website: ' https://good.edu ' })).toEqual({
      name: 'Good U',
      state: 'MD',
      website: 'https://good.edu',
    });
  });
});

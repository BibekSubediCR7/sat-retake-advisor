import { describe, expect, it } from 'vitest';
import { makeSchool, real } from '../../logic/fixtures';
import { admitRateText, thirdPartyText } from './cardText';

describe('third-party wording', () => {
  it('says which values came from BigFuture and when they were read', () => {
    expect(thirdPartyText(real('florida-state'))).toBe(
      "Not found on the school's own site: total SAT range, Reading and Writing range, Math range and admissions figures from BigFuture (College Board), read Dec 4, 2026. The site does not say which year these figures describe.",
    );
    expect(thirdPartyText(real('buffalo'))).toMatch(/^Not found on the school's own site: total SAT range from BigFuture/);
    expect(thirdPartyText(real('mit'))).toBeNull();
  });

  it('labels the admit rate with its source when it came from a third party', () => {
    expect(admitRateText(real('barnard'))).toBe('Admit rate 8.8%, from BigFuture (College Board), read Dec 4, 2026');
    expect(admitRateText(makeSchool())).toBe('Admit rate 40.0% (2025-26)');
  });
});

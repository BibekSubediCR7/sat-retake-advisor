import { describe, expect, it } from 'vitest';
import { evaluateSchool } from './evaluateSchool';
import { makeInput, makeSchool } from './fixtures';
import { sendScoreAdvice } from './sendScore';

const DATES: never[] = [];
const withScore = (rw: number, math: number) => makeInput({ latest: { total: rw + math, rw, math } });
const TODAY = '2026-12-22';
const optional = (extra = {}) =>
  makeSchool({
    testPolicy: [{ fromEntryYear: 2027, domestic: 'optional', international: 'optional', source: 'https://example.edu/testing' }],
    ...extra,
  });
const advice = (school: ReturnType<typeof makeSchool>, rw: number, math: number) =>
  sendScoreAdvice(evaluateSchool(school, withScore(rw, math), DATES, TODAY));

describe('sendScoreAdvice', () => {
  it('test-optional: send at or above the median, your call from the 25th, withhold below it', () => {
    const s = optional();
    const { p25, p50 } = s.sat.total as { p25: number; p50: number };
    expect(advice(s, p50 / 2, p50 / 2)).toBe('send');
    expect(advice(s, p25 / 2, p25 / 2)).toBe('your-call');
    expect(advice(s, p25 / 2 - 10, p25 / 2)).toBe('withhold');
  });

  it('uses the estimated median when none is published', () => {
    const s = optional({ sat: { ...makeSchool().sat, total: { p25: 1400, p50: null, p75: 1500 } } });
    expect(advice(s, 725, 725)).toBe('send'); // 1450 = midpoint
    expect(advice(s, 720, 720)).toBe('your-call');
  });

  it('required schools say required, whatever the score', () => {
    expect(advice(makeSchool(), 300, 300)).toBe('required');
  });

  it('no advice for test-blind schools or without a total range', () => {
    const blind = makeSchool({
      testPolicy: [{ fromEntryYear: 2027, domestic: 'test-blind', international: 'test-blind', source: 'https://example.edu/testing' }],
    });
    expect(advice(blind, 700, 700)).toBeNull();
    const noTotal = optional({ sat: { ...makeSchool().sat, total: { p25: null, p50: null, p75: null } } });
    expect(advice(noTotal, 700, 700)).toBeNull();
  });
});

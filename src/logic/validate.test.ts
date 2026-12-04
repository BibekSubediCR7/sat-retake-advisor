import { describe, expect, it } from 'vitest';
import { validateInput } from './validate';
import { makeInput } from './fixtures';

const known = new Set(['test-u', 'mit', 'yale']);
const TODAY = '2026-11-25';
const fields = (input = makeInput()) => validateInput(input, known, TODAY).map((e) => e.field);

describe('validateInput', () => {
  it('accepts a valid input', () => {
    expect(validateInput(makeInput(), known, TODAY)).toEqual([]);
  });

  it('requires total = R&W + Math', () => {
    const errs = validateInput(makeInput({ latest: { total: 1430, rw: 700, math: 720 } }), known, TODAY);
    expect(errs).toEqual([{ field: 'latest.total', message: 'Total must equal Reading and Writing + Math (1420).' }]);
  });

  it.each([
    [{ total: 1605, rw: 800, math: 805 }, ['latest.math']],
    [{ total: 1610, rw: 810, math: 800 }, ['latest.rw']],
    [{ total: 395, rw: 195, math: 200 }, ['latest.rw']],
    [{ total: 405, rw: 205, math: 200 }, ['latest.rw']],
    [{ total: Number.NaN, rw: Number.NaN, math: 720 }, ['latest.rw']],
  ])('rejects out-of-range or off-step section scores %j (no separate total error)', (latest, expected) => {
    expect(fields(makeInput({ latest }))).toEqual(expected);
  });

  it('accepts the scale edges 400/200 and 1600/800', () => {
    expect(fields(makeInput({ latest: { total: 400, rw: 200, math: 200 } }))).toEqual([]);
    expect(fields(makeInput({ latest: { total: 1600, rw: 800, math: 800 } }))).toEqual([]);
  });

  it('allows up to 5 other test dates, not 6', () => {
    const a = { rw: 650, math: 700, testMonth: '2026-03' };
    expect(fields(makeInput({ sittings: 6, pastAttempts: Array(5).fill(a) }))).toEqual([]);
    expect(fields(makeInput({ sittings: 6, pastAttempts: Array(6).fill(a) }))).toEqual(['sittings', 'pastAttempts']);
  });

  it('asks how many times the SAT was taken: 1 to 6, at least the test dates entered', () => {
    expect(fields(makeInput({ sittings: 0 }))).toEqual(['sittings']);
    expect(fields(makeInput({ sittings: 7 }))).toEqual(['sittings']);
    expect(fields(makeInput({ sittings: Number.NaN }))).toEqual(['sittings']);
    expect(fields(makeInput({ sittings: 4 }))).toEqual([]);
    const a = { rw: 650, math: 700 };
    expect(validateInput(makeInput({ sittings: 2, pastAttempts: [a, a] }), known, TODAY)).toEqual([
      { field: 'sittings', message: 'You entered 3 test dates, more than the 2 times you chose here.' },
    ]);
  });

  it('checks each other test date: scores; month optional, but whole and not in the future', () => {
    const f = fields(
      makeInput({
        sittings: 5,
        pastAttempts: [
          { rw: 655, math: 700, testMonth: '2026-03' },
          { rw: 650, math: 700 },
          { rw: 650, math: 700, testMonth: '2026-12' },
          { rw: 650, math: 700, testMonth: '2026-' },
        ],
      }),
    );
    expect(f).toEqual(['pastAttempts.0.rw', 'pastAttempts.2.testMonth', 'pastAttempts.3.testMonth']);
  });

  it('requires 1 to 15 known, unique schools', () => {
    expect(fields(makeInput({ schoolIds: [] }))).toEqual(['schoolIds']);
    expect(fields(makeInput({ schoolIds: Array.from({ length: 16 }, (_, i) => `s${i}`) }))).toEqual(['schoolIds']);
    expect(fields(makeInput({ schoolIds: ['mit', 'mit'] }))).toEqual(['schoolIds']);
    expect(fields(makeInput({ schoolIds: ['mit', 'nowhere'] }))).toEqual(['schoolIds']);
    expect(fields(makeInput({ schoolIds: ['mit', 'yale', 'test-u'] }))).toEqual([]);
  });

  it('checks the context fields', () => {
    const bad = makeInput({
      entryYear: 2026 as never,
      applicantType: 'other' as never,
      round: 'REA' as never,
    });
    expect(fields(bad)).toEqual(['entryYear', 'applicantType', 'round']);
  });

  it('asks the country only of international applicants', () => {
    expect(fields(makeInput({ applicantType: 'international', country: 'NP' }))).toEqual([]);
    expect(fields(makeInput({ applicantType: 'international', country: null }))).toEqual(['country']);
    expect(fields(makeInput({ applicantType: 'international', country: 'Nepal' }))).toEqual(['country']);
    expect(fields(makeInput({ applicantType: 'domestic', country: 'US' }))).toEqual(['country']);
  });
});

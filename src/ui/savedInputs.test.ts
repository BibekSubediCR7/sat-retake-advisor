import { describe, expect, it } from 'vitest';
import { emptyForm } from './form/formState';
import { clearSaved, loadSaved, parseSaved, saveInputs, type SavedInputs } from './savedInputs';

function fakeStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    m,
  };
}

const data: SavedInputs = {
  form: { ...emptyForm, rw: '700', math: '720', sittings: '2', entryYear: '2028', applicantType: 'domestic',
    attempts: [{ key: 7, rw: '650', math: '760', month: '03', year: '2026' }] },
  schoolIds: ['mit', 'duke'],
  round: 'EA',
};

describe('remember on this device', () => {
  it('saves, loads and clears', () => {
    const s = fakeStorage();
    expect(loadSaved(s)).toBeNull();
    saveInputs(data, s);
    expect(loadSaved(s)).toEqual({ ...data, form: { ...data.form, attempts: [{ ...data.form.attempts[0], key: 1 }] } });
    clearSaved(s);
    expect(s.m.size).toBe(0);
  });

  it('ignores and removes malformed data', () => {
    const s = fakeStorage();
    s.setItem('sra.saved.v1', '{"v":1,"form":{"rw":7}}');
    expect(loadSaved(s)).toBeNull();
    expect(s.m.size).toBe(0);
    expect(parseSaved('not json')).toBeNull();
    expect(parseSaved(JSON.stringify({ v: 1, ...data, round: 'XX' }))).toBeNull();
    expect(parseSaved(JSON.stringify({ v: 1, ...data, schoolIds: Array(16).fill('mit') }))).toBeNull();
    expect(parseSaved(JSON.stringify({ v: 2, ...data }))).toBeNull();
  });

  it('works when storage is blocked', () => {
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } };
    expect(loadSaved(blocked)).toBeNull();
    expect(() => saveInputs(data, blocked)).not.toThrow();
    expect(() => clearSaved(blocked)).not.toThrow();
  });
});

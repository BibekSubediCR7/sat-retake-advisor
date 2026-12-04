import { describe, expect, it } from 'vitest';
import schools from '../../data/schools.json';
import { REGIONS, STATES, regionOf } from './geo';
import { checkSchools } from './schema';

describe('locations', () => {
  it('has 50 states and DC, each in one Census region', () => {
    expect(Object.keys(STATES)).toHaveLength(51);
    for (const s of Object.values(STATES)) expect(REGIONS).toContain(s.region);
    expect(regionOf('MD')).toBe('South');
    expect(regionOf('XX')).toBeNull();
  });

  it('every school has a known state and a location source', () => {
    for (const s of schools as { location: { state: string }; sources: { location: string } }[]) {
      expect(STATES[s.location.state]).toBeTruthy();
      expect(s.sources.location).toMatch(/^https:\/\/bigfuture\.collegeboard\.org\/colleges\//);
    }
    const bad = JSON.parse(JSON.stringify(schools));
    bad[0].location.state = 'ZZ';
    expect(checkSchools(bad).errors.some((e) => e.where === 'mit.location.state')).toBe(true);
  });
});

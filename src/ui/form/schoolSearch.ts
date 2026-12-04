import type { AppSchool } from '../../data/schema';

const STOP = new Set(['of', 'at', 'the', 'and', 'in']);

/** "University of California, Los Angeles" → "ucla"; "Massachusetts Institute of Technology" → "mit". */
export function acronym(name: string): string {
  return name
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !STOP.has(w))
    .map((w) => w[0])
    .join('');
}

/**
 * Every query word must match the start of a word in the name, part of the id,
 * or the start of the name's acronym. "georgia tech", "unc", "ucla", "mit" all work.
 */
export function matchesSchool(query: string, school: Pick<AppSchool, 'id' | 'name'>): boolean {
  const tokens = query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  if (!tokens.length) return true;
  const words = school.name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const abbr = acronym(school.name);
  return tokens.every((t) => words.some((w) => w.startsWith(t)) || school.id.includes(t) || abbr.startsWith(t));
}

/**
 * How well a matching school fits the query, lower is better:
 * 0 = the acronym or id is the query ("mit", "ucla"), 1 = every query word is a whole word
 * of the name ("william" → William & Mary before Williams College), 2 = prefix matches only.
 */
export function matchRank(query: string, school: Pick<AppSchool, 'id' | 'name'>): number {
  const q = query.toLowerCase().trim();
  const tokens = q.split(/[^a-z0-9]+/).filter(Boolean);
  if (!tokens.length) return 2;
  if (tokens.length === 1 && (acronym(school.name) === tokens[0] || school.id === tokens[0])) return 0;
  const words = new Set(school.name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
  return tokens.every((t) => words.has(t)) ? 1 : 2;
}

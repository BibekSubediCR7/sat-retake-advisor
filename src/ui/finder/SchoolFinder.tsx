import { useId, useMemo, useState, type ReactNode } from 'react';
import { Check, Plus } from 'lucide-react';
import { MAX_SCHOOLS, type FinderResult, type FinderRow, type FitLabel } from '../../logic';
import { Section } from '../parts/Section';
import { Stamp } from '../parts/Stamp';
import { linkButton, monoLabel } from '../parts/styles';
import { fitStampText, fitTone } from '../report/cardText';
import { REGIONS, STATES, type Region } from '../../data/geo';
import { fieldControl } from '../parts/styles';
import { belowNote, locationText, noRangeText, policyShort, rangeText, rankText } from './finderText';

type TypeFilter = 'all' | 'national-university' | 'liberal-arts-college';

const TYPE_OPTIONS: [TypeFilter, string][] = [
  ['all', 'All schools'],
  ['national-university', 'National universities'],
  ['liberal-arts-college', 'Liberal arts colleges'],
];

const GROUPS: [FitLabel, string][] = [
  ['safety', 'Safety by score'],
  ['target', 'Target by score'],
  ['reach', 'Reach by score'],
];

interface SchoolFinderProps {
  result: FinderResult;
  selected: readonly string[];
  onAdd: (schoolId: string) => void;
}

function AddButton({ row, selected, onAdd }: { row: FinderRow } & Omit<SchoolFinderProps, 'result'>) {
  if (selected.includes(row.schoolId)) {
    return (
      <span className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-stamp-green">
        <Check size={14} aria-hidden="true" /> On your list
      </span>
    );
  }
  const full = selected.length >= MAX_SCHOOLS;
  return (
    <button
      type="button"
      className={`${linkButton} disabled:cursor-not-allowed disabled:text-ink-muted disabled:no-underline`}
      disabled={full}
      onClick={() => onAdd(row.schoolId)}>
      <Plus size={14} className="mr-1.5" aria-hidden="true" />
      {full ? `Your list is full (${MAX_SCHOOLS})` : 'Add to my list'}
      <span className="sr-only"> ({row.name})</span>
    </button>
  );
}

function Row({ row, children, ...add }: { row: FinderRow; children?: ReactNode } & Omit<SchoolFinderProps, 'result'>) {
  const range = rangeText(row);
  return (
    <li className="grid gap-1 border-t border-dashed border-rule-light py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-4">
      <div className="min-w-0">
        <p className="font-scoreSerif text-lg font-bold leading-snug text-ink">{row.name}</p>
        <p className="text-sm text-ink-muted">
          {rankText(row)} · {locationText(row.location)} · {policyShort(row)}
        </p>
        {range && <p className="text-base text-ink-soft">{range}</p>}
        {children}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 sm:flex-col sm:items-end">
        {row.fitLabel && <Stamp tone={fitTone[row.fitLabel]}>{fitStampText(row.fitLabel)}</Stamp>}
        <AddButton row={row} {...add} />
      </div>
    </li>
  );
}

function More({ title, rows, render }: { title: string; rows: FinderRow[]; render: (r: FinderRow) => ReactNode }) {
  if (!rows.length) return null;
  return (
    <details className="border border-rule bg-paper-light">
      <summary className="min-h-[44px] cursor-pointer px-4 py-3 font-scoreSerif text-base font-bold text-ink">
        {title} ({rows.length})
      </summary>
      <ul className="m-0 list-none px-4 pb-2">{rows.map(render)}</ul>
    </details>
  );
}

/** "Schools that fit your score": every school, sorted by where the student's score falls (v2.1). */
export function SchoolFinder({ result, selected, onAdd }: SchoolFinderProps) {
  const [type, setType] = useState<TypeFilter>('all');
  const [hideReach, setHideReach] = useState(false);
  const [region, setRegion] = useState<Region | ''>('');
  const [state, setState] = useState('');
  const name = useId();
  const regionId = useId();
  const stateId = useId();
  // Only states that have schools (in the chosen region), A–Z by name.
  const states = useMemo(() => {
    const all = [...result.fits, ...result.below, ...result.blind, ...result.noRange].map((r) => r.location.state);
    return [...new Set(all)]
      .filter((s) => !region || STATES[s]?.region === region)
      .sort((a, b) => STATES[a]!.name.localeCompare(STATES[b]!.name));
  }, [result, region]);
  const keep = (r: FinderRow) =>
    (type === 'all' || r.category === type) &&
    (!region || STATES[r.location.state]?.region === region) &&
    (!state || r.location.state === state);
  const fits = result.fits.filter(keep);
  const add = { selected, onAdd };

  return (
    <div className="print:hidden">
      <Section id="finder" numeral="A" title="Schools that fit your score" kicker="School finder · score ranges only">
        <p className="text-base text-ink-soft">
          Schools in this tool where your score is at or above the 25th percentile of admitted students who sent SAT
          scores. This is based on score ranges only, not a chance of admission: grades, courses, essays and
          activities count too.
        </p>

        <fieldset className="mt-4">
          <legend className={`${monoLabel} mb-2 text-ink-muted`}>Show</legend>
          <div className="flex flex-wrap gap-x-5">
            {TYPE_OPTIONS.map(([v, l]) => (
              <label key={v} className="inline-flex min-h-[44px] items-center gap-2 text-base text-ink">
                <input
                  type="radio"
                  name={name}
                  value={v}
                  checked={type === v}
                  onChange={() => setType(v)}
                  className="h-4 w-4 accent-seal-red"
                />
                {l}
              </label>
            ))}
            <label className="inline-flex min-h-[44px] items-center gap-2 text-base text-ink">
              <input
                type="checkbox"
                checked={hideReach}
                onChange={(e) => setHideReach(e.target.checked)}
                className="h-4 w-4 accent-seal-red"
              />
              Hide Reach schools
            </label>
          </div>
        </fieldset>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={regionId} className={`${monoLabel} mb-1 block text-ink-muted`}>
              Region (US Census)
            </label>
            <select
              id={regionId}
              value={region}
              onChange={(e) => {
                setRegion(e.target.value as Region | '');
                setState('');
              }}
              className={fieldControl}
            >
              <option value="">All regions</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={stateId} className={`${monoLabel} mb-1 block text-ink-muted`}>
              State
            </label>
            <select id={stateId} value={state} onChange={(e) => setState(e.target.value)} className={fieldControl}>
              <option value="">{region ? `All states in the ${region}` : 'All states'}</option>
              {states.map((s) => (
                <option key={s} value={s}>
                  {STATES[s]!.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="mt-3 text-base text-ink" aria-live="polite">
          <strong>{fits.length}</strong> {fits.length === 1 ? 'school fits' : 'schools fit'} your score.
          {selected.length > 0 && ` ${selected.length} of ${MAX_SCHOOLS} on your list.`}
        </p>

        {GROUPS.filter(([g]) => !(hideReach && g === 'reach')).map(([g, title]) => {
          const rows = fits.filter((r) => r.fitLabel === g);
          if (!rows.length) return null;
          return (
            <div key={g} className="mt-5">
              <h3 className={`${monoLabel} text-seal-red`}>
                {title} ({rows.length})
              </h3>
              <ul className="m-0 mt-1 list-none p-0">
                {rows.map((r) => (
                  <Row key={r.schoolId} row={r} {...add} />
                ))}
              </ul>
            </div>
          );
        })}

        <div className="mt-6 space-y-2">
          <More
            title="Below the 25th percentile"
            rows={result.below.filter(keep)}
            render={(r) => (
              <Row key={r.schoolId} row={r} {...add}>
                {belowNote(r) && <p className="text-sm text-ink-muted">{belowNote(r)}</p>}
              </Row>
            )}
          />
          <More
            title="SAT not considered (test-blind)"
            rows={result.blind.filter(keep)}
            render={(r) => <Row key={r.schoolId} row={r} {...add} />}
          />
          <More
            title="No published total score range"
            rows={result.noRange.filter(keep)}
            render={(r) => (
              <Row key={r.schoolId} row={r} {...add}>
                <p className="text-sm text-ink-muted">{noRangeText(r)}</p>
              </Row>
            )}
          />
        </div>

        <p className="mt-4 text-sm italic text-ink-muted">
          Add schools to your list, then press &ldquo;Check my scores&rdquo; for each school&rsquo;s card with its
          sources, deadlines and retake advice.
        </p>
      </Section>
    </div>
  );
}

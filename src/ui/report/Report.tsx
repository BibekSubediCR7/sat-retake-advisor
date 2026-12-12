import { useId, useRef, useState } from 'react';
import { HeartHandshake, MessageCircleQuestion, PencilLine } from 'lucide-react';
import { countHelpClick } from '../../backend';
import { SAVING_ENABLED, site } from '../../config/site';
import type { AppSchool, SatDatesFile } from '../../data/schema';
import { LABEL_DISCLAIMER, ROUNDS, type Round, type StudentInput, type Verdict as VerdictData } from '../../logic';
import type { Report as ReportData } from '../../logic';
import { sortResults } from '../../logic/order';
import { bestSitting, superscore, allSittings } from '../../logic/superscore';
import { ExternalLink } from '../parts/ExternalLink';
import { Section } from '../parts/Section';
import { SourceLine } from '../parts/SourceLine';
import { Stamp } from '../parts/Stamp';
import { fieldControl, monoLabel, primaryButton, secondaryButton } from '../parts/styles';
import { Tutors } from '../Tutors';
import { ResultsSummary } from './ResultsSummary';
import { PrintHeader, printReport, SaveReport } from './SaveReport';
import { SchoolCard } from './SchoolCard';
import { TestCalendar } from './TestCalendar';

const VERDICT_TONE = { retake: 'red', optional: 'amber', 'no-time': 'ink', dont: 'green', none: 'ink' } as const;
const VERDICT_STAMP = {
  retake: 'Action advised',
  optional: 'Retake optional',
  'no-time': 'No time to retake',
  dont: "Don't retake",
  none: 'No verdict',
} as const;

function Verdict({ verdict, input }: { verdict: VerdictData; input: StudentInput }) {
  const { total, rw, math } = input.latest;
  return (
    <div className="border-y-4 border-double border-ink py-6 text-center">
      <p className={`${monoLabel} text-ink-muted`}>Overall verdict</p>
      <p id="verdict-headline" className="mt-3 font-scoreDisplay text-3xl font-black leading-tight text-ink sm:text-4xl">
        {verdict.sentence}
      </p>
      <p className="mt-3 text-lg text-ink-soft">
        Based on your best sitting of <strong>{total}</strong> ({rw} Reading &amp; Writing / {math} Math)
        {input.pastAttempts.length > 0 ? ' and your other test dates' : ''}.
      </p>
      {verdict.excludedText && <p className="mt-2 text-base text-ink-soft">{verdict.excludedText}</p>}
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <Stamp tone={VERDICT_TONE[verdict.kind]}>{VERDICT_STAMP[verdict.kind]}</Stamp>
      </div>
      <p className="mx-auto mt-4 max-w-prose text-sm italic text-ink-muted">{LABEL_DISCLAIMER}</p>
      <p className="mx-auto mt-1 max-w-prose text-sm italic text-ink-muted">
        Grades, course rigor and essays usually count for more than test scores. A high SAT can&rsquo;t make up for a
        weak transcript, even at a school where your score looks like a safety.
      </p>
    </div>
  );
}

const ROUND_TEXT: Record<Round, string> = {
  ED: 'Early Decision',
  EA: 'Early Action',
  RD: 'Regular Decision',
};

/** ED / EA / RD switch: deadlines and "time to retake" follow the chosen round. */
function RoundSwitch({ round, onChange }: { round: Round; onChange: (r: Round) => void }) {
  return (
    <fieldset className="border border-dashed border-rule p-4 print:hidden">
      <legend className={`${monoLabel} px-1 text-seal-red`}>Application round</legend>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-describedby="round-hint">
        {ROUNDS.map((r) => (
          <label
            key={r}
            className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 border-2 px-3 py-2 font-scoreMono text-sm font-bold uppercase tracking-[0.1em] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-seal-red ${
              r === round ? 'border-ink bg-ink text-paper-light' : 'border-rule text-ink hover:border-ink'
            }`}
          >
            <input
              type="radio"
              name="report-round"
              value={r}
              checked={r === round}
              onChange={() => onChange(r)}
              className="sr-only"
            />
            {ROUND_TEXT[r]}
          </label>
        ))}
      </div>
      <p id="round-hint" className="mt-2 text-sm text-ink-muted">
        Deadlines and &ldquo;time to retake&rdquo; use this round. If a school doesn&rsquo;t offer it, its card uses
        Regular Decision and says so.
      </p>
    </fieldset>
  );
}

function SuperscoreSummary({ input, schools }: { input: StudentInput; schools: readonly AppSchool[] }) {
  if (input.pastAttempts.length === 0) return null;
  const sittings = allSittings(input);
  const best = bestSitting(sittings);
  const sup = superscore(sittings);
  const chosen = input.schoolIds.map((id) => schools.find((s) => s.id === id)).filter((s): s is AppSchool => !!s);
  const superscorers = chosen.filter((s) => s.superscore === 'yes').map((s) => s.name);
  const others = chosen.filter((s) => s.superscore !== 'yes' && s.superscore !== 'n/a').map((s) => s.name);
  return (
    <div className="border border-dashed border-rule p-4">
      <h3 className="font-scoreDisplay text-xl font-bold text-ink">Your superscore</h3>
      <dl className="mt-2 grid gap-2 sm:grid-cols-2">
        <div>
          <dt className={`${monoLabel} text-ink-muted`}>Superscore</dt>
          <dd className="m-0 text-lg text-ink">
            <strong>{sup.total}</strong> ({sup.rw} R&amp;W + {sup.math} Math)
          </dd>
        </div>
        <div>
          <dt className={`${monoLabel} text-ink-muted`}>Best single test date</dt>
          <dd className="m-0 text-lg text-ink">
            <strong>{best.total}</strong> ({best.rw} R&amp;W + {best.math} Math)
          </dd>
        </div>
      </dl>
      {superscorers.length > 0 && (
        <p className="mt-2 text-base text-ink-soft">Superscore used for: {superscorers.join(', ')}.</p>
      )}
      {others.length > 0 && (
        <p className="mt-1 text-base text-ink-soft">Best single test date used for: {others.join(', ')}.</p>
      )}
    </div>
  );
}

interface ReportProps {
  report: ReportData;
  input: StudentInput;
  schools: readonly AppSchool[];
  satDates: SatDatesFile;
  /** "YYYY-MM-DD", printed on the PDF. */
  today: string;
  onRoundChange: (round: Round) => void;
  onEdit: () => void;
  onReportError: (schoolId: string) => void;
}

/** Sections II–IV of the report, plus next steps. */
export function Report({ report, input, schools, satDates, today, onRoundChange, onEdit, onReportError }: ReportProps) {
  // Printed on the PDF only; never sent or stored.
  const [name, setName] = useState('');
  const byId = new Map(schools.map((s) => [s.id, s]));
  const ordered = sortResults(report.results);
  // One card at a time (the rest still print). Falls back to the most urgent school.
  const [picked, setPicked] = useState<string | null>(null);
  const shownId = ordered.some((r) => r.schoolId === picked) ? picked! : ordered[0]?.schoolId;
  const shownIndex = ordered.findIndex((r) => r.schoolId === shownId);
  const pickerId = useId();
  const picker = useRef<HTMLSelectElement>(null);
  const showSchool = (schoolId: string) => {
    setPicked(schoolId);
    requestAnimationFrame(() => {
      document.getElementById('findings')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      picker.current?.focus({ preventScroll: true });
    });
  };
  return (
    <div className="space-y-8 print:space-y-4">
      <PrintHeader name={name} input={input} today={today} />
      <div data-print-skip-one="">
        <Section id="report" numeral="II" title="Score particulars" kicker="Advisory report">
          <div className="space-y-6">
            <RoundSwitch round={input.round} onChange={onRoundChange} />
            <Verdict verdict={report.verdict} input={input} />
            <ResultsSummary ordered={ordered} schools={byId} dates={satDates.dates} onSelect={showSchool} />
            <SuperscoreSummary input={input} schools={schools} />
          </div>
        </Section>
      </div>

      <Section id="findings" numeral="III" title="School-by-school findings" kicker="Most urgent first">
        {ordered.length > 1 && (
          <div className="mb-5 print:hidden">
            <label htmlFor={pickerId} className={`${monoLabel} mb-1 block text-ink-muted`}>
              Show school ({shownIndex + 1} of {ordered.length})
            </label>
            <select
              id={pickerId}
              ref={picker}
              value={shownId}
              onChange={(e) => setPicked(e.target.value)}
              className={fieldControl}
            >
              {ordered.map((r) => (
                <option key={r.schoolId} value={r.schoolId}>
                  {byId.get(r.schoolId)?.name ?? r.schoolId}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="grid gap-5 print:gap-4">
          {ordered.map((r) => {
            const school = byId.get(r.schoolId);
            return school ? (
              <div key={r.schoolId} className={r.schoolId === shownId ? '' : 'hidden print:block'}>
                <SchoolCard
                  result={r}
                  school={school}
                  onReportError={onReportError}
                  onPrint={(id) => printReport(name, today, id)}
                />
              </div>
            ) : null;
          })}
        </div>
      </Section>

      <div data-print-skip-one="">
      <Section id="calendar" numeral="IV" title="Test calendar" kicker="SAT dates you can still use">
        <TestCalendar
          results={report.results}
          dates={satDates.dates}
          sourceUrl={satDates.sources.dates}
          checked={satDates.checked}
        />
        {satDates.sources.scoreRelease && (
          <div className="mt-1">
            <SourceLine label="College Board score release dates" url={satDates.sources.scoreRelease} />
          </div>
        )}
      </Section>
      </div>

      <SaveReport name={name} onNameChange={setName} today={today} input={input} />

      <div className="flex flex-col gap-3 sm:flex-row print:hidden">
        <ExternalLink
          href={site.groupUrl}
          className={`${primaryButton} flex-1 bg-seal-red hover:bg-ink`}
          onClick={() => {
            if (SAVING_ENABLED) countHelpClick().catch(() => {});
          }}
        >
          <MessageCircleQuestion size={18} aria-hidden="true" /> Ask a question in the group
        </ExternalLink>
        <button type="button" onClick={onEdit} className={`${secondaryButton} flex-1`}>
          <PencilLine size={18} aria-hidden="true" /> Edit inputs
        </button>
        {site.supportUrl && (
          <ExternalLink href={site.supportUrl} className={`${secondaryButton} flex-1`}>
            <HeartHandshake size={18} aria-hidden="true" /> Support this tool
            <span className="sr-only"> with a donation on {site.supportPlatform}</span>
          </ExternalLink>
        )}
      </div>
      <div className="print:hidden">
        <Tutors />
      </div>
    </div>
  );
}

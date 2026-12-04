import { useId, useState } from 'react';
import { Link2, Printer } from 'lucide-react';
import { encodeShare } from '../shareLink';
import { formatDate, type StudentInput } from '../../logic';
import { fieldControl, monoLabel, primaryButton, secondaryButton } from '../parts/styles';

export const MAX_NAME = 60;

/** Keeps a name printable: no control characters, single spaces, at most MAX_NAME characters. */
export function cleanName(raw: string): string {
  // eslint-disable-next-line no-control-regex
  return raw.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
}

/** Title used as the suggested PDF file name. */
export function pdfTitle(name: string, today: string): string {
  return name ? `SAT report - ${name} - ${today}` : `SAT report - ${today}`;
}

/**
 * Opens the browser's print dialog with the PDF title set. With a school id, only that school's
 * card is printed (index.css hides the rest while body[data-print-one] is set).
 */
let pendingRestore: (() => void) | null = null;

export function printReport(name: string, today: string, onlySchoolId?: string) {
  // Undo a previous print first: some mobile browsers never fire afterprint.
  pendingRestore?.();
  const before = document.title;
  document.title = pdfTitle(cleanName(name), today);
  const card = onlySchoolId
    ? document.querySelector<HTMLElement>(`[data-school-card="${CSS.escape(onlySchoolId)}"]`)
    : null;
  if (card) {
    document.body.dataset.printOne = '';
    card.dataset.printTarget = '';
  }
  const restore = () => {
    document.title = before;
    delete document.body.dataset.printOne;
    if (card) delete card.dataset.printTarget;
    window.removeEventListener('afterprint', restore);
    pendingRestore = null;
  };
  pendingRestore = restore;
  window.addEventListener('afterprint', restore);
  window.print();
}

/**
 * "Save this report": an optional name printed on the PDF, then the browser's own print dialog
 * (choose "Save as PDF"). The name stays in this component's state only: it is never sent or stored.
 */
/** "Copy share link": the inputs go in the link's #fragment, which browsers never send to a server. */
function ShareLink({ input }: { input: StudentInput }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  const fieldId = useId();
  const url = `${window.location.origin}${window.location.pathname}${encodeShare(input)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }

  return (
    <div className="border-t border-dashed border-rule pt-3">
      <button type="button" onClick={copy} className={secondaryButton}>
        <Link2 size={16} aria-hidden="true" /> Copy share link
      </button>
      <p className="mt-1 text-sm text-ink-muted">
        Opens this report with the same scores, schools and round. Anyone with the link sees them; your name is not
        included and nothing is stored on our side.
      </p>
      <p aria-live="polite" className="mt-1 text-sm font-semibold text-stamp-green">
        {status === 'copied' ? 'Link copied.' : ''}
      </p>
      {status === 'manual' && (
        <div className="mt-1">
          <label htmlFor={fieldId} className="text-sm text-ink">
            Copy this link:
          </label>
          <input
            id={fieldId}
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
            className={`${fieldControl} mt-1 font-scoreMono text-xs`}
          />
        </div>
      )}
    </div>
  );
}

export function SaveReport({
  name,
  onNameChange,
  today,
  input,
}: {
  name: string;
  onNameChange: (name: string) => void;
  today: string;
  /** For the share link. */
  input: StudentInput;
}) {
  const inputId = useId();
  const hintId = useId();

  const save = () => printReport(name, today);

  return (
    <div className="space-y-3 border-4 border-double border-ink bg-paper-light p-4 sm:p-6 print:hidden">
      <h2 className="font-scoreDisplay text-2xl font-bold text-ink">Save this report</h2>
      <p className="text-base text-ink-soft">
        Keep a copy of every school as a PDF, or share it with a parent, counselor or the group. To print one school,
        use &ldquo;Print this school&rdquo; on its card.
      </p>
      <div>
        <label htmlFor={inputId} className={`${monoLabel} block text-ink`}>
          Name to print on the report (optional)
        </label>
        <input
          id={inputId}
          type="text"
          autoComplete="off"
          maxLength={MAX_NAME}
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          aria-describedby={hintId}
          className={`${fieldControl} mt-1 max-w-md`}
        />
        <p id={hintId} className="mt-1 text-sm text-ink-muted">
          Only printed on your PDF. It is never sent or saved anywhere.
        </p>
      </div>
      <button type="button" onClick={save} className={`${primaryButton} bg-seal-red hover:bg-ink`}>
        <Printer size={18} aria-hidden="true" /> Print or save all schools
      </button>
      <p className="text-sm text-ink-muted">
        In the print window, choose &ldquo;Save as PDF&rdquo; as the printer or destination. On a phone, tap Print and
        then the save or share option.
      </p>
      <ShareLink input={input} />
    </div>
  );
}

/** Shown only on the printed page, above section II. */
export function PrintHeader({ name, input, today }: { name: string; input: StudentInput; today: string }) {
  const clean = cleanName(name);
  const { total, rw, math } = input.latest;
  return (
    <div className="hidden border-b-4 border-double border-ink pb-3 print:block">
      <p className={`${monoLabel} text-ink-muted`}>SAT Retake Advisor · app.satretake.workers.dev</p>
      <p className="mt-1 font-scoreDisplay text-3xl font-black text-ink">
        {clean ? `Score report for ${clean}` : 'Score report'}
      </p>
      <p className="mt-1 text-base text-ink-soft">
        Made on {formatDate(today)}. Best SAT {total} ({rw} Reading &amp; Writing / {math} Math), fall {' '}
        {input.entryYear === 2029 ? '2029 or later' : input.entryYear} entry, {input.applicantType} applicant,{' '}
        {input.round} round.
      </p>
    </div>
  );
}

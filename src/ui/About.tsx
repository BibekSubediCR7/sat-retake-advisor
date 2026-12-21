import { HeartHandshake, Mail } from 'lucide-react';
import { SAVING_ENABLED, site } from '../config/site';
import { ExternalLink } from './parts/ExternalLink';
import { Tutors } from './Tutors';
import { Section } from './parts/Section';
import { linkButton, monoLabel, secondaryButton } from './parts/styles';

export const DISCLAIMER =
  'Not affiliated with or endorsed by College Board or any university. SAT is a trademark of College Board.';

/**
 * The address is put together only when someone clicks, so it never sits in the page as text or as a
 * mailto: link that simple scrapers can read.
 */
function ContactEmail({ email }: { email: string | null }) {
  if (!email) return <>email coming soon</>;
  const [user, domain] = email.split('@');
  return (
    <button
      type="button"
      className={linkButton}
      onClick={() => {
        window.location.href = `mailto:${user}@${domain}`;
      }}
    >
      <Mail size={14} className="mr-1.5" aria-hidden="true" /> Email {site.creatorName}
    </button>
  );
}

/** "V. About" (FR-14). Links come from src/config/site.ts; unset ones say "link coming soon". */
export function About() {
  return (
    <Section id="about" numeral="V" title="About this tool" kicker="Colophon">
      <div className="space-y-5 text-base leading-relaxed text-ink-soft">
        <div>
          <p className="font-scoreSerif text-lg font-bold text-ink">{site.creatorName}</p>
          <p className="italic">Creator of SAT Retake Advisor</p>
        </div>
        <p>
          &ldquo;Should I retake the SAT?&rdquo; is one of the most asked questions in our group. This free tool answers
          it for each school on your list, using that school&rsquo;s own published numbers.
        </p>
        <div>
          <h3 className={`${monoLabel} text-ink`}>Reach, target and safety</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <strong className="text-ink">Reach:</strong> below the school&rsquo;s median, or the school admits under
              15%.
            </li>
            <li>
              <strong className="text-ink">Target:</strong> between the median and the 75th percentile.
            </li>
            <li>
              <strong className="text-ink">Safety:</strong> at or above the 75th percentile at a school that admits 30%
              or more.
            </li>
          </ul>
          <p className="mt-2">
            Labels are based on score ranges only, not a chance of admission. At test-optional schools the ranges
            count only students who sent scores.
          </p>
          <p className="mt-2">
            <strong className="text-ink">Send your score?</strong> At test-optional schools: &ldquo;Send it&rdquo; at
            or above the median, &ldquo;Your call&rdquo; from the 25th percentile to the median, &ldquo;Consider
            applying without it&rdquo; below the 25th.
          </p>
        </div>
        <div>
          <h3 className={`${monoLabel} text-ink`}>Where the data comes from</h3>
          <p className="mt-2">
            Each school&rsquo;s latest Common Data Set and admissions website, and College Board for SAT dates. Where a
            school publishes no numbers, we used College Board&rsquo;s BigFuture and say so on the card. Every number
            has its source link. Nothing is guessed: missing values say &ldquo;Not published&rdquo;. Found a mistake?
            Use &ldquo;Report an error&rdquo; on the school&rsquo;s card.
          </p>
        </div>
        <p className="text-sm text-ink-muted">
          {SAVING_ENABLED
            ? 'We keep an anonymous count of checks (scores and chosen schools, no names or emails) to improve the tool.'
            : 'Nothing you enter is stored. Your report is worked out in your browser.'}{' '}
          &ldquo;Remember on this device&rdquo; keeps your scores and schools only in your own browser, and only if
          you tick it. Share links carry the scores in the link itself, never on our side.
        </p>
        <Tutors />
        <div>
          <h3 className={`${monoLabel} text-ink`}>Links</h3>
          <ul className="mt-2 space-y-1">
            <li>
              <ExternalLink href={site.groupUrl}>{site.groupName} group</ExternalLink>
            </li>
            <li>
              <ExternalLink href={site.linkedinUrl}>LinkedIn</ExternalLink>
            </li>
            <li>
              <ExternalLink href={site.githubUrl}>GitHub</ExternalLink>
            </li>
            <li>
              <ContactEmail email={site.contactEmail} />
            </li>
          </ul>
        </div>
        {site.supportUrl && (
          <div className="space-y-3">
            <h3 className={`${monoLabel} text-ink`}>Support this tool</h3>
            <p>Free, no ads. If it helped you, a small donation keeps the data checked every year.</p>
            <ExternalLink href={site.supportUrl} className={secondaryButton}>
              <HeartHandshake size={18} aria-hidden="true" /> Support this tool by donating
              <span className="sr-only"> on {site.supportPlatform}</span>
            </ExternalLink>
          </div>
        )}
        <p className="border-t border-dashed border-rule pt-4 text-sm text-ink-muted">{DISCLAIMER}</p>
      </div>
    </Section>
  );
}

// "Suggest a school": a student or counselor names a school to add. Shared by the dialog and the rules generator.
// Only the school's name, state and website are kept: no personal details.

export const MAX_SUGGESTION_NAME = 100;
export const MAX_SUGGESTION_URL = 300;

export interface SuggestionDraft {
  name: string;
  /** Two-letter state code, or '' if not given. */
  state: string;
  /** The school's website, or '' if not given. */
  website: string;
}

export const emptySuggestion = (): SuggestionDraft => ({ name: '', state: '', website: '' });

/** Validates the suggestion form. Returns field → message. */
export function validateSuggestion(d: SuggestionDraft, knownStates: readonly string[]): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = d.name.trim();
  if (name.length < 2) errors['name'] = 'Enter the school’s name.';
  else if (name.length > MAX_SUGGESTION_NAME) errors['name'] = `Keep it under ${MAX_SUGGESTION_NAME} characters.`;
  else if (/https?:|@/i.test(name)) errors['name'] = 'Enter just the school’s name (put the link in Website).';
  if (d.state && !knownStates.includes(d.state)) errors['state'] = 'Choose a state from the list.';
  const url = d.website.trim();
  if (url) {
    if (url.length > MAX_SUGGESTION_URL) errors['website'] = `Keep the link under ${MAX_SUGGESTION_URL} characters.`;
    else {
      try {
        if (new URL(url).protocol !== 'https:') errors['website'] = 'Use an https:// link.';
      } catch {
        errors['website'] = 'Enter a full link starting with https://';
      }
    }
  }
  return errors;
}

/** What is stored (create-only, without the timestamp). */
export function toSuggestionRecord(d: SuggestionDraft) {
  return { name: d.name.trim().replace(/\s+/g, ' '), state: d.state, website: d.website.trim() };
}

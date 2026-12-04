import {
  APPLICANT_TYPES,
  ENTRY_YEARS,
  MAX_PAST_ATTEMPTS,
  MAX_SCHOOLS,
  MAX_SITTINGS,
  ROUNDS,
  type FieldError,
  type StudentInput,
} from './types';

function scoreError(value: unknown, min: number, max: number, label: string): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return `Enter your ${label} score.`;
  if (!Number.isInteger(value) || value % 10 !== 0) return `${label} scores go up in steps of 10.`;
  if (value < min || value > max) return `${label} must be between ${min} and ${max}.`;
  return null;
}

/**
 * Validates the form input (FR-1, FR-2). Returns an empty list when valid.
 * `today` is "YYYY-MM-DD"; other test dates can't be in a later month.
 */
export function validateInput(
  input: StudentInput,
  knownSchoolIds: ReadonlySet<string>,
  today: string,
): FieldError[] {
  const errors: FieldError[] = [];
  const add = (field: string, message: string | null) => {
    if (message) errors.push({ field, message });
  };

  // The form works the total out from the two sections; it is checked only when both are valid.
  const { total, rw, math } = input.latest;
  const rwError = scoreError(rw, 200, 800, 'Reading and Writing');
  const mathError = scoreError(math, 200, 800, 'Math');
  add('latest.rw', rwError);
  add('latest.math', mathError);
  if (!rwError && !mathError && total !== rw + math) {
    add('latest.total', `Total must equal Reading and Writing + Math (${rw + math}).`);
  }

  const n = input.sittings;
  if (!Number.isInteger(n) || n < 1 || n > MAX_SITTINGS) {
    add('sittings', 'Choose how many times you have taken the SAT.');
  } else if (input.pastAttempts.length + 1 > n) {
    add(
      'sittings',
      `You entered ${input.pastAttempts.length + 1} test dates, more than the ${n} time${n === 1 ? '' : 's'} you chose here.`,
    );
  }

  if (input.pastAttempts.length > MAX_PAST_ATTEMPTS) {
    add('pastAttempts', `You can add up to ${MAX_PAST_ATTEMPTS} other test dates.`);
  }
  const thisMonth = today.slice(0, 7);
  input.pastAttempts.forEach((a, i) => {
    add(`pastAttempts.${i}.rw`, scoreError(a.rw, 200, 800, 'Reading and Writing'));
    add(`pastAttempts.${i}.math`, scoreError(a.math, 200, 800, 'Math'));
    // The test month is optional, but a half-filled one (month without year) is an error.
    if (a.testMonth) {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(a.testMonth)) {
        add(`pastAttempts.${i}.testMonth`, 'Choose both the month and the year, or leave both empty.');
      } else if (a.testMonth > thisMonth) {
        add(`pastAttempts.${i}.testMonth`, 'This test date is in the future.');
      }
    }
  });

  if (!ENTRY_YEARS.includes(input.entryYear)) add('entryYear', 'Choose when you will start college.');
  if (!APPLICANT_TYPES.includes(input.applicantType)) add('applicantType', 'Choose domestic or international.');
  if (input.applicantType === 'international') {
    if (!input.country || !/^[A-Z]{2}$/.test(input.country)) add('country', 'Choose your country.');
  } else if (input.country !== null) {
    add('country', 'Country is asked only of international applicants.');
  }
  if (!ROUNDS.includes(input.round)) add('round', 'Choose an application round.');

  const ids = input.schoolIds;
  if (ids.length === 0) add('schoolIds', 'Choose at least one school.');
  else if (ids.length > MAX_SCHOOLS) add('schoolIds', `Choose up to ${MAX_SCHOOLS} schools.`);
  else if (new Set(ids).size !== ids.length) add('schoolIds', 'Each school can be chosen only once.');
  else if (ids.some((id) => !knownSchoolIds.has(id))) add('schoolIds', 'One of the chosen schools is not in our list.');

  return errors;
}

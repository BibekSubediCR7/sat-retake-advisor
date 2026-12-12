import { toSuggestionRecord, type SuggestionDraft } from '../logic/schoolSuggestion';
import { firestoreLite, getDb } from './firebase';

/** Stores one school suggestion (create-only). Throws on failure so the dialog can say so. */
export async function sendSchoolSuggestion(draft: SuggestionDraft): Promise<void> {
  const [db, { addDoc, collection, serverTimestamp }] = await Promise.all([getDb(), firestoreLite()]);
  await addDoc(collection(db, 'schoolSuggestions'), { ...toSuggestionRecord(draft), createdAt: serverTimestamp() });
}

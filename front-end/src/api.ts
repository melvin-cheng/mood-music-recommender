import { supabase } from './supabase';
import type { Entry } from './types';

// Every page gets its data through this file. Accounts come from Supabase, and
// entries come from the backend's /entries routes in backend/main.py.

// ---- Accounts ----

export async function signUp(
  email: string,
  password: string,
): Promise<'ok' | 'email-taken' | 'weak-password' | 'confirm-email'> {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error?.code === 'user_already_exists' || error?.code === 'email_exists') return 'email-taken';
  if (error?.code === 'weak_password') return 'weak-password';
  if (error) throw error;
  // There is no session yet if "Confirm email" is switched on in Supabase.
  return data.session ? 'ok' : 'confirm-email';
}

export async function signIn(email: string, password: string): Promise<'ok' | 'wrong-details' | 'confirm-email'> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error?.code === 'invalid_credentials') return 'wrong-details';
  if (error?.code === 'email_not_confirmed') return 'confirm-email';
  if (error) throw error;
  return 'ok';
}

// Signs out of this browser only.
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) throw error;
}

// ---- Entries ----

// Calls the backend with the token that proves who is signed in.
async function callBackend(path: string, options: RequestInit = {}): Promise<Response> {
  const { data } = await supabase.auth.getSession();
  const headers = new Headers(options.headers);
  if (data.session) headers.set('Authorization', `Bearer ${data.session.access_token}`);
  const response = await fetch(`/api${path}`, { ...options, headers });
  // The token is no longer accepted. Signing out sends the person to the Sign in page.
  if (response.status === 401) await supabase.auth.signOut({ scope: 'local' });
  return response;
}

function check(response: Response): Response {
  if (!response.ok) throw new Error(`The backend answered ${response.status}.`);
  return response;
}

export async function getEntries(): Promise<Entry[]> {
  return check(await callBackend('/entries')).json();
}

export async function getEntry(id: number): Promise<Entry | null> {
  if (!Number.isInteger(id)) return null;
  const response = await callBackend(`/entries/${id}`);
  if (response.status === 404) return null;
  return check(response).json();
}

// The backend can't stop halfway, so a cancelled entry is deleted once it has been saved.
export async function createEntry(photo: File | null, caption: string, signal: AbortSignal): Promise<Entry> {
  // These names must match the inputs of create_entry() in backend/main.py.
  const form = new FormData();
  if (photo) form.append('image_file', photo);
  if (caption) form.append('caption', caption);

  const response = await callBackend('/entries', { method: 'POST', body: form }).catch(() => null);
  if (response?.status === 400) throw new Error('This photo couldn’t be opened. Try a different one.');
  if (!response?.ok) {
    throw new Error('This entry couldn’t be saved. Check that the backend is running, then try again.');
  }
  const entry: Entry = await response.json();
  if (signal.aborted) await deleteEntry(entry.id);
  signal.throwIfAborted();
  return entry;
}

// Pass null to clear the choice.
export async function chooseSong(id: number, trackId: string | null): Promise<void> {
  check(
    await callBackend(`/entries/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chosen_track_id: trackId }),
    }),
  );
}

export async function deleteEntry(id: number): Promise<void> {
  check(await callBackend(`/entries/${id}`, { method: 'DELETE' }));
}

// ---- Photos ----

// Photos are private, so they are downloaded with the token instead of linked to
// directly. Each one is kept until sign-out, so going back to Home is instant.
const photoUrls = new Map<number, Promise<string>>();

export function getPhotoUrl(entryId: number): Promise<string> {
  let url = photoUrls.get(entryId);
  if (!url) {
    url = callBackend(`/entries/${entryId}/photo`)
      .then((response) => check(response).blob())
      .then((blob) => URL.createObjectURL(blob));
    url.catch(() => photoUrls.delete(entryId)); // so a failed photo can be tried again
    photoUrls.set(entryId, url);
  }
  return url;
}

supabase.auth.onAuthStateChange((event) => {
  if (event !== 'SIGNED_OUT') return;
  for (const url of photoUrls.values()) url.then(URL.revokeObjectURL, () => {});
  photoUrls.clear();
});

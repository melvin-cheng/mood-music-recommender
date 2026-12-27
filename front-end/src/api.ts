import { sampleEntries } from './sampleEntries';
import type { Entry, Song } from './types';

// Every page gets its data through this file.
//
// Real now:  the songs for a new entry come from the backend's /recommend.
// Stand-ins: entries are kept in memory, so changes disappear on refresh, and
//            sign-in only checks a made-up password. Replace these functions
//            once the backend has /entries and accounts.

let entries: Entry[] = [...sampleEntries];

export async function getEntries(): Promise<Entry[]> {
  return [...entries].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function getEntry(id: number): Promise<Entry | null> {
  return entries.find((entry) => entry.id === id) ?? null;
}

// Aborting the signal cancels the request, and nothing is saved.
export async function createEntry(photo: File | null, caption: string, signal: AbortSignal): Promise<Entry> {
  const size = photo ? await readPhotoSize(photo) : null;
  const { songs, mood } = await recommendSongs(photo, caption, signal);
  signal.throwIfAborted();
  const entry: Entry = {
    id: Math.max(0, ...entries.map((existing) => existing.id)) + 1,
    caption: caption || null,
    image_path: photo ? URL.createObjectURL(photo) : null,
    image_width: size?.width ?? null,
    image_height: size?.height ?? null,
    mood,
    songs,
    chosen_track_id: null,
    created_at: new Date().toISOString(),
  };
  entries = [...entries, entry];
  return entry;
}

// Pass null to clear the choice.
export async function chooseSong(id: number, trackId: string | null): Promise<void> {
  entries = entries.map((entry) => (entry.id === id ? { ...entry, chosen_track_id: trackId } : entry));
}

export async function deleteEntry(id: number): Promise<void> {
  entries = entries.filter((entry) => entry.id !== id);
}

// NOT real security: stand-ins so the pages can be tried out. New accounts are
// forgotten on refresh. Any other email works with the password "vibes".
const accounts = new Map<string, string>(); // email -> password
const pretendToWait = () => new Promise((resolve) => setTimeout(resolve, 600));

export async function signUp(email: string, password: string): Promise<'ok' | 'email-taken'> {
  await pretendToWait();
  if (accounts.has(email.toLowerCase())) return 'email-taken';
  accounts.set(email.toLowerCase(), password);
  return 'ok';
}

export async function signIn(email: string, password: string): Promise<'ok' | 'wrong-password'> {
  await pretendToWait();
  const expected = accounts.get(email.toLowerCase()) ?? 'vibes';
  return password === expected ? 'ok' : 'wrong-password';
}

interface RecommendResponse {
  recommendations: Song[];
  moods?: { name: string; score: number }[]; // not sent by the backend yet
}

async function recommendSongs(
  photo: File | null,
  caption: string,
  signal: AbortSignal,
): Promise<{ songs: Song[]; mood: string | null }> {
  // These names must match the inputs of recommend() in backend/main.py.
  const form = new FormData();
  if (photo) form.append('image_file', photo);
  if (caption) form.append('caption', caption);
  form.append('k', '10');

  const failure = 'We couldn’t find songs. Check that the backend is running, then try again.';
  const response = await fetch('/api/recommend', { method: 'POST', body: form, signal }).catch(() => {
    throw new Error(failure);
  });
  if (!response.ok) throw new Error(failure);

  const { recommendations, moods = [] }: RecommendResponse = await response.json();
  const topMood = [...moods].sort((a, b) => b.score - a.score)[0];
  return { songs: recommendations, mood: topMood?.name ?? null };
}

async function readPhotoSize(photo: File): Promise<{ width: number; height: number }> {
  try {
    const bitmap = await createImageBitmap(photo);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    throw new Error('This photo couldn’t be opened. Try a different one.');
  }
}

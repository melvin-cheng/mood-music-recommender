import type { Entry, Song } from '../types';

// "dreamy_nostalgic" -> "Dreamy Nostalgic"
export function formatMood(mood: string): string {
  return mood
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// "2025-06-21T23:40:00" -> "Jun 21, 2025"
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// "June 2025", or "May 2025 – June 2025" when entries cover several months.
// Expects entries sorted newest first.
export function formatMonthRange(entries: Entry[]): string {
  const month = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const newest = month(entries[0].created_at);
  const oldest = month(entries[entries.length - 1].created_at);
  return newest === oldest ? newest : `${oldest} – ${newest}`;
}

// "indie-pop" -> "Indie-pop"
export function formatGenre(genre: string): string {
  return genre.charAt(0).toUpperCase() + genre.slice(1);
}

// Links straight to the song when we have a real Spotify ID, or to a search if not.
export function spotifyUrl(song: Song): string {
  if (/^[A-Za-z0-9]{22}$/.test(song.track_id)) return `https://open.spotify.com/track/${song.track_id}`;
  return `https://open.spotify.com/search/${encodeURIComponent(`${song.name} ${song.artist_name}`)}`;
}

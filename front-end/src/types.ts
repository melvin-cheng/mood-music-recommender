// The shape of the data the backend will send. Field names must match its JSON.

export interface Song {
  track_id: string;
  name: string;
  artist_name: string;
  genre: string;
}

export interface Entry {
  id: number;
  caption: string | null;
  image_path: string | null;
  // The photo's size in pixels. The grid needs it to lay out rows before photos load.
  image_width: number | null;
  image_height: number | null;
  // null until the backend returns moods.
  mood: string | null;
  songs: Song[];
  chosen_track_id: string | null;
  created_at: string;
}

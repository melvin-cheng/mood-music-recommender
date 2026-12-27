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
  image_width: number | null;
  image_height: number | null;
  mood: string | null;
  songs: Song[];
  chosen_track_id: string | null;
  created_at: string;
}

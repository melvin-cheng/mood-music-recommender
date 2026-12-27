import { formatGenre, spotifyUrl } from '../lib/format';
import type { Song } from '../types';
import './TrackList.css';

interface Props {
  songs: Song[];
  chosenTrackId: string | null;
  onChoose: (trackId: string | null) => void;
}

export function TrackList({ songs, chosenTrackId, onChoose }: Props) {
  return (
    <ol className="track-list">
      {songs.map((song, index) => {
        const chosen = song.track_id === chosenTrackId;
        return (
          <li key={song.track_id} className={chosen ? 'track track-chosen' : 'track'}>
            <span className="track-number" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <div className="track-content">
              <div className="track-information">
                <p className="track-name">{song.name}</p>
                <p className="track-artist">
                  {song.artist_name} · {formatGenre(song.genre)}
                </p>
              </div>
              <div className="track-actions">
                <a href={spotifyUrl(song)} target="_blank" rel="noreferrer" aria-label={`Open in Spotify: ${song.name}`}>
                  Open in Spotify
                </a>
                {/* Clicking the chosen song again clears the choice. */}
                <button
                  type="button"
                  className="track-choose"
                  aria-pressed={chosen}
                  aria-label={`${chosen ? 'Chosen' : 'Choose'}: ${song.name}`}
                  onClick={() => onChoose(chosen ? null : song.track_id)}
                >
                  {chosen ? 'Chosen' : 'Choose'}
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

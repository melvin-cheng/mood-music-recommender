import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { chooseSong, deleteEntry, getEntry } from '../api';
import { DeleteDialog } from '../components/DeleteDialog';
import { EntryPhoto } from '../components/EntryPhoto';
import { Masthead } from '../components/Masthead';
import { MoodAndDate } from '../components/MoodAndDate';
import { TrackList } from '../components/TrackList';
import type { Entry } from '../types';
import { NotFoundPage } from './NotFoundPage';
import './EntryPage.css';

export function EntryPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  // undefined means "still loading"; null means there is no such entry.
  const [entry, setEntry] = useState<Entry | null | undefined>(undefined);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getEntry(id).then(setEntry, () => setError('This entry couldn’t be loaded. Refresh the page to try again.'));
  }, [id]);

  async function handleChoose(trackId: string | null) {
    try {
      await chooseSong(id, trackId);
      setEntry((current) => current && { ...current, chosen_track_id: trackId });
      setError('');
    } catch {
      setError('Your choice couldn’t be saved. Try again.');
    }
  }

  async function handleDelete() {
    try {
      await deleteEntry(id);
      navigate('/');
    } catch {
      setConfirmingDelete(false);
      setError('This entry couldn’t be deleted. Try again.');
    }
  }

  if (entry === null) return <NotFoundPage />;

  return (
    <>
      <Masthead />
      <main className="entry page-width">
        <div className="entry-navigation">
          <Link to="/" className="button button-text">
            Back
          </Link>
          {entry && (
            <button type="button" className="button button-text" onClick={() => setConfirmingDelete(true)}>
              Delete
            </button>
          )}
        </div>
        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}
        {entry && (
          <div className={entry.image_path ? 'entry-spread' : 'entry-spread entry-spread-no-photo'}>
            {entry.image_path && (
              <EntryPhoto
                className="entry-photo"
                entryId={entry.id}
                alt={entry.caption ? '' : 'Untitled photo'}
                width={entry.image_width ?? undefined}
                height={entry.image_height ?? undefined}
              />
            )}
            <div className="entry-notes">
              <div className="entry-details">
                <h1>{entry.caption || 'Untitled'}</h1>
                <MoodAndDate entry={entry} />
              </div>
              <section className="entry-songs">
                <h2>Suggested songs</h2>
                <TrackList songs={entry.songs} chosenTrackId={entry.chosen_track_id} onChoose={handleChoose} />
              </section>
            </div>
          </div>
        )}
      </main>
      {confirmingDelete && <DeleteDialog onCancel={() => setConfirmingDelete(false)} onDelete={handleDelete} />}
    </>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getEntries } from '../api';
import { Masthead } from '../components/Masthead';
import { PhotoGrid } from '../components/PhotoGrid';
import { formatMonthRange } from '../lib/format';
import type { Entry } from '../types';
import './HomePage.css';

export function HomePage() {
  // null means "still loading", which is different from an empty list.
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getEntries().then(setEntries, () => setFailed(true));
  }, []);

  return (
    <>
      <Masthead showActions />
      {failed && (
        <main className="home-message page-width">
          <p role="alert">Your entries couldn’t be loaded. Refresh the page to try again.</p>
        </main>
      )}
      {entries?.length === 0 && (
        <main className="home-message page-width">
          <p>You haven’t added any entries yet.</p>
          <Link to="/new" className="button button-primary">
            New entry
          </Link>
        </main>
      )}
      {entries && entries.length > 0 && (
        <main className="home page-width">
          <div className="home-heading">
            <h1>Entries</h1>
            <p>{formatMonthRange(entries)}</p>
          </div>
          <PhotoGrid entries={entries} />
        </main>
      )}
    </>
  );
}

import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { buildPhotoRows, isMobileGrid } from '../lib/photoRows';
import type { Entry } from '../types';
import { EntryPhoto } from './EntryPhoto';
import { MoodAndDate } from './MoodAndDate';
import './PhotoGrid.css';

export function PhotoGrid({ entries }: { entries: Entry[] }) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [gridWidth, setGridWidth] = useState(0);

  // Measure the grid now and whenever the window changes size.
  useLayoutEffect(() => {
    const grid = gridRef.current!;
    const measure = () => setGridWidth(grid.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);

  const rows = gridWidth > 0 ? buildPhotoRows(entries, gridWidth) : [];

  return (
    <div ref={gridRef} className={isMobileGrid(gridWidth) ? 'photo-grid photo-grid-mobile' : 'photo-grid'}>
      {rows.map((row) => (
        <div key={row.items[0].entry.id} className="photo-row">
          {row.items.map(({ entry, width }) => (
            <Link key={entry.id} to={`/entries/${entry.id}`} className="photo-item" style={{ width }}>
              {entry.image_path ? (
                <EntryPhoto entryId={entry.id} alt={entry.caption || 'Untitled photo'} style={{ height: row.height }} />
              ) : (
                <span className="photo-caption" style={{ height: row.height }}>
                  <span>{entry.caption}</span>
                </span>
              )}
              <MoodAndDate entry={entry} />
            </Link>
          ))}
        </div>
      ))}
    </div>
  );
}

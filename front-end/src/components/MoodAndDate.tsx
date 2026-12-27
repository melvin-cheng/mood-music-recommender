import { formatDate, formatMood } from '../lib/format';
import type { Entry } from '../types';
import './MoodAndDate.css';

export function MoodAndDate({ entry }: { entry: Entry }) {
  return (
    <span className="mood-date">
      {entry.mood && (
        <>
          <span className="mood-date-mood">{formatMood(entry.mood)}</span>
          <span className="mood-date-separator" aria-hidden="true">
            ·
          </span>
        </>
      )}
      <time dateTime={entry.created_at}>{formatDate(entry.created_at)}</time>
    </span>
  );
}

import { Link } from 'react-router';
import './Masthead.css';

// Only Home shows the actions; the other pages just show the name.
export function Masthead({ showActions = false }: { showActions?: boolean }) {
  return (
    <header className="masthead page-width">
      <Link to="/" className="masthead-name">
        Vibes
      </Link>
      {showActions && (
        <nav className="masthead-actions">
          <Link to="/signed-out" className="button button-text">
            Sign out
          </Link>
          <Link to="/new" className="button button-primary">
            New entry
          </Link>
        </nav>
      )}
    </header>
  );
}

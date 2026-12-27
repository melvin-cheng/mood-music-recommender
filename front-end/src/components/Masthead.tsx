import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { signOut } from '../api';
import './Masthead.css';

// Only Home shows the actions; the other pages just show the name.
export function Masthead({ showActions = false }: { showActions?: boolean }) {
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);

  async function handleSignOut() {
    try {
      await signOut();
      navigate('/signed-out', { replace: true });
    } catch {
      setFailed(true);
    }
  }

  return (
    <header className="masthead page-width">
      <Link to="/" className="masthead-name">
        Vibes
      </Link>
      {showActions && (
        <nav className="masthead-actions">
          <button type="button" className="button button-text" onClick={handleSignOut}>
            {failed ? 'Try signing out again' : 'Sign out'}
          </button>
          <Link to="/new" className="button button-primary">
            New entry
          </Link>
        </nav>
      )}
    </header>
  );
}

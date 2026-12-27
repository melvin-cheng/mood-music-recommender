import { Link } from 'react-router';
import './SignInPage.css';

export function SignedOutPage() {
  return (
    <main className="account page-width">
      <h1>Vibes</h1>
      <div>
        <h2>You’re signed out</h2>
        <p className="account-hint">Sign in again to return to your journal.</p>
      </div>
      <Link to="/sign-in" className="button button-primary account-button">
        Sign in
      </Link>
    </main>
  );
}

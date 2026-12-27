import { Link } from 'react-router';
import { Masthead } from '../components/Masthead';
import './HomePage.css';

export function NotFoundPage() {
  return (
    <>
      <Masthead />
      <main className="home-message page-width">
        <p>There’s nothing at this address. The entry may have been deleted.</p>
        <Link to="/" className="button button-primary">
          Back to entries
        </Link>
      </main>
    </>
  );
}

import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { signIn } from '../api';
import { TextField } from '../components/TextField';
import './SignInPage.css';

export function SignInPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (signingIn) return;
    setSigningIn(true);
    setPasswordError('');
    try {
      const result = await signIn(email, password);
      if (result === 'ok') return navigate('/', { replace: true });
      setPasswordError(
        result === 'confirm-email'
          ? 'Confirm your email first. Check your inbox for the link.'
          : 'Incorrect email or password. Try again.',
      );
    } catch {
      setPasswordError('You couldn’t be signed in. Try again.');
    }
    setSigningIn(false);
  }

  return (
    <main className="account page-width">
      <h1>Vibes</h1>
      <form className="account-form" onSubmit={handleSubmit}>
        <TextField
          id="email"
          label="Email"
          type="email"
          value={email}
          placeholder="you@example.com"
          autoComplete="email"
          required
          disabled={signingIn}
          onChange={(event) => setEmail(event.target.value)}
        />
        <TextField
          id="password"
          label="Password"
          type="password"
          value={password}
          placeholder="Enter your password"
          autoComplete="current-password"
          required
          disabled={signingIn}
          error={passwordError}
          onChange={(event) => setPassword(event.target.value)}
        />
        <button type="submit" className="button button-primary account-button" disabled={signingIn}>
          {signingIn ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="account-hint">
        New here?{' '}
        <Link to="/sign-up" className="account-link">
          Create an account
        </Link>
      </p>
    </main>
  );
}

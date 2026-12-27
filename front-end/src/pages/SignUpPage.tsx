import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { signUp } from '../api';
import { TextField } from '../components/TextField';
import './SignInPage.css';

const MIN_PASSWORD_LENGTH = 8;

export function SignUpPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [creating, setCreating] = useState(false);
  const [confirmingEmail, setConfirmingEmail] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; confirmation?: string }>({});

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (creating) return;
    if (password.length < MIN_PASSWORD_LENGTH) {
      return setErrors({ password: `Use at least ${MIN_PASSWORD_LENGTH} characters.` });
    }
    if (password !== confirmation) return setErrors({ confirmation: 'The passwords don’t match.' });

    setCreating(true);
    setErrors({});
    try {
      const result = await signUp(email, password);
      if (result === 'ok') return navigate('/', { replace: true });
      if (result === 'confirm-email') setConfirmingEmail(true);
      if (result === 'email-taken') setErrors({ email: 'This email already has an account. Sign in instead.' });
      if (result === 'weak-password') setErrors({ password: 'Choose a stronger password.' });
    } catch {
      setErrors({ confirmation: 'Your account couldn’t be created. Try again.' });
    }
    setCreating(false);
  }

  if (confirmingEmail) {
    return (
      <main className="account page-width">
        <h1>Vibes</h1>
        <div>
          <h2>Check your email</h2>
          <p className="account-hint">Open the link we sent to {email}, then sign in.</p>
        </div>
        <Link to="/sign-in" className="button button-primary account-button">
          Sign in
        </Link>
      </main>
    );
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
          disabled={creating}
          error={errors.email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <TextField
          id="password"
          label="Password"
          type="password"
          value={password}
          placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
          autoComplete="new-password"
          required
          disabled={creating}
          error={errors.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <TextField
          id="confirmation"
          label="Confirm password"
          type="password"
          value={confirmation}
          placeholder="Enter it again"
          autoComplete="new-password"
          required
          disabled={creating}
          error={errors.confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
        />
        <button type="submit" className="button button-primary account-button" disabled={creating}>
          {creating ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="account-hint">
        Already have an account?{' '}
        <Link to="/sign-in" className="account-link">
          Sign in
        </Link>
      </p>
    </main>
  );
}

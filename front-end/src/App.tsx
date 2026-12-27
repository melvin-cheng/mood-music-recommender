import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation, useNavigationType } from 'react-router';
import { EntryPage } from './pages/EntryPage';
import { HomePage } from './pages/HomePage';
import { NewEntryPage } from './pages/NewEntryPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { SignedOutPage } from './pages/SignedOutPage';
import { SignInPage } from './pages/SignInPage';
import { SignUpPage } from './pages/SignUpPage';
import { supabase } from './supabase';

// Which page shows for which address.
export function App() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  // undefined means "still checking"; null means signed out.
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  // Runs once with the saved session, then again on every sign-in and sign-out.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, latest) => setSession(latest));
    return () => data.subscription.unsubscribe();
  }, []);

  // Start new pages at the top. The browser's back button keeps your old position.
  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  if (session === undefined) return null;

  return (
    <Routes>
      {/* These pages need an account. */}
      <Route element={session ? <Outlet /> : <Navigate to="/sign-in" replace />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/new" element={<NewEntryPage />} />
        <Route path="/entries/:id" element={<EntryPage />} />
      </Route>
      {/* These are only for people who are signed out. */}
      <Route element={session ? <Navigate to="/" replace /> : <Outlet />}>
        <Route path="/sign-in" element={<SignInPage />} />
        <Route path="/sign-up" element={<SignUpPage />} />
      </Route>
      <Route path="/signed-out" element={<SignedOutPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

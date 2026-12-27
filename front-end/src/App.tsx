import { useEffect } from 'react';
import { Route, Routes, useLocation, useNavigationType } from 'react-router';
import { EntryPage } from './pages/EntryPage';
import { HomePage } from './pages/HomePage';
import { NewEntryPage } from './pages/NewEntryPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { SignedOutPage } from './pages/SignedOutPage';
import { SignInPage } from './pages/SignInPage';
import { SignUpPage } from './pages/SignUpPage';

// Which page shows for which address.
export function App() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  // Start new pages at the top. The browser's back button keeps your old position.
  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/new" element={<NewEntryPage />} />
      <Route path="/entries/:id" element={<EntryPage />} />
      <Route path="/sign-in" element={<SignInPage />} />
      <Route path="/sign-up" element={<SignUpPage />} />
      <Route path="/signed-out" element={<SignedOutPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

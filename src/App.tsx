import { useEffect } from 'react';
import { BrowserRouter, useNavigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import toast from 'react-hot-toast';
import { useAppDispatch } from './app/hooks';
import { loggedOut, userRefreshed } from './features/auth/authSlice';
import { AppRoutes } from './routes/AppRoutes';

/** Listens for the apiClient's 'auth:session-expired' event (refresh token itself failed) and logs out. */
function SessionWatcher() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const onExpired = (e: Event) => {
      dispatch(loggedOut());
      const reason = (e as CustomEvent<{ message?: string } | undefined>).detail?.message;
      toast.error(reason ?? 'Your session has expired. Please sign in again.', { id: 'session-ended', duration: reason ? 8000 : 4000 }); // one toast even when several requests fail at once
      navigate('/login', { replace: true });
    };
    const onRefreshed = () => dispatch(userRefreshed());
    window.addEventListener('auth:session-expired', onExpired);
    window.addEventListener('auth:token-refreshed', onRefreshed);
    return () => {
      window.removeEventListener('auth:session-expired', onExpired);
      window.removeEventListener('auth:token-refreshed', onRefreshed);
    };
  }, [dispatch, navigate]);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <SessionWatcher />
      <Toaster
        position="top-right"
        toastOptions={{
          style: { fontFamily: 'var(--font-sans)', borderRadius: '0.5rem', color: '#17212B', boxShadow: '0 10px 30px -12px rgb(23 33 43 / 0.35)' },
          success: { iconTheme: { primary: '#2C7A4B', secondary: '#FFFFFF' } },
          error: { iconTheme: { primary: '#C0352D', secondary: '#FFFFFF' } },
        }}
      />
      <AppRoutes />
    </BrowserRouter>
  );
}

import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { afterAuth, authLink, canAccess, paths } from '../../routes';
import { PlaceholderPage } from './PlaceholderPage';

export function GuestRoute({ registration = false }: { registration?: boolean }) {
  const { checkingSession, session } = useAuth();
  const [search] = useSearchParams();
  if (checkingSession) return <p className="session-status" role="status">Проверяем сессию…</p>;
  if (session) {
    return <Navigate to={afterAuth(session.role, search.get('next'), registration)} replace />;
  }
  return <Outlet />;
}

export function RequireAccess() {
  const { checkingSession, session } = useAuth();
  const { pathname, search, hash } = useLocation();
  if (checkingSession) return <p className="session-status" role="status">Проверяем сессию…</p>;
  if (!session) {
    return <Navigate to={authLink(paths.login, pathname + search + hash)} replace />;
  }
  if (!canAccess(pathname, session.role)) {
    return (
      <PlaceholderPage title="Доступ ограничен" description="Этот раздел недоступен для вашей роли." />
    );
  }
  return <Outlet />;
}

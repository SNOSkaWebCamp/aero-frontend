import { useState } from 'react';
import { Link, matchPath, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router-dom';
import brand from '../../assets/aero-brand.svg';
import { useAuth } from '../../hooks/useAuth';
import { authLink, paths } from '../../routes';

export function AppLayout() {
  const { session, checkingSession, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState(false);
  const authPage = Boolean(matchPath(paths.login, location.pathname) || matchPath(paths.register, location.pathname));
  const next = authPage ? new URLSearchParams(location.search).get('next') : null;

  async function handleLogout() {
    setLogoutError(false);
    try {
      await logout();
      navigate(paths.catalog, { replace: true });
    } catch {
      setLogoutError(true);
    }
  }

  return (
    <>
      <a className="skip-link" href="#main-content">К содержимому</a>
      <header className={`site-header${authPage ? ' site-header--auth' : ''}`}>
        <nav className="site-header__inner" aria-label="Основная навигация">
          <Link to={paths.catalog} className="site-brand" aria-label="AERO — каталог">
            <img src={brand} width="76" height="24" alt="" />
          </Link>
          <NavLink to={paths.catalog} end className="site-header__catalog">Каталог</NavLink>
          {!checkingSession && (
            <div className="site-header__actions">
              {session ? (
                <>
                  {session.role === 'owner' ? (
                    <>
                      <NavLink to={paths.ownerRequests}>Заявки</NavLink>
                      <NavLink to={paths.ownerEquipment}>Объявления</NavLink>
                    </>
                  ) : (
                    <NavLink to={paths.bookings}>Мои заявки</NavLink>
                  )}
                  <button type="button" className="site-header__logout" onClick={handleLogout}>Выйти</button>
                </>
              ) : (
                <>
                  <NavLink to={authLink(paths.login, next)}>Войти</NavLink>
                  <NavLink className="button site-header__register" to={authLink(paths.register, next)}>
                    Регистрация
                  </NavLink>
                </>
              )}
            </div>
          )}
        </nav>
      </header>
      {logoutError && <p className="session-status form-error" role="alert">Не удалось завершить сессию.</p>}
      <main id="main-content" className={authPage ? 'main-content main-content--auth' : 'main-content'} tabIndex={-1}>
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  );
}

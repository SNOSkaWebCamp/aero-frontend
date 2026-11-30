import { useState } from 'react';
import { Link, matchPath, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../ui/Button';
import brand from '../../assets/aero-brand.svg';
import { useAuth } from '../../hooks/useAuth';
import { authLink, paths } from '../../routes';

const mainContentId = 'main-content';

export function AppLayout() {
  const { session, sessionStatus, retrySession, logout } = useAuth();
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
      <a className="absolute top-2 left-4 z-10 translate-y-[-150%] rounded-md bg-background px-3 py-2 text-navy focus:translate-y-0" href={`#${mainContentId}`}>К содержимому</a>
      <header className="border-b border-ring bg-navy text-white **:focus-visible:outline-white [&_a]:text-inherit [&_a]:no-underline">
        <nav className="mx-auto flex min-h-[71px] max-w-[1248px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 md:gap-8 md:px-6" aria-label="Основная навигация">
          <Link to={paths.catalog} className="inline-flex min-h-11 shrink-0 items-center" aria-label="AERO — каталог">
            <img src={brand} width="76" height="24" alt="" />
          </Link>
          <NavLink to={paths.catalog} end className="hidden min-h-11 items-center text-sm md:inline-flex">Каталог</NavLink>
          {sessionStatus === 'ready' && (
            <div className={`${authPage ? 'hidden md:flex' : 'flex'} ml-auto flex-wrap items-center gap-x-3 gap-y-1 text-[13px] md:gap-5 md:text-sm [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center [&>a:hover]:underline [&>a[aria-current=page]]:underline`}>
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
                  <Button variant="ghost" className="text-[13px] md:text-sm" onClick={handleLogout}>Выйти</Button>
                </>
              ) : (
                <>
                  <NavLink to={authLink(paths.login, next)}>Войти</NavLink>
                  <Button asChild>
                    <NavLink to={authLink(paths.register, next)}>Регистрация</NavLink>
                  </Button>
                </>
              )}
            </div>
          )}
        </nav>
      </header>
      {logoutError && <p className="mx-auto my-3 max-w-sm wrap-anywhere px-4 text-sm text-destructive" role="alert">Не удалось завершить сессию.</p>}
      <main id={mainContentId} className={`flex-1 px-4 pb-12 ${authPage ? 'bg-muted pt-7 md:bg-background md:pt-[76px]' : 'pt-8'}`} tabIndex={-1}>
        {sessionStatus === 'unavailable' && (
          <div className="mx-auto grid max-w-sm justify-items-start gap-4">
            <p role="alert">Не удалось проверить сессию. Проверьте соединение и попробуйте ещё раз.</p>
            <Button onClick={retrySession}>Повторить</Button>
          </div>
        )}
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  );
}

import { useState } from 'react';
import { Link, matchPath, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../ui/Button';
import brand from '../../assets/aero-brand.svg';
import { useAuth } from '../../hooks/useAuth';
import { paths } from '../../routes';

const mainContentId = 'main-content';

export function AppLayout() {
  const { session, sessionStatus, retrySession, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState(false);
  const authPage = Boolean(matchPath(paths.login, location.pathname) || matchPath(paths.register, location.pathname));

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
        <nav className="mx-auto flex min-h-[71px] max-w-[1248px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 md:gap-x-7 md:px-6" aria-label="Основная навигация">
          <Link to={paths.catalog} className="inline-flex min-h-11 shrink-0 items-center" aria-label="AERO — каталог">
            <img src={brand} width="76" height="24" alt="" className="h-auto w-[76px]" />
          </Link>
          <div className={`${sessionStatus === 'ready' && session ? 'flex' : 'hidden md:flex'} flex-wrap items-center gap-x-3 text-[13px] md:gap-x-7 md:text-sm [&>a]:min-h-11 [&>a]:items-center [&>a:hover]:underline [&>a[aria-current=page]]:underline`}>
            <NavLink to={paths.catalog} end className="hidden md:inline-flex">Каталог</NavLink>
            {sessionStatus === 'ready' && session?.role === 'renter' && (
              <NavLink to={paths.bookings} className="inline-flex">Мои заявки</NavLink>
            )}
            {sessionStatus === 'ready' && session?.role === 'owner' && (
              <>
                <NavLink to={paths.ownerRequests} className="inline-flex"><span className="md:hidden">Заявки</span><span className="hidden md:inline">Входящие заявки</span></NavLink>
                <NavLink to={paths.ownerEquipment} className="inline-flex"><span className="md:hidden">Объявления</span><span className="hidden md:inline">Мои объявления</span></NavLink>
              </>
            )}
          </div>
          {sessionStatus === 'ready' && session && (
            <>
              <Button variant="ghost" popoverTarget="account-panel"
                className="ml-auto min-h-10 min-w-[101px] border border-gray-300 px-3 font-medium text-white hover:bg-white/10 hover:no-underline">
                Аккаунт
              </Button>
              <div id="account-panel" popover="auto" aria-label="Аккаунт" role="group"
                className="fixed inset-auto top-18 right-4 m-0 w-56 rounded-control border border-border bg-background p-3 text-foreground shadow-lg supports-[position-area:bottom_span-left]:top-auto supports-[position-area:bottom_span-left]:right-auto [position-area:bottom_span-left]">
                <p className="px-2 text-sm font-semibold wrap-anywhere">{session.name}</p>
                <Button variant="ghost" className="mt-1 w-full justify-start px-2 text-destructive focus-visible:outline-ring" onClick={handleLogout}>Выйти</Button>
              </div>
            </>
          )}
          {sessionStatus === 'ready' && !session && !authPage && (
            <div className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] md:gap-5 md:text-sm [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center [&>a:hover]:underline [&>a[aria-current=page]]:underline">
              <NavLink to={paths.login}>Войти</NavLink>
              <Button asChild>
                <NavLink to={paths.register}>Регистрация</NavLink>
              </Button>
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

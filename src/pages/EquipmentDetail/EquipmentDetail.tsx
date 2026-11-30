import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { PlaceholderPage } from '../../components/layout/PlaceholderPage';
import { useAuth } from '../../hooks/useAuth';
import { authLink, paths } from '../../routes';

export function EquipmentDetail() {
  const { session, sessionStatus } = useAuth();
  const { pathname, search } = useLocation();
  const [params] = useSearchParams();
  const from = params.get('from');
  const to = params.get('to');

  return (
    <PlaceholderPage title="Карточка оборудования" description="Карточка подготовлена для подключения каталога и календаря.">
      <section id="booking" className="my-6" aria-labelledby="booking-title">
        <h2 id="booking-title" className="my-[0.83em] text-2xl font-bold">Бронирование</h2>
        {from && to && <p className="my-4 text-muted-foreground">Выбранные даты: {from} — {to}</p>}
        {sessionStatus === 'checking' ? (
          <p className="my-4 text-muted-foreground" role="status">Проверяем сессию…</p>
        ) : session || sessionStatus === 'unavailable' ? null : (
          <Link to={authLink(paths.login, pathname + search + '#booking')}>Войти для бронирования</Link>
        )}
      </section>
    </PlaceholderPage>
  );
}

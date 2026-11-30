import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { catalogClient } from '../../api/client';
import type { BusyDateRange, Equipment } from '../../api/types';
import { BookingCalendar, overlaps } from '../../components/BookingCalendar';
import { Button } from '../../components/ui/Button';
import { dateTime, localToday, maxRentalDays, rentalDays } from '../../dates';
import { useAuth } from '../../hooks/useAuth';
import { loadCategories, useCatalogResource } from '../../hooks/useCatalog';
import { authLink, paths } from '../../routes';

const currency = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0 });
const plural = new Intl.PluralRules('ru-RU');

function dateError(from: string, to: string, busy: BusyDateRange[]) {
  if (!from && !to) return '';
  if (!Number.isFinite(dateTime(from)) || (to && !Number.isFinite(dateTime(to)))) return 'Укажите корректные даты.';
  if (from < localToday()) return 'Начало периода должно быть сегодня или позже.';
  if (to && to < from) return 'Дата окончания должна быть не раньше даты начала.';
  if (to && rentalDays(from, to) > maxRentalDays) return 'Выберите период до 14 дней включительно.';
  if (overlaps(from, to || from, busy)) return 'В выбранном периоде есть занятые дни.';
  return '';
}

function BookingDates({ item, busy }: { item: Equipment; busy: BusyDateRange[] }) {
  const { session, sessionStatus } = useAuth();
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(search);
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const invalid = dateError(from, to, busy);
  const [rejected, setRejected] = useState('');
  const days = from && to && !invalid ? rentalDays(from, to) : 0;
  const dayWord = plural.select(days) === 'one' ? 'день' : plural.select(days) === 'few' ? 'дня' : 'дней';

  function updateDates(start: string, end = '') {
    for (const [key, value] of [['from', start], ['to', end]]) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    navigate({ pathname, search: params.toString(), hash }, { replace: true, preventScrollReset: true });
  }

  function selectDay(day: string) {
    const start = from && !to && !invalid && day >= from ? from : '';
    const error = start ? dateError(start, day, busy) : '';
    setRejected(error);
    if (!error) updateDates(start || day, start ? day : '');
  }

  return (
    <>
      <BookingCalendar from={invalid ? '' : from} to={invalid ? '' : to} busy={busy} onSelect={selectDay} />
      <p className="mt-2 text-sm text-muted-foreground">
        {from && !to && !invalid ? 'Выберите последний день. Для аренды на день выберите ту же дату.' : 'Выберите первый и последний день аренды.'}
      </p>
      {(rejected || invalid) && <p role="alert" className="text-sm text-destructive">{rejected || invalid}</p>}
      <div className="mt-3 border-t border-border pt-3" aria-live="polite">
        {days > 0 ? (
          <>
            <p className="flex flex-wrap justify-between gap-x-2 text-sm"><span>{from} — {to}</span><span>{days} {dayWord}</span></p>
            <dl className="mt-2 flex flex-wrap justify-between gap-x-2 font-semibold">
              <dt>Стоимость аренды</dt><dd>{currency.format(Math.round(Number(item.price_per_day) * 100) * days / 100)}</dd>
            </dl>
          </>
        ) : from && !invalid && <p className="text-sm">Начало аренды: {from}</p>}
        <dl className="mt-2 flex justify-between gap-2 text-sm">
          <dt>Залог</dt><dd>{currency.format(Number(item.deposit))}</dd>
        </dl>
      </div>
      {sessionStatus === 'checking' && <p className="mt-3 text-sm text-muted-foreground" role="status">Проверяем сессию…</p>}
      {sessionStatus === 'ready' && !session && (
        <Button asChild={days > 0} disabled={!days} className="mt-4 w-full">
          {days ? <Link to={authLink(paths.login, pathname + search + '#booking')}>Войти для бронирования</Link> : 'Войти для бронирования'}
        </Button>
      )}
      {session?.role === 'owner' && <p className="mt-3 text-sm text-muted-foreground">
        {session.id === item.owner_id ? 'Это ваше оборудование.' : 'Бронирование доступно аккаунту арендатора.'}
      </p>}
      <p className="mt-3 text-center text-xs text-muted-foreground">Оплата и залог передаются владельцу</p>
    </>
  );
}

function EquipmentContent({ item }: { item: Equipment }) {
  const { session } = useAuth();
  const { hash } = useLocation();
  const busy = useCatalogResource(catalogClient.busyRanges, item.id);
  const categories = useCatalogResource(loadCategories, '');
  const category = categories.status === 'ready' && categories.data.find(({ id }) => id === item.category_id);

  useEffect(() => {
    if (hash === '#booking') document.getElementById('booking')?.scrollIntoView();
  }, [hash, busy.status]);

  return (
    <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_384px]">
      <article className="min-w-0 wrap-anywhere">
        {category && <p className="mb-1 text-sm text-muted-foreground">{category.name}</p>}
        <h1 className="text-[26px] leading-tight font-bold text-navy md:text-[32px]">{item.title}</h1>
        <h2 className="mt-6 text-xl font-semibold text-navy">Описание</h2>
        <p className="mt-2 whitespace-pre-wrap">{item.description?.trim() || 'Описание не указано.'}</p>
        <h2 className="mt-6 text-xl font-semibold text-navy">Владелец</h2>
        <p className="mt-2">{session?.id === item.owner_id ? session.name : 'Имя владельца не указано.'}</p>
      </article>

      <section id="booking" aria-labelledby="booking-title" className="min-w-0 rounded-control border border-border p-4 sm:p-6">
        <h2 id="booking-title" className="text-xl font-semibold text-navy">Бронирование</h2>
        <p className="mt-2 border-b border-border pb-3 text-2xl font-bold text-navy">{currency.format(Number(item.price_per_day))} / день</p>
        {busy.status === 'ready' ? <BookingDates item={item} busy={busy.data} /> : (
          <>
            <p className="mt-3 text-sm">Залог {currency.format(Number(item.deposit))}</p>
            {busy.status === 'loading' ? <p className="mt-2 text-sm" role="status">Загружаем доступность…</p> : (
              <div className="mt-2 text-sm">
                <p role="alert">Не удалось загрузить занятые даты.</p>
                <Button variant="ghost" onClick={busy.retry}>Повторить загрузку дат</Button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export function EquipmentDetail() {
  const { id = '' } = useParams();
  const detail = useCatalogResource(catalogClient.detail, id);

  return (
    <div className="mx-auto max-w-[1200px]">
      <Link to={paths.catalog} className="inline-flex min-h-11 items-center text-sm text-navy">← Назад в каталог</Link>
      {detail.status === 'loading' && <p role="status">Загружаем оборудование…</p>}
      {detail.status === 'error' && (
        <div>
          <p role="alert">Не удалось загрузить карточку оборудования.</p>
          <Button variant="ghost" onClick={detail.retry}>Повторить загрузку карточки</Button>
        </div>
      )}
      {detail.status === 'ready' && (detail.data
        ? <EquipmentContent item={detail.data} key={id} />
        : <h1 className="mt-4 text-2xl font-bold text-navy">Оборудование не найдено</h1>)}
    </div>
  );
}

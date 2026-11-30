import { useRef } from 'react';
import { generatePath, Link, useSearchParams } from 'react-router-dom';
import { bookingClient } from '../../api/client';
import { bookingStatusLabels, isBookingStatus, type BookingStatus, type BookingSummary } from '../../api/types';
import { StatusBadge } from '../../components/StatusBadge';
import { Button } from '../../components/ui/Button';
import { useResource } from '../../hooks/useResource';
import { paths } from '../../routes';
import { BookingReadFeedback } from '../BookingDetail/BookingReadFeedback';
import { bookingEquipment, bookingMoney, bookingPeriod } from '../BookingDetail/bookingPresentation';

const statusOptions = {
  sent: 'Ожидают ответа',
  cancelled: 'Отменены',
  dispute: 'В споре',
  active: 'Активные',
} satisfies Partial<Record<BookingStatus, string>>;
const filterButton = 'border border-[#f2a0ba] bg-[#ffe0ec] font-semibold text-primary hover:bg-[#ffcddd] hover:text-destructive hover:no-underline';

function StatusFilterContent({ titleId, filter, mobile, onSelect, onClose }: {
  titleId: string;
  filter: BookingStatus | '';
  mobile?: boolean;
  onSelect(status: string): void;
  onClose(): void;
}) {
  const options = [['', 'Все'], ...Object.entries(statusOptions).filter(([status]) => mobile || status !== 'active')];

  return (
    <>
      <h2 id={titleId} className="text-xl font-semibold">Статус заявки</h2>
      <p className="mt-4 font-semibold">Показать заявки</p>
      <div className="mt-2 grid gap-1">
        {options.map(([status, label]) => (
          <Button
            key={status}
            variant="ghost"
            className="min-h-8 justify-start gap-2.5 px-2 hover:bg-muted hover:no-underline aria-pressed:bg-muted aria-pressed:font-semibold"
            aria-pressed={filter === status}
            onClick={() => onSelect(status)}
          >
            <span aria-hidden="true" className={`size-3.5 shrink-0 rounded-full border ${filter === status ? 'border-primary bg-primary' : 'border-gray-400'}`} />
            {label}
          </Button>
        ))}
      </div>
      <Button variant="ghost" className={`${filterButton} mt-4 ml-auto flex px-4`} onClick={onClose}>
        Закрыть
      </Button>
    </>
  );
}

function BookingList({ bookings, filter }: { bookings: BookingSummary[]; filter: BookingStatus | '' }) {
  const rows = bookings.map((booking) => ({
    booking,
    title: bookingEquipment(booking),
    period: bookingPeriod(booking),
    total: bookingMoney(booking.total_price),
    deposit: bookingMoney(booking.deposit_amount),
    href: generatePath(paths.booking, { id: encodeURIComponent(booking.id) }),
  }));
  const state = { bookingStatus: filter };

  return (
    <>
      <table aria-label="Мои заявки" className="hidden w-full table-fixed text-left text-sm md:table [&_td]:px-4 [&_td]:py-4 [&_th]:px-4 [&_th]:py-3">
        <thead className="bg-muted text-navy">
          <tr>
            <th scope="col" className="w-[25%]">Оборудование</th>
            <th scope="col" className="w-[25%]">Период аренды</th>
            <th scope="col">Стоимость</th>
            <th scope="col">Залог</th>
            <th scope="col">Статус</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ booking, title, period, total, deposit, href }) => (
            <tr key={booking.id} className="border-b border-border align-top">
              <td className="font-medium wrap-anywhere">
                <Link to={href} state={state}>{title}</Link>
              </td>
              <td>{period}</td>
              <td>{total}</td>
              <td>{deposit}</td>
              <td><StatusBadge status={booking.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul aria-label="Мои заявки" className="grid gap-3 md:hidden">
        {rows.map(({ booking, title, period, total, deposit, href }) => (
          <li key={booking.id} className="rounded-control border border-border p-4">
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <h2 className="min-w-0 font-semibold wrap-anywhere">
                <Link className="inline-flex min-h-11 items-center" to={href} state={state}>{title}</Link>
              </h2>
              <StatusBadge status={booking.status} />
            </div>
            <dl className="mt-2 grid gap-2 text-sm [&>div]:flex [&>div]:flex-wrap [&>div]:justify-between [&>div]:gap-x-3">
              <div><dt>Период аренды</dt><dd>{period}</dd></div>
              <div><dt>Стоимость</dt><dd>{total}</dd></div>
              <div><dt>Залог</dt><dd>{deposit}</dd></div>
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

export function RenterBookings() {
  const [params, setParams] = useSearchParams();
  const dialog = useRef<HTMLDialogElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const statusParam = params.get('status');
  const filter = isBookingStatus(statusParam) ? statusParam : '';
  const list = useResource(bookingClient.list, filter);
  const result = list.status === 'ready' ? list.data : null;

  function applyStatus(status: string) {
    if (dialog.current?.open) dialog.current.close();
    if (popover.current?.matches(':popover-open')) popover.current.hidePopover();
    if (status !== filter) setParams(status ? { status } : {}, { preventScrollReset: true });
  }

  return (
    <section className="mx-auto max-w-[1200px] md:mt-2" aria-labelledby="renter-bookings-title">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 md:mb-7">
        <h1 id="renter-bookings-title" className="text-[26px] font-bold text-navy md:text-[32px]">Мои заявки</h1>
        <Button
          variant="ghost"
          className={`${filterButton} ml-auto min-w-32 px-3.5 md:hidden`}
          aria-haspopup="dialog"
          aria-describedby={filter ? 'applied-booking-status' : undefined}
          onClick={() => dialog.current?.showModal()}
        >
          Статусы
        </Button>
        <Button
          variant="ghost"
          className={`${filterButton} ml-auto hidden min-w-[168px] px-3.5 md:inline-flex`}
          aria-haspopup="dialog"
          aria-describedby={filter ? 'applied-booking-status' : undefined}
          popoverTarget="booking-status-popover"
        >
          Фильтр по статусу
        </Button>
        {filter && <span id="applied-booking-status" className="sr-only">Выбрано: {bookingStatusLabels[filter]}</span>}
      </div>
      <div
        id="booking-status-popover"
        ref={popover}
        popover="auto"
        role="dialog"
        aria-labelledby="desktop-booking-status-title"
        className="fixed inset-auto top-[164px] right-[max(1rem,calc((100%-1200px)/2))] m-0 w-[330px] max-h-[calc(100dvh-1rem)] overflow-auto rounded-2xl border border-border bg-background p-6 text-foreground shadow-xl supports-[position-area:bottom_span-left]:top-auto supports-[position-area:bottom_span-left]:right-auto supports-[position-area:bottom_span-left]:mt-2 [position-area:bottom_span-left] [position-try-fallbacks:flip-block] max-md:hidden"
      >
        <StatusFilterContent titleId="desktop-booking-status-title" filter={filter} onSelect={applyStatus} onClose={() => popover.current?.hidePopover()} />
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="booking-status-title"
        className="m-auto w-[calc(100%-2rem)] max-w-[330px] rounded-2xl border border-border bg-background p-6 text-foreground shadow-xl backdrop:bg-navy/40 md:hidden"
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      >
        <StatusFilterContent titleId="booking-status-title" filter={filter} mobile onSelect={applyStatus} onClose={() => dialog.current?.close()} />
      </dialog>
      {list.status !== 'ready' && <BookingReadFeedback status={list.status} retry={list.retry} />}
      {result && (result.status !== 'ok' ? <BookingReadFeedback status={result.status} retry={list.retry} /> :
        result.data.length > 0 ? <BookingList bookings={result.data} filter={filter} /> :
          <div className="grid justify-items-start gap-3 rounded-control border border-border p-4 md:p-6">
            <p role="status">{filter ? 'Заявок с этим статусом нет.' : 'У вас пока нет заявок.'}</p>
            {filter ? <Link to={paths.bookings}>Показать все заявки</Link> : <Link to={paths.catalog}>Перейти в каталог</Link>}
          </div>)}
    </section>
  );
}

import { expect, test, type Page } from '@playwright/test';
import type { BookingDetail } from '../src/api/types';

const sent: BookingDetail = {
  id: 'request-1', equipment_id: 'tool-1', equipment_title: 'Перфоратор Bosch', renter_id: 'renter-1',
  renter_name: 'Иван П.', status: 'sent', start_date: '2027-03-27', end_date: '2027-03-28', days: 2,
  price_per_day: '2500.00', total_price: '5000.00', deposit_amount: '10000.00', cancel_reason: null,
  status_history: [{ id: 'sent', to_status: 'sent', comment: null, created_at: '2027-03-26T08:00:00Z' }],
};
const listPath = '/owner/requests';
const detailPath = `/bookings/${sent.id}`;

async function authorize(page: Page, role = 'owner') {
  await page.addInitScript(() => sessionStorage.setItem('aero.accessToken', 'request-token'));
  await page.route('**/api/auth/me', (route) => route.fulfill({
    json: { id: role + '-1', email: 'test@example.com', name: 'Тест', role: { role_name: role } },
  }));
}

function updated(status: 'confirmed' | 'cancelled', reason: string | null = null): BookingDetail {
  return {
    ...sent,
    status,
    cancel_reason: reason,
    status_history: [...sent.status_history, {
      id: 'server-event', to_status: status, comment: 'Событие с сервера', created_at: '2027-03-26T10:00:00Z',
    }],
  };
}

for (const width of [390, 1440]) {
  const mobile = width === 390;
  for (const confirm of [true, false]) {
    test(`${confirm ? 'подтверждение' : 'отклонение'} и история на ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await authorize(page);
      let booking = sent;
      let patches = 0;
      let release!: () => void;
      const pending = new Promise<void>((resolve) => { release = resolve; });
      await page.route(`**/api${listPath}`, (route) => {
        expect(route.request().headers().authorization).toBe('Bearer request-token');
        return route.fulfill({ json: [booking] });
      });
      await page.route(`**/api${detailPath}`, (route) => route.fulfill({ json: booking }));
      await page.route(`**/api${detailPath}/status`, async (route) => {
        patches++;
        expect(route.request().method()).toBe('PATCH');
        expect(route.request().headers().authorization).toBe('Bearer request-token');
        expect(route.request().postDataJSON()).toEqual(confirm
          ? { to_status: 'confirmed' }
          : { to_status: 'cancelled', cancel_reason: 'rejected_by_owner' });
        await pending;
        booking = confirm ? updated('confirmed') : updated('cancelled', 'rejected_by_owner');
        await route.fulfill({ status: 204 });
      });

      await page.goto(listPath);
      const view = page.getByRole(mobile ? 'list' : 'table', { name: 'Входящие заявки' });
      await expect(view.getByText('Ожидает решения')).toBeVisible();
      await expect(view.getByText('Иван П.')).toBeVisible();
      await expect(view.getByText('5 000 ₽')).toBeVisible();
      await expect(view.getByText('10 000 ₽')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      const openDetails = () => view.getByRole('link', { name: /Подробнее/ }).click();
      if (mobile) await openDetails();

      const accept = page.getByRole('button', { name: /^Подтвердить/ });
      const reject = page.getByRole('button', { name: /^Отклонить/ });
      await (confirm ? accept : reject).press('Enter');
      await expect(accept).toBeDisabled();
      await expect(reject).toBeDisabled();
      await expect(page.getByText('Сохраняем решение…')).toBeVisible();
      release();

      await expect(page.getByText('Решение сохранено.')).toBeVisible();
      const label = confirm ? 'Подтверждена' : 'Отменена';
      await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
      await expect(accept).toHaveCount(0);
      await expect(reject).toHaveCount(0);
      if (!mobile) await openDetails();
      await expect(page).toHaveURL(detailPath);
      const history = page.getByRole('heading', { name: 'История заявки' }).locator('..');
      await expect(history.getByRole('listitem').first()).toContainText(confirm ? 'Подтверждена' : 'Заявка отклонена владельцем');
      await expect(history.getByText('Событие с сервера')).toBeVisible();
      await expect(history.locator('time').first()).toHaveAttribute('datetime', '2027-03-26T10:00:00Z');
      if (!confirm) await expect(page.getByText('Владелец отклонил заявку', { exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await page.getByRole('link', { name: 'К входящим заявкам' }).click();
      await expect(view.getByText(label, { exact: true })).toBeVisible();
      expect(patches).toBe(1);
    });
  }
}

for (const surface of [listPath, detailPath]) {
  test(`конфликт статуса на ${surface}`, async ({ page }) => {
    await authorize(page);
    let booking = sent;
    let patches = 0;
    await page.route(`**/api${listPath}`, (route) => route.fulfill({ json: [booking] }));
    await page.route(`**/api${detailPath}`, (route) => route.fulfill({ json: booking }));
    await page.route(`**/api${detailPath}/status`, (route) => {
      patches++;
      booking = updated('cancelled', 'expired');
      return route.fulfill({ status: 409 });
    });
    await page.goto(surface);
    await page.getByRole('button', { name: /^Подтвердить/ }).click();
    await expect(page.getByRole('alert')).toHaveText('Статус заявки уже изменился на сервере.');
    await expect(page.getByRole('button', { name: /^Подтвердить|^Отклонить/ })).toHaveCount(0);
    if (surface === listPath) await page.getByRole('link', { name: /Подробнее/ }).click();
    await expect(page.getByText('Срок заявки истёк', { exact: true })).toBeVisible();
    await expect(page.getByText('Событие с сервера')).toBeVisible();
    expect(patches).toBe(1);
  });
}

test('загрузка, ошибка и повтор входящих заявок', async ({ page }) => {
  await authorize(page);
  let release!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  await page.route(`**/api${listPath}`, (route) => route.fulfill({ json: [] }));
  await page.route(`**/api${listPath}`, async (route) => {
    await pending;
    await route.fulfill({ status: 503 });
  }, { times: 1 });
  await page.goto(listPath);
  await expect(page.getByText('Загружаем данные…')).toBeVisible();
  release();
  await expect(page.getByRole('alert')).toContainText('Не удалось загрузить');
  await page.getByRole('button', { name: 'Повторить' }).click();
  await expect(page.getByRole('status')).toHaveText('Входящих заявок пока нет.');
});

test('арендатор читает свои детали без действий владельца и не может открыть входящие', async ({ page }) => {
  await authorize(page, 'renter');
  await page.goto(listPath);
  await expect(page.getByRole('heading', { name: 'Доступ ограничен' })).toBeVisible();
  await page.route(`**/api${detailPath}`, (route) => route.fulfill({ json: sent }));
  await page.goto(detailPath);
  await expect(page.getByRole('heading', { name: 'История заявки' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Подтвердить|^Отклонить/ })).toHaveCount(0);
});

test('после потери ответа статус перечитывается без повторной мутации', async ({ page }) => {
  await authorize(page);
  let booking = sent;
  let patches = 0;
  await page.route(`**/api${detailPath}`, (route) => route.fulfill({ json: booking }));
  await page.route(`**/api${detailPath}/status`, (route) => {
    patches++;
    booking = updated('confirmed');
    return route.abort('failed');
  });
  await page.goto(detailPath);
  await page.getByRole('button', { name: 'Подтвердить заявку' }).click();
  await expect(page.getByRole('alert')).toContainText('Не удалось получить результат');
  await expect(page.getByText('Событие с сервера')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Подтвердить|^Отклонить/ })).toHaveCount(0);
  expect(patches).toBe(1);
});

test('потеря доступа при принятии решения убирает данные и действия', async ({ page }) => {
  await authorize(page);
  let allowed = true;
  await page.route(`**/api${detailPath}`, (route) => allowed
    ? route.fulfill({ json: sent })
    : route.fulfill({ status: 403 }));
  await page.route(`**/api${detailPath}/status`, (route) => {
    allowed = false;
    return route.fulfill({ status: 403 });
  });
  await page.goto(detailPath);
  await page.getByRole('button', { name: 'Отклонить заявку' }).click();
  await expect(page.getByText('У вас нет доступа к изменению этой заявки.')).toBeVisible();
  await expect(page.getByText('У вас нет доступа к этим заявкам.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'История заявки' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Подтвердить|^Отклонить/ })).toHaveCount(0);
});

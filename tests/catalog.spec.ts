import { expect, test } from '@playwright/test';
import { mockBusyRange, mockCategories, mockEquipment, mockEquipmentList } from '../dev/mockCatalog';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/categories', (route) => route.fulfill({ json: mockCategories }));
  await page.route(`**/api/equipment/${mockEquipment[3].id}`, (route) => route.fulfill({ json: mockEquipment[3] }));
  await page.route(`**/api/equipment/${mockEquipment[3].id}/busy-ranges`, (route) => route.fulfill({ json: [] }));
  await page.route('**/api/equipment?*', (route) =>
    route.fulfill({ json: mockEquipmentList(new URL(route.request().url()).searchParams) }),
  );
});

for (const width of [360, 390, 768, 1024]) {
  test(`шапка и поиск каталога на ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    const header = page.getByRole('navigation', { name: 'Основная навигация' });
    const logo = (await header.getByRole('link', { name: 'AERO — каталог' }).locator('img').boundingBox())!;
    const login = (await header.getByRole('link', { name: 'Войти', exact: true }).boundingBox())!;
    const registration = (await header.getByRole('link', { name: 'Регистрация' }).boundingBox())!;
    expect(logo.width).toBe(76);
    expect(logo.height).toBe(24);
    expect(logo.x).toBe(width < 768 ? 16 : 24);
    expect(logo.x + logo.width).toBeLessThan(login.x);
    expect(registration.x + registration.width).toBe(width - logo.x);
    const search = page.getByRole('searchbox');
    const searchBox = (await search.boundingBox())!;
    if (width < 768) {
      const filters = (await page.getByRole('button', { name: 'Фильтры' }).boundingBox())!;
      expect(filters.y - searchBox.y - searchBox.height).toBeGreaterThanOrEqual(32);
    } else {
      const illustration = page.getByRole('search').locator('..').locator('img');
      await expect(illustration).toHaveJSProperty('naturalWidth', 117);
      const box = (await illustration.boundingBox())!;
      expect(box.width).toBe(117);
      expect(box.height).toBe(93);
      expect(box.x - searchBox.x - searchBox.width).toBeGreaterThan(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

for (const { width, outcome } of [
  { width: 1440, outcome: 'карточки' },
  { width: 390, outcome: 'карточки' },
  { width: 390, outcome: 'пустая выдача' },
  { width: 1440, outcome: 'ошибка' },
]) {
  test(`скелетоны при медленной первой загрузке: ${outcome}, ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    let releaseResponse!: () => void;
    const pendingResponse = new Promise<void>((resolve) => { releaseResponse = resolve; });
    await page.route('**/api/equipment?*', async (route) => {
      await pendingResponse;
      if (outcome === 'ошибка') await route.fulfill({ status: 503 });
      else await route.fallback();
    }, { times: 1 });

    await page.goto(outcome === 'пустая выдача' ? '/?q=нет+такой+техники' : '/');
    const skeletons = page.getByTestId('catalog-skeletons');
    await expect(skeletons).toBeVisible();
    await expect(skeletons.locator('li')).toHaveCount(6);
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('searchbox')).toBeVisible();
    await expect(width === 390
      ? page.getByRole('button', { name: 'Фильтры' })
      : page.getByRole('complementary', { name: 'Фильтры каталога' }),
    ).toBeVisible();
    const placeholder = await skeletons.locator('li').first().boundingBox();
    releaseResponse();
    await expect(skeletons).toHaveCount(0);

    if (outcome === 'карточки') {
      const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: mockEquipment[0].title }) });
      await expect(card).toBeVisible();
      const bounds = await card.boundingBox();
      expect(bounds?.width).toBe(placeholder?.width);
      expect(bounds?.height).toBeCloseTo(placeholder?.height ?? 0, 0);
    } else {
      await expect(page.getByText(outcome === 'ошибка' ? 'Не удалось загрузить каталог.' : 'Оборудование не найдено.')).toBeVisible();
    }
  });
}

test('быстрый первый ответ не показывает скелетоны', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('animationstart', (event) => {
      if (event.animationName === 'catalog-skeleton-in') document.documentElement.dataset.skeletonShown = 'true';
    });
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: mockEquipment[0].title })).toBeVisible();
  await expect(page.getByTestId('catalog-skeletons')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-skeleton-shown', 'true');
});

test.describe('каталог на 1440 px', () => {
  test.use({ viewport: { width: 1440, height: 1024 } });

  test('пагинация, фильтры, границы занятости и переход в карточку', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Найдено 13 объявлений')).toBeVisible();
    await expect(page.getByText('Залог 10 000 ₽')).toBeVisible();
    await expect(page.getByRole('link', { name: /^Подробнее/ })).toHaveCount(6);
    await expect(page.getByRole('searchbox')).toHaveCSS('width', '1200px');
    const filters = page.getByRole('complementary', { name: 'Фильтры каталога' });
    await expect(filters).toHaveCSS('width', '240px');
    await page.getByRole('button', { name: 'Следующая страница' }).click();
    await expect(page.getByRole('button', { name: 'Страница 2' })).toHaveAttribute('aria-current', 'page');
    await expect(page).toHaveURL(/page=2/);
    await page.reload();
    await expect(page.getByRole('heading', { name: mockEquipment[6].title })).toBeVisible();

    await filters.getByLabel('Электроинструменты').check();
    await filters.getByLabel('Цена от, ₽').fill('750.50');
    await filters.getByLabel('Цена до, ₽').fill('2500');
    await filters.getByLabel('Дата начала').fill(mockBusyRange.start_date);
    await filters.getByRole('button', { name: 'Применить' }).click();
    await expect(filters.getByText('Укажите обе даты.')).toBeVisible();
    await expect(page).toHaveURL(/page=2/);

    await filters.getByLabel('Дата окончания').fill(mockBusyRange.start_date);
    const filteredRequest = page.waitForRequest((request) => new URL(request.url()).searchParams.has('start_date'));
    await filters.getByRole('button', { name: 'Применить' }).click();
    expect(Object.fromEntries(new URL((await filteredRequest).url()).searchParams)).toEqual({
      category_id: '1', min_price: '750.50', max_price: '2500',
      start_date: mockBusyRange.start_date, end_date: mockBusyRange.start_date, page: '1', size: '6',
    });
    await expect(page.getByText('Найдено 2 объявления')).toBeVisible();
    await expect(page.getByRole('heading', { name: mockEquipment[0].title })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: mockEquipment[3].title })).toBeVisible();
    await expect(page.getByRole('heading', { name: mockEquipment[10].title })).toBeVisible();
    await page.getByRole('link', { name: `Подробнее: ${mockEquipment[3].title}` }).click();
    await expect(page).toHaveURL(new RegExp(`/equipment/${mockEquipment[3].id}\\?from=${mockBusyRange.start_date}&to=${mockBusyRange.start_date}$`));
    await expect(page.getByRole('heading', { name: mockEquipment[3].title })).toBeVisible();
    await page.goBack();
    await expect(filters.getByLabel('Электроинструменты')).toBeChecked();
    await expect(filters.getByLabel('Дата начала')).toHaveValue(mockBusyRange.start_date);
    await expect(page.getByText('Найдено 2 объявления')).toBeVisible();
  });

  test('загрузка, независимые ошибки списка и категорий, повтор и пустой результат', async ({ page }) => {
    let completeList!: () => void;
    const releaseList = new Promise<void>((resolve) => { completeList = resolve; });
    await page.route('**/api/equipment?*', async (route) => {
      await releaseList;
      await route.fulfill({ status: 503 });
    }, { times: 1 });
    await page.route('**/api/categories', (route) => route.fulfill({ status: 503 }), { times: 1 });

    await page.goto('/');
    await expect(page.getByText('Загружаем оборудование…')).toBeVisible();
    await expect(page.getByText('Не удалось загрузить категории.')).toBeVisible();
    completeList();
    await expect(page.getByText('Не удалось загрузить каталог.')).toBeVisible();
    await page.getByRole('button', { name: 'Повторить', exact: true }).click();
    await expect(page.getByText('Найдено 13 объявлений')).toBeVisible();
    await expect(page.getByText('Не удалось загрузить категории.')).toBeVisible();
    await page.getByRole('button', { name: 'Повторить загрузку категорий' }).click();
    await expect(page.getByRole('checkbox', { name: 'Генераторы' })).toBeVisible();

    await page.getByRole('searchbox').fill('нет такой техники');
    await expect(page.getByText('Оборудование не найдено.')).toBeVisible();
    await expect(page.getByText('Найдено 0 объявлений')).toBeVisible();
    await page.getByRole('button', { name: 'Очистить поиск' }).click();
    await expect(page.getByText('Найдено 13 объявлений')).toBeVisible();
  });

  test('опоздавший ответ не заменяет выдачу нового поиска', async ({ page }) => {
    await page.addInitScript(() => {
      const fetchWithSignal = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        if (typeof input !== 'string' || new URL(input, location.href).searchParams.get('q') !== 'bosch') {
          return fetchWithSignal(input, init);
        }
        // Simulate a transport that delivers the response even after cancellation.
        init?.signal?.addEventListener('abort', () => { document.documentElement.dataset.oldAborted = 'true'; });
        const response = await fetchWithSignal(input, { ...init, signal: undefined });
        const readJson = response.json.bind(response);
        response.json = async () => {
          const data = await readJson();
          requestAnimationFrame(() => { document.documentElement.dataset.oldDelivered = 'true'; });
          return data;
        };
        return response;
      };
    });
    let releaseOld!: () => void;
    const holdOld = new Promise<void>((resolve) => { releaseOld = resolve; });
    await page.route('**/api/equipment?*', async (route) => {
      const params = new URL(route.request().url()).searchParams;
      if (params.get('q') !== 'bosch') return route.fallback();
      await holdOld;
      await route.fulfill({ json: mockEquipmentList(params) });
    });

    await page.goto('/?page=2');
    await expect(page.getByRole('heading', { name: mockEquipment[6].title })).toBeVisible();
    const oldRequest = page.waitForRequest((request) => new URL(request.url()).searchParams.get('q') === 'bosch');
    await page.getByRole('searchbox').fill('bosch');
    await oldRequest;
    await expect(page.getByText('Загружаем оборудование…')).toBeVisible();
    await page.getByRole('searchbox').fill('makita');
    await expect(page.getByRole('heading', { name: mockEquipment[3].title })).toBeVisible();
    await expect(page.getByText('Найдено 1 объявление')).toBeVisible();
    await expect(page).toHaveURL(/\?q=makita$/);
    await expect(page.locator('html')).toHaveAttribute('data-old-aborted', 'true');
    releaseOld();
    await expect(page.locator('html')).toHaveAttribute('data-old-delivered', 'true');
    await expect(page.getByRole('heading', { name: mockEquipment[3].title })).toBeVisible();
    await expect(page.getByRole('heading', { name: mockEquipment[0].title })).toHaveCount(0);
    await expect(page.getByText('Найдено 1 объявление')).toBeVisible();
  });
});

test.describe('каталог на 390 px', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('панель фильтров, черновик, валидация и сброс с сохранением поиска', async ({ page }) => {
    await page.goto('/?q=генератор');
    await expect(page.getByRole('searchbox')).toHaveCSS('width', '358px');
    await expect(page.getByRole('heading', { name: mockEquipment[2].title })).toBeVisible();
    await expect(page.getByRole('link', { name: /^Подробнее/ })).toHaveCount(2);
    const trigger = page.getByRole('button', { name: /^Фильтры/ });
    const dialog = page.getByRole('dialog', { name: 'Фильтры' });
    await trigger.click();
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveCSS('width', '330px');
    await dialog.getByRole('checkbox', { name: 'Генераторы' }).check();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page).not.toHaveURL(/category_id/);

    await trigger.click();
    await expect(dialog.getByRole('checkbox', { name: 'Генераторы' })).not.toBeChecked();
    await dialog.getByRole('checkbox', { name: 'Генераторы' }).check();
    await dialog.getByRole('checkbox', { name: 'Другое' }).check();
    await dialog.getByLabel('Цена от, ₽').fill('2000');
    await dialog.getByLabel('Цена до, ₽').fill('1500');
    await dialog.getByRole('button', { name: 'Применить' }).click();
    await expect(dialog.getByRole('alert')).toHaveText('Минимальная цена должна быть не выше максимальной.');
    await dialog.getByLabel('Цена от, ₽').fill('');
    await dialog.getByRole('button', { name: 'Применить' }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/category_id=4&category_id=5&max_price=1500/);
    await expect(page.getByRole('heading', { name: mockEquipment[8].title })).toBeVisible();
    await expect(page.getByRole('link', { name: /^Подробнее/ })).toHaveCount(1);

    await trigger.click();
    await expect(dialog.getByLabel('Цена до, ₽')).toHaveValue('1500');
    await dialog.getByRole('button', { name: 'Сбросить фильтры' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('searchbox')).toHaveValue('генератор');
    await expect(page.getByRole('link', { name: /^Подробнее/ })).toHaveCount(2);
    await expect(page).not.toHaveURL(/category_id|max_price/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});

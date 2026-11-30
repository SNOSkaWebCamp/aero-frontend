export interface CatalogFilters {
  categories: string[];
  minPrice: string;
  maxPrice: string;
  from: string;
  to: string;
}

export const emptyFilters: CatalogFilters = { categories: [], minPrice: '', maxPrice: '', from: '', to: '' };

function isPrice(value: string) {
  return value === '' || /^\d{1,8}(\.\d{1,2})?$/.test(value);
}

function priceError({ minPrice, maxPrice }: CatalogFilters) {
  if (!isPrice(minPrice) || !isPrice(maxPrice)) return 'Укажите цену от 0 с точностью до копеек.';
  if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
    return 'Минимальная цена должна быть не выше максимальной.';
  }
}

export function localToday() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

function dateTime(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value) ? date.getTime() : NaN;
}

function periodError({ from, to }: CatalogFilters) {
  if (!from && !to) return;
  if (!Number.isFinite(dateTime(from)) || !Number.isFinite(dateTime(to))) return 'Укажите обе даты.';
  if (from < localToday()) return 'Начало периода должно быть сегодня или позже.';
  if (to < from) return 'Дата окончания должна быть не раньше даты начала.';
  if ((dateTime(to) - dateTime(from)) / 86_400_000 >= 14) return 'Выберите период до 14 дней включительно.';
}

export function validateFilters(filters: CatalogFilters) {
  return { price: priceError(filters), period: periodError(filters) };
}

export function readFilters(params: URLSearchParams): CatalogFilters {
  const filters = {
    categories: [...new Set(params.getAll('category_id').filter((id) => /^\d+$/.test(id) && Number.isSafeInteger(Number(id))))].sort(),
    minPrice: params.get('min_price') ?? '',
    maxPrice: params.get('max_price') ?? '',
    from: params.get('start_date') ?? '',
    to: params.get('end_date') ?? '',
  };
  const errors = validateFilters(filters);
  return {
    ...filters,
    ...(errors.price && { minPrice: '', maxPrice: '' }),
    ...(errors.period && { from: '', to: '' }),
  };
}

export function filterParams(filters: CatalogFilters) {
  const params = new URLSearchParams();
  for (const id of [...filters.categories].sort()) params.append('category_id', id);
  if (filters.minPrice) params.set('min_price', filters.minPrice);
  if (filters.maxPrice) params.set('max_price', filters.maxPrice);
  if (filters.from && filters.to) {
    params.set('start_date', filters.from);
    params.set('end_date', filters.to);
  }
  return params;
}

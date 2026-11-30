import { useId, useState, type FormEvent } from 'react';
import type { useCatalog } from '../../hooks/useCatalog';
import { localToday } from '../../dates';
import { emptyFilters, validateFilters, type CatalogFilters } from '../../pages/Catalog/catalogFilters';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

interface FilterPanelProps {
  applied: CatalogFilters;
  categories: ReturnType<typeof useCatalog>['categories'];
  onApply: (filters: CatalogFilters) => void;
  onReset: () => void;
}

export function FilterPanel({ applied, categories, onApply, onReset }: FilterPanelProps) {
  const [draft, setDraft] = useState(applied);
  const [submitted, setSubmitted] = useState(false);
  const errors: Partial<ReturnType<typeof validateFilters>> = submitted ? validateFilters(draft) : {};
  const priceErrorId = useId();
  const periodErrorId = useId();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    const { price, period } = validateFilters(draft);
    if (!price && !period) onApply(draft);
  }

  return (
    <form className="grid gap-6 text-sm" noValidate onSubmit={submit}>
      <fieldset className="min-w-0">
        <legend className="mb-2 text-base font-semibold">Категория</legend>
        {categories.status === 'loading' && <p role="status" className="text-muted-foreground">Загружаем категории…</p>}
        {categories.status === 'error' && (
          <>
            <p role="alert" className="text-destructive">Не удалось загрузить категории.</p>
            <Button variant="ghost" className="text-destructive" onClick={categories.retry}>Повторить загрузку категорий</Button>
          </>
        )}
        {categories.status === 'ready' && categories.data.length === 0 && (
          <p className="text-muted-foreground">Категорий пока нет.</p>
        )}
        {categories.status === 'ready' && categories.data.map(({ id, name }) => {
          const value = String(id);
          const checked = draft.categories.includes(value);
          return (
            <label key={id} className="flex min-h-9 cursor-pointer items-center gap-2.5 wrap-anywhere">
              <input
                type="checkbox"
                className="size-4 shrink-0 accent-primary"
                checked={checked}
                onChange={(event) => setDraft({
                  ...draft,
                  categories: event.target.checked
                    ? [...draft.categories, value]
                    : draft.categories.filter((category) => category !== value),
                })}
              />
              {name}
            </label>
          );
        })}
      </fieldset>

      <fieldset className="min-w-0">
        <legend className="mb-3 text-base font-semibold">Цена за день</legend>
        <div className="grid grid-cols-2 gap-3">
          <Input
            aria-label="Цена от, ₽" placeholder="От, ₽" type="number" min="0" step="0.01"
            aria-invalid={Boolean(errors.price)} aria-describedby={errors.price ? priceErrorId : undefined}
            value={draft.minPrice} onChange={(event) => setDraft({ ...draft, minPrice: event.target.value })}
          />
          <Input
            aria-label="Цена до, ₽" placeholder="До, ₽" type="number" min="0" step="0.01"
            aria-invalid={Boolean(errors.price)} aria-describedby={errors.price ? priceErrorId : undefined}
            value={draft.maxPrice} onChange={(event) => setDraft({ ...draft, maxPrice: event.target.value })}
          />
        </div>
        {errors.price && <p className="mt-2 text-destructive" id={priceErrorId} role="alert">{errors.price}</p>}
      </fieldset>

      <fieldset className="grid min-w-0 gap-3">
        <legend className="mb-3 text-base font-semibold">Доступность</legend>
        <label className="grid gap-1.5">
          Дата начала
          <Input
            type="date" min={localToday()} value={draft.from}
            aria-invalid={Boolean(errors.period)} aria-describedby={errors.period ? periodErrorId : undefined}
            onChange={(event) => setDraft({ ...draft, from: event.target.value })}
          />
        </label>
        <label className="grid gap-1.5">
          Дата окончания
          <Input
            type="date" min={draft.from || localToday()} value={draft.to}
            aria-invalid={Boolean(errors.period)} aria-describedby={errors.period ? periodErrorId : undefined}
            onChange={(event) => setDraft({ ...draft, to: event.target.value })}
          />
        </label>
        {errors.period && <p className="text-destructive" id={periodErrorId} role="alert">{errors.period}</p>}
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 lg:flex-col lg:items-start">
        <Button
          variant="ghost" className="text-destructive"
          onClick={() => { setDraft(emptyFilters); setSubmitted(false); onReset(); }}
        >
          Сбросить фильтры
        </Button>
        <Button type="submit">Применить</Button>
      </div>
    </form>
  );
}

import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { paths } from '../../routes';

export function PlaceholderPage({
  title,
  description = 'Страница подготовлена в каркасе проекта.',
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <section className="mx-auto max-w-[1200px] wrap-anywhere">
      <h1 className="mb-3 text-[2em] font-bold">{title}</h1>
      <p className="my-4 text-muted-foreground">{description}</p>
      {children ?? <Link to={paths.catalog}>В каталог</Link>}
    </section>
  );
}

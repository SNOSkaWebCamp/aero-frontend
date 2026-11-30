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
    <section className="placeholder-page">
      <h1>{title}</h1>
      <p>{description}</p>
      {children ?? <Link to={paths.catalog}>В каталог</Link>}
    </section>
  );
}

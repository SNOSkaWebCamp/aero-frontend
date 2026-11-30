import { Link } from 'react-router-dom';
import { PlaceholderPage } from '../../components/layout/PlaceholderPage';

export function Catalog() {
  return (
    <PlaceholderPage title="Аренда оборудования" description="Каталог AERO">
      <Link to="/equipment/demo">Открыть пример карточки</Link>
    </PlaceholderPage>
  );
}

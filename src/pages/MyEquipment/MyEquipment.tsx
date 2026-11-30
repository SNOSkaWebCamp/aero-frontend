import { Link } from 'react-router-dom';
import { PlaceholderPage } from '../../components/layout/PlaceholderPage';
import { paths } from '../../routes';

const titles = {
  list: 'Мои объявления',
  create: 'Добавить объявление',
  edit: 'Редактировать объявление',
};

export function MyEquipment({ action = 'list' }: { action?: keyof typeof titles }) {
  return (
    <PlaceholderPage title={titles[action]}>
      {action === 'list' ? (
        <Link to={paths.newEquipment}>Добавить объявление</Link>
      ) : (
        <Link to={paths.ownerEquipment}>Мои объявления</Link>
      )}
    </PlaceholderPage>
  );
}

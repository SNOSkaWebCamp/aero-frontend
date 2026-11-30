import { Link } from 'react-router-dom';
import type { UserRole } from '../../api/types';
import { PlaceholderPage } from '../../components/layout/PlaceholderPage';
import { paths } from '../../routes';

export function Dashboard({ role }: { role: UserRole }) {
  return (
    <PlaceholderPage title={role === 'owner' ? 'Входящие заявки' : 'Мои заявки'}>
      {role === 'owner' && <Link to={paths.ownerEquipment}>Мои объявления</Link>}
    </PlaceholderPage>
  );
}

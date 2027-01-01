import { Link, NavLink } from 'react-router';

import styles from '@/components/ui/tabs.module.css';
import type { EntityFrame as Frame } from '@/types/entities';

export function EntityFrame({
  entity,
  id,
  directory = entity.path,
}: {
  entity: Pick<Frame, 'path' | 'label' | 'plural' | 'navigation'>;
  id: number | null;
  directory?: string;
}) {
  return (
    <nav className={styles.tabs} aria-label={entity.label}>
      <Link to={directory}>All {entity.plural}</Link>
      {id !== null && (
        <>
          <NavLink to={`${entity.path}/${id}`} end>
            Details
          </NavLink>
          <NavLink to={`${entity.path}/${id}/edit`}>Edit</NavLink>
          <NavLink to={`${entity.path}/${id}/revisions`} end>
            History
          </NavLink>
          {entity.navigation?.(id)}
        </>
      )}
    </nav>
  );
}

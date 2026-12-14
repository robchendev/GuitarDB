import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { useAuth } from '@/lib/auth';

import { getMyGuitaristLinkQueryOptions } from '../api/get-guitarist-links';
import { useManageGuitaristLink } from '../api/manage-guitarist-link';
import styles from './account-settings.module.css';

export function GuitaristLinkSettings() {
  const { user } = useAuth();
  const query = useQuery(getMyGuitaristLinkQueryOptions(user?.id ?? null));
  const update = useManageGuitaristLink();
  const link = query.data?.link;
  return (
    <section className={styles.section}>
      <h2>Guitarist account link</h2>
      {link ? (
        <>
          <p>
            Your account is linked to{' '}
            <Link to={`/guitarists/${link.guitaristId}`}>{link.name}</Link>.
          </p>
          <label>
            <input
              type="checkbox"
              checked={link.showUsername}
              disabled={update.isPending}
              onChange={(event) =>
                update.mutate({
                  action: 'visibility',
                  showUsername: event.target.checked,
                })
              }
            />{' '}
            Show my username on this Guitarist's page
          </label>
          <p>
            When disabled, no public page indicates that the Guitarist is linked
            to an account.
          </p>
        </>
      ) : (
        query.isSuccess && <p>No Guitarist account link.</p>
      )}
      <p>
        <Link to="/settings/guitarist-link">
          Request a Guitarist account link
        </Link>
      </p>
      {query.isError && (
        <ErrorPanel error={query.error} retry={() => void query.refetch()} />
      )}
      {update.isError && <ErrorPanel error={update.error} />}
    </section>
  );
}

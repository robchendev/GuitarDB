import { useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { DirectorySearch } from '@/components/ui/form/directory-search';
import { usePagination } from '@/hooks/use-pagination';
import { useAuth } from '@/lib/auth';
import type {
  EntityDefinition,
  EntityDiff,
  EntityRecord,
  EntityRevision,
} from '@/types/entities';

import { EntityDirectoryView } from './entity-directory-view';
import { QueryFeedback } from './query-feedback';

export function EntityDirectoryPage<
  T extends EntityRecord,
  R extends EntityRevision,
  D extends EntityDiff,
  DirectoryRecord extends EntityRecord = T,
>({
  entity,
  management,
  filters,
}: {
  entity: EntityDefinition<T, R, D, DirectoryRecord>;
  management?: {
    dialog: (record: DirectoryRecord, close: () => void) => ReactNode;
  };
  filters?: ReactNode;
}) {
  const [selected, setSelected] = useState<DirectoryRecord | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();
  const pagination = usePagination();
  const location = useLocation();
  const params = {
    page: pagination.page,
    pageSize: pagination.pageSize,
    name: pagination.search.get('n') ?? '',
  };
  const valid = params.name.length <= 100;
  const result = entity.useDirectory(params, valid, !management);
  return (
    <>
      <EntityDirectoryView
        entity={entity}
        items={management || valid ? result.data?.items : undefined}
        {...(management
          ? { onSelect: setSelected, onPageSize: pagination.setPageSize }
          : {})}
        action={
          !management &&
          user && (
            <button
              type="button"
              onClick={() => void navigate(`${entity.path}/create`)}
            >
              Add {entity.label}
            </button>
          )
        }
        search={
          <>
            <DirectorySearch
              key={location.search}
              label={entity.fieldLabels.name}
              initial={params.name}
              maxLength={100}
              variant="directory"
              onSearch={(name) =>
                filters
                  ? pagination.update({ n: name }, true)
                  : pagination.setFilter('n', name)
              }
            />
            {filters}
          </>
        }
        page={params.page}
        pageSize={params.pageSize}
        pagination={result.data?.pagination}
        loading={result.isFetching}
        onPage={pagination.setPage}
        feedback={
          <>
            {!valid && (
              <ErrorPanel
                error={
                  new Error(
                    `${entity.fieldLabels.name} cannot be more than 100 characters long.${management ? '' : ' Correct the search to continue.'}`,
                  )
                }
              />
            )}
            <QueryFeedback
              query={result}
              {...(management
                ? { loading: `Loading ${entity.plural.toLowerCase()}...` }
                : {})}
            />
          </>
        }
        emptyMessage={`No ${entity.plural.toLowerCase()} found${management || params.name ? ' for your search!' : '.'}`}
      />
      {selected && management?.dialog(selected, () => setSelected(null))}
    </>
  );
}

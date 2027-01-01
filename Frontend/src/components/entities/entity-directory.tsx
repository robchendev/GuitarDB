import { useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { DirectorySearch } from '@/components/ui/form/directory-search';
import { usePagination } from '@/hooks/use-pagination';
import { useAuth } from '@/lib/auth';
import {
  readFilterTree,
  serializeFilterTree,
} from '@/lib/entities/filter-tree';
import type { FilterGroup, FilterTreeConfig } from '@/types/entity-filters';
import type {
  EntityDefinition,
  EntityDiff,
  EntityManagement,
  EntityRecord,
  EntityRevision,
} from '@/types/entities';

import { DeleteEntityDialog } from './delete-entity-dialog';
import { EntityDirectoryView } from './entity-directory-view';
import { FilterTreeSearch } from './filter-tree-search';
import { QueryFeedback } from './query-feedback';

export function EntityDirectoryPage<
  T extends EntityRecord,
  R extends EntityRevision,
  D extends EntityDiff,
  DirectoryRecord extends EntityRecord = T,
>({
  entity,
  management,
  toolbar,
  filterConfig,
}: {
  entity: EntityDefinition<T, R, D, DirectoryRecord>;
  management?: EntityManagement;
  toolbar?: ReactNode;
  filterConfig?: FilterTreeConfig;
}) {
  const [selected, setSelected] = useState<DirectoryRecord | null>(null);
  const [filterReset, setFilterReset] = useState(0);
  const { user } = useAuth();
  const navigate = useNavigate();
  const pagination = usePagination();
  const location = useLocation();
  const fields = !management ? filterConfig?.root.fields : undefined;
  const filterSource = JSON.stringify([
    entity.path,
    pagination.search.getAll('filters'),
  ]);
  const [draft, setDraft] = useState<{
    source: string;
    group?: FilterGroup;
    error?: string | null;
    rejected?: boolean;
  }>({ source: filterSource });
  if (draft.source !== filterSource) {
    if (draft.error) setFilterReset((current) => current + 1);
    setDraft({ source: filterSource });
  }
  const draftGroup = draft.source === filterSource ? draft.group : undefined;
  const draftError = draft.source === filterSource ? draft.error : undefined;
  const rejectedDraft = Boolean(draftError && draft.rejected);
  const filterState =
    fields &&
    readFilterTree(
      pagination.search,
      fields,
      entity.plural.toLowerCase(),
      filterConfig?.root,
      filterConfig?.contexts,
    );
  const filterGroup =
    filterState && 'group' in filterState ? filterState.group : undefined;
  const params = {
    page: pagination.page,
    pageSize: pagination.pageSize,
    name: pagination.search.get('n') ?? '',
    ...(filterGroup && { filters: filterGroup }),
  };
  const maximumNameLength = entity.nameMaxLength ?? 100;
  const validName = params.name.length <= maximumNameLength;
  const valid = validName && (!filterState || 'group' in filterState);
  const accepted = valid && !rejectedDraft;
  const result = entity.useDirectory(params, valid, !management);
  function submitSearch(
    name: string,
    group: FilterGroup | undefined,
    error: string | null | undefined,
    source: URLSearchParams,
  ) {
    if (error) {
      setDraft((current) => ({ ...current, rejected: true }));
      return;
    }
    return fields
      ? pagination.update(
          {
            n: name,
            ...(group && { filters: serializeFilterTree(group) }),
          },
          true,
          source,
        )
      : pagination.setFilter('n', name);
  }
  return (
    <>
      <EntityDirectoryView
        entity={entity}
        toolbar={toolbar}
        items={management || accepted ? result.data?.items : undefined}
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
              key={fields ? params.name : location.search}
              label={entity.fieldLabels.name}
              initial={params.name}
              maxLength={maximumNameLength}
              variant="directory"
              onSearch={(name) =>
                submitSearch(name, draftGroup, draftError, pagination.search)
              }
              {...(fields
                ? {
                    onReset: () => {
                      setDraft({ source: filterSource });
                      setFilterReset((current) => current + 1);
                      submitSearch(
                        '',
                        { operator: 'and', items: [] },
                        null,
                        new URLSearchParams(),
                      );
                    },
                  }
                : {})}
            />
            {filterConfig && filterState && (
              <FilterTreeSearch
                key={filterReset}
                state={draftGroup ? { group: draftGroup } : filterState}
                config={filterConfig}
                label={`${entity.label} filters`}
                onChange={(group, error) =>
                  setDraft((current) => ({
                    source: filterSource,
                    group,
                    error,
                    rejected: Boolean(
                      current.source === filterSource &&
                        current.rejected &&
                        error,
                    ),
                  }))
                }
              />
            )}
          </>
        }
        page={params.page}
        pageSize={params.pageSize}
        pagination={result.data?.pagination}
        loading={result.isFetching}
        onPage={pagination.setPage}
        feedback={
          <>
            {rejectedDraft && draftError && (
              <ErrorPanel error={new Error(draftError)} />
            )}
            {!validName && (
              <ErrorPanel
                error={
                  new Error(
                    `${entity.fieldLabels.name} cannot be more than ${maximumNameLength} characters long.${management ? '' : ' Correct the search to continue.'}`,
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
      {selected && management && (
        <DeleteEntityDialog
          entity={entity}
          record={selected}
          useDelete={management.useDelete}
          close={() => setSelected(null)}
        />
      )}
    </>
  );
}

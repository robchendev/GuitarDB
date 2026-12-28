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
import type {
  FilterGroup,
  FilterContext,
  FilterContexts,
} from '@/types/entity-filters';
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
  context,
  contexts,
}: {
  entity: EntityDefinition<T, R, D, DirectoryRecord>;
  management?: EntityManagement;
  toolbar?: ReactNode;
  context?: FilterContext;
  contexts?: FilterContexts;
}) {
  const [selected, setSelected] = useState<DirectoryRecord | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();
  const pagination = usePagination();
  const location = useLocation();
  const fields = !management ? entity.filterFields : undefined;
  const filterSource = JSON.stringify([
    entity.path,
    pagination.search.getAll('filters'),
  ]);
  const [draft, setDraft] = useState<{
    source: string;
    group?: FilterGroup;
  }>({ source: filterSource });
  if (draft.source !== filterSource) setDraft({ source: filterSource });
  const draftGroup = draft.source === filterSource ? draft.group : undefined;
  const filterState =
    fields &&
    readFilterTree(
      pagination.search,
      fields,
      entity.plural.toLowerCase(),
      context,
      contexts,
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
  const result = entity.useDirectory(params, valid, !management);
  return (
    <>
      <EntityDirectoryView
        entity={entity}
        toolbar={toolbar}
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
              key={fields ? params.name : location.search}
              label={entity.fieldLabels.name}
              initial={params.name}
              maxLength={maximumNameLength}
              variant="directory"
              onSearch={(name) =>
                fields
                  ? pagination.update(
                      {
                        n: name,
                        ...(draftGroup && {
                          filters: serializeFilterTree(draftGroup),
                        }),
                      },
                      true,
                    )
                  : pagination.setFilter('n', name)
              }
              {...(fields
                ? { onReset: () => pagination.update({ n: '' }, true) }
                : {})}
            />
            {fields && filterState && (
              <FilterTreeSearch
                state={draftGroup ? { group: draftGroup } : filterState}
                fields={fields}
                {...(context ? { context } : {})}
                {...(contexts ? { contexts } : {})}
                {...(entity.filterCategories
                  ? { categories: entity.filterCategories }
                  : {})}
                label={`${entity.label} filters`}
                onChange={(group) => setDraft({ source: filterSource, group })}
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

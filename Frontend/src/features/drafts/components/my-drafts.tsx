import { useQuery } from '@tanstack/react-query';
import { useLayoutEffect, useRef, useState } from 'react';

import { RevisionLink } from '@/components/entities/revision-link';
import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { EntityDirectory } from '@/components/ui/directory/entity-directory';
import { usePagination } from '@/hooks/use-pagination';
import type { CatalogRevision } from '@/types/revisions';
import { readableDate } from '@/utils/dates';

import { getDraftsQueryOptions } from '../api/get-drafts';
import { useDiscardDraft } from '../api/discard-draft';
import styles from './my-drafts.module.css';

export function MyDrafts() {
  const pagination = usePagination();
  const params = { page: pagination.page, pageSize: pagination.pageSize };
  const drafts = useQuery(getDraftsQueryOptions(params));
  const [selected, setSelected] = useState<CatalogRevision | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const discard = useDiscardDraft();
  useLayoutEffect(() => {
    if (selected) dialog.current?.showModal();
    else dialog.current?.close();
  }, [selected]);
  return (
    <>
      <EntityDirectory
        title="My drafts"
        search={
          <p>
            Private unfinished work. Only you can access these drafts; saving
            does not submit or publish them.
          </p>
        }
        page={pagination.page}
        pageSize={pagination.pageSize}
        pagination={drafts.isError ? undefined : drafts.data?.pagination}
        onPage={pagination.setPage}
        loading={drafts.isFetching}
        itemCount={drafts.isError ? undefined : drafts.data?.items.length}
        tableClassName={styles.table}
        emptyMessage="No saved drafts."
        feedback={
          drafts.isError && (
            <ErrorPanel
              error={drafts.error}
              retry={() => {
                void drafts.refetch();
              }}
            />
          )
        }
        headings={
          <>
            {['Resume', 'Type', 'Entry', 'Last saved', 'Actions'].map(
              (label) => (
                <th scope="col" key={label}>
                  {label}
                </th>
              ),
            )}
          </>
        }
      >
        {drafts.data?.items.map((draft) => (
          <tr key={draft.id}>
            <td>
              <RevisionLink revision={draft} edit />
            </td>
            <td>{draft.entityType}</td>
            <td>
              {draft.entityName.trim() ||
                `Untitled ${draft.entityType.toLowerCase()} draft`}
            </td>
            <td>{readableDate(draft.updatedAt ?? draft.createdAt)}</td>
            <td>
              <button
                type="button"
                className={actions.secondary}
                onClick={() => {
                  discard.reset();
                  setSelected(draft);
                }}
              >
                Discard draft r{draft.id}
              </button>
            </td>
          </tr>
        ))}
      </EntityDirectory>
      <dialog
        ref={dialog}
        aria-label="Discard private draft"
        onCancel={(event) => {
          event.preventDefault();
          if (!discard.isPending) setSelected(null);
        }}
      >
        <h2>Discard draft?</h2>
        <p>
          This permanently removes this saved draft. Public catalog content is
          not changed.
        </p>
        {discard.isError && (
          <>
            <ErrorPanel error={discard.error} />
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                discard.reset();
                void drafts.refetch();
              }}
            >
              Reload drafts
            </button>
          </>
        )}
        <div className={actions.bottomRow}>
          <button
            type="button"
            disabled={discard.isPending}
            onClick={() => setSelected(null)}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={discard.isPending || !selected}
            onClick={() => {
              if (selected)
                discard.mutate(selected, {
                  onSuccess: () => setSelected(null),
                });
            }}
          >
            Confirm discard
          </button>
        </div>
      </dialog>
    </>
  );
}

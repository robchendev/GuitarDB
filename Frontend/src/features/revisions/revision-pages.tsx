import { useQuery } from '@tanstack/react-query';
import { Link, Navigate, useParams } from 'react-router';
import { diffWords } from 'diff';
import { ErrorPanel } from '../../components/feedback';
import { PaginationControls } from '../../components/pagination-controls';
import { readableDate } from '../../lib/dates';
import { routeId } from '../../lib/pagination';
import { usePagination } from '../../lib/use-pagination';
import { useAuth } from '../auth/use-auth';
import { GuitarTabs } from '../catalog/guitar-tabs';
import {
  guitarDiffOptions,
  guitarHistoryOptions,
  guitarRevisionOptions,
} from './queries';
import { revisionPath } from './models';

function DiffText({
  before,
  after,
  newer,
  multiline = false,
}: {
  before: string | null;
  after: string | null;
  newer: boolean;
  multiline?: boolean;
}) {
  const oldLines = multiline ? (before ?? '').split(/\r?\n/) : [before ?? ''];
  const newLines = multiline ? (after ?? '').split(/\r?\n/) : [after ?? ''];
  return (
    <div className="multiline">
      {Array.from(
        { length: Math.max(oldLines.length, newLines.length) },
        (_, line) => (
          <p key={line}>
            {diffWords(oldLines[line] ?? '', newLines[line] ?? '').map(
              (part, index) => {
                if ((newer && part.removed) || (!newer && part.added))
                  return null;
                return (
                  <span
                    key={index}
                    className={
                      part.added
                        ? 'added'
                        : part.removed
                          ? 'removed'
                          : undefined
                    }
                  >
                    {part.value}
                  </span>
                );
              },
            )}
          </p>
        ),
      )}
    </div>
  );
}

function Paragraphs({ value }: { value: string | null | undefined }) {
  return (
    <div className="multiline">
      {value
        ?.split(/\r?\n/)
        .filter((text) => text.trim())
        .map((text, index) => (
          <p key={index}>{text}</p>
        ))}
    </div>
  );
}

export function GuitarRevisionPage() {
  const params = useParams();
  const firstId = routeId(params.revisionId1);
  const entityId = routeId(params.id);
  const secondId =
    params.revisionId2 === undefined ? undefined : routeId(params.revisionId2);
  const { user } = useAuth();
  const first = useQuery(guitarRevisionOptions(firstId));
  const comparisonId =
    secondId === undefined ? (first.data?.parentRevisionId ?? null) : secondId;
  const second = useQuery(guitarRevisionOptions(comparisonId));
  const diff = useQuery(
    guitarDiffOptions(first.data?.guitarId ?? null, firstId, comparisonId),
  );
  const invalid =
    firstId === null ||
    (params.id !== 'new' && entityId === null) ||
    secondId === null;
  if (invalid)
    return <ErrorPanel error={new Error('Invalid guitar or revision ID.')} />;
  if (first.isPending) return <p role="status">Loading revision...</p>;
  if (first.isError)
    return (
      <ErrorPanel
        error={first.error}
        retry={() => {
          void first.refetch();
        }}
      />
    );
  const snapshot = first.data;
  if (params.id === 'new' && snapshot.guitarId !== null)
    return <Navigate replace to={revisionPath(snapshot)} />;
  if (params.id !== 'new' && entityId !== snapshot.guitarId)
    return (
      <ErrorPanel
        error={new Error('This revision does not belong to this guitar.')}
      />
    );
  if (comparisonId !== null && snapshot.guitarId === null)
    return (
      <ErrorPanel
        error={
          new Error(
            'Initial uncommitted revisions cannot be compared to another guitar revision.',
          )
        }
      />
    );
  const compared = comparisonId !== null;
  const older =
    compared && diff.data?.changes.id.old === snapshot.id
      ? snapshot
      : second.data;
  const newer =
    compared && diff.data?.changes.id.new === second.data?.id
      ? second.data
      : snapshot;
  const editable =
    newer?.createdById === user?.id &&
    ['Draft', 'Pending'].includes(newer?.status ?? '');
  const changes = diff.data?.changes;
  const oldValue = older ?? null;
  const textRows = [
    {
      label: 'Name',
      before: oldValue?.name ?? null,
      after: newer?.name ?? '',
      changed: Boolean(changes?.name),
    },
    {
      label: 'Description',
      before: oldValue?.description ?? null,
      after: newer?.description ?? null,
      changed: Boolean(changes?.description),
      multiline: true,
    },
    {
      label: 'Luthier',
      before: oldValue?.luthier?.name ?? null,
      after: newer?.luthier?.name ?? null,
      changed: Boolean(changes?.luthier),
    },
  ];
  return (
    <>
      <GuitarTabs id={snapshot.guitarId} />
      <h2>Guitar Revision (ID: {snapshot.guitarId ?? 'pending'})</h2>
      {compared && (diff.isPending || second.isPending) && (
        <p role="status">Loading comparison...</p>
      )}
      {diff.isError && (
        <ErrorPanel
          error={diff.error}
          retry={() => {
            void diff.refetch();
          }}
        />
      )}
      {second.isError && (
        <ErrorPanel
          error={second.error}
          retry={() => {
            void second.refetch();
          }}
        />
      )}
      {(!compared || (diff.isSuccess && second.isSuccess)) && (
        <div className="table-scroll">
          <table className="revision-diff" aria-label="Guitar revision">
            <thead>
              <tr>
                <th scope="col">Guitar ID: {snapshot.guitarId ?? 'pending'}</th>
                <th scope="col">
                  {older
                    ? `Old (Version ${older.version ?? 'pending'})`
                    : "Old (Doesn't exist)"}
                </th>
                <th scope="col">
                  New (Version {newer?.version ?? 'pending'})
                  {editable && newer && (
                    <>
                      {' '}
                      <Link to={`${revisionPath(newer)}/edit`}>
                        Edit This Revision
                      </Link>
                    </>
                  )}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Revision ID</th>
                <td>{older?.id}</td>
                <td>{newer?.id}</td>
              </tr>
              <tr>
                <th scope="row">Version</th>
                <td>{older ? (older.version ?? 'pending') : ''}</td>
                <td>{newer?.version ?? 'pending'}</td>
              </tr>
              <tr>
                <th scope="row">Author</th>
                <td>
                  {older?.createdBy && (
                    <Link to={`/users/${encodeURIComponent(older.createdBy)}`}>
                      @{older.createdBy}
                    </Link>
                  )}
                </td>
                <td>
                  {newer?.createdBy && (
                    <Link to={`/users/${encodeURIComponent(newer.createdBy)}`}>
                      @{newer.createdBy}
                    </Link>
                  )}
                </td>
              </tr>
              <tr>
                <th scope="row">Date</th>
                <td>{older && readableDate(older.createdAt)}</td>
                <td>{newer && readableDate(newer.createdAt)}</td>
              </tr>
              <tr>
                <th scope="row">Comment</th>
                <td>
                  <Paragraphs value={older?.comment} />
                </td>
                <td>
                  <Paragraphs value={newer?.comment} />
                </td>
              </tr>
              {textRows
                .filter((row) =>
                  compared
                    ? row.changed
                    : row.label !== 'Luthier' && row.after !== null,
                )
                .map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    <td>
                      <DiffText
                        before={row.before}
                        after={row.after}
                        newer={false}
                        multiline={row.multiline ?? false}
                      />
                    </td>
                    <td>
                      <DiffText
                        before={row.before}
                        after={row.after}
                        newer
                        multiline={row.multiline ?? false}
                      />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function GuitarHistory() {
  const { id } = useParams();
  const guitarId = routeId(id);
  const pagination = usePagination();
  const result = useQuery(
    guitarHistoryOptions(guitarId, {
      page: pagination.page,
      pageSize: pagination.pageSize,
    }),
  );
  if (guitarId === null)
    return <ErrorPanel error={new Error('Invalid guitar ID.')} />;
  return (
    <>
      <GuitarTabs id={guitarId} />
      <h2>
        Revision History{result.data ? ` for Guitar "${result.data.name}"` : ''}
      </h2>
      <PaginationControls
        page={pagination.page}
        pageSize={pagination.pageSize}
        pagination={result.data?.pagination}
        loading={result.isFetching}
        onPage={pagination.setPage}
      />
      {result.isFetching && <p role="status">Loading history...</p>}
      {result.isError && (
        <ErrorPanel
          error={result.error}
          retry={() => {
            void result.refetch();
          }}
        />
      )}
      {result.data && (
        <div className="table-scroll">
          <table className="history-table guitar-history">
            <thead>
              <tr>
                <th scope="col">Version</th>
                <th scope="col">Metadata</th>
                <th scope="col">Date</th>
                <th scope="col">Author</th>
                <th scope="col">Comment</th>
              </tr>
            </thead>
            <tbody>
              {result.data.items.map((revision) => (
                <tr key={revision.id}>
                  <td>
                    {revision.version ? `v${revision.version}` : 'pending'}
                  </td>
                  <td>
                    <Link
                      to={`${revisionPath({ guitarId, id: revision.id })}${revision.parentRevisionId ? `/${revision.parentRevisionId}` : ''}`}
                    >
                      r{revision.id}
                    </Link>
                  </td>
                  <td>
                    {readableDate(revision.updatedAt ?? revision.createdAt)}
                  </td>
                  <td>
                    {revision.createdBy ? (
                      <Link
                        to={`/users/${encodeURIComponent(revision.createdBy)}`}
                      >
                        @{revision.createdBy}
                      </Link>
                    ) : (
                      'anonymous'
                    )}
                  </td>
                  <td>{revision.comment}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!result.data.items.length && <p>No guitar revisions found!</p>}
        </div>
      )}
    </>
  );
}

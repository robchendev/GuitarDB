import { useQuery } from '@tanstack/react-query';
import { Link, Navigate, useParams } from 'react-router';
import { diffWords } from 'diff';
import { ErrorPanel } from '../../components/feedback';
import { LegacyLink } from '../../components/legacy-link';
import { PaginationControls } from '../../components/pagination-controls';
import { readableDate } from '../../lib/dates';
import { routeId } from '../../lib/pagination';
import { usePagination } from '../../lib/use-pagination';
import { useAuth } from '../auth/use-auth';
import {
  guitarDiffOptions,
  guitarHistoryOptions,
  guitarRevisionOptions,
} from './queries';
import { revisionPath } from './models';
import type { GuitarRevision } from './models';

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

function Snapshot({ snapshot }: { snapshot: GuitarRevision }) {
  return (
    <section className="revision-snapshot">
      <h2>
        Snapshot r{snapshot.id}: {snapshot.name}
      </h2>
      <p>
        Status: {snapshot.status} · Version: {snapshot.version ?? 'pending'} ·
        Parent:{' '}
        {snapshot.parentRevisionId ? `r${snapshot.parentRevisionId}` : 'None'}
      </p>
      <p>Luthier: {snapshot.luthier?.name ?? 'None'}</p>
      <p>Country: {snapshot.country?.name ?? 'None'}</p>
      <div className="description">
        {snapshot.description?.split(/\r?\n/).map((text, index) => (
          <p key={index}>{text}</p>
        ))}
      </div>
    </section>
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
    {
      label: 'Country',
      before: oldValue?.country?.name ?? null,
      after: newer?.country?.name ?? null,
      changed: Boolean(changes?.country),
    },
  ];
  return (
    <>
      <nav className="tabs" aria-label="Guitar">
        <Link to="/guitars">All Guitars</Link>
        {snapshot.guitarId !== null && (
          <>
            <Link to={`/guitars/${snapshot.guitarId}`}>Details</Link>
            <Link to={`/guitars/${snapshot.guitarId}/revisions`}>History</Link>
          </>
        )}
      </nav>
      <h1>Guitar Revision r{snapshot.id}</h1>
      {editable && newer && (
        <Link to={`${revisionPath(newer)}/edit`}>Edit This Revision</Link>
      )}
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
          <table className="revision-diff">
            <caption>
              {compared
                ? `Comparison r${older?.id} → r${newer?.id}`
                : 'Initial revision'}
            </caption>
            <thead>
              <tr>
                <th scope="col">Attribute</th>
                <th scope="col">
                  {older
                    ? `Old (Version ${older.version ?? 'pending'})`
                    : "Old (Doesn't exist)"}
                </th>
                <th scope="col">New (Version {newer?.version ?? 'pending'})</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Revision ID</th>
                <td>{older?.id}</td>
                <td>{newer?.id}</td>
              </tr>
              <tr>
                <th scope="row">Status</th>
                <td>{older?.status}</td>
                <td>{newer?.status}</td>
              </tr>
              <tr>
                <th scope="row">Author</th>
                <td>
                  {older?.createdBy && (
                    <LegacyLink
                      to={`/users/${encodeURIComponent(older.createdBy)}`}
                    >
                      @{older.createdBy}
                    </LegacyLink>
                  )}
                </td>
                <td>
                  {newer?.createdBy && (
                    <LegacyLink
                      to={`/users/${encodeURIComponent(newer.createdBy)}`}
                    >
                      @{newer.createdBy}
                    </LegacyLink>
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
                <td className="preserve-lines">{older?.comment}</td>
                <td className="preserve-lines">{newer?.comment}</td>
              </tr>
              {textRows
                .filter((row) => !compared || row.changed)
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
      <Snapshot snapshot={snapshot} />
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
      <nav className="tabs" aria-label="Guitar">
        <Link to="/guitars">All Guitars</Link>
        <Link to={`/guitars/${guitarId}`}>Details</Link>
        <Link to={`/guitars/${guitarId}/edit`}>Edit</Link>
      </nav>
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
          <table className="history-table">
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
                      <LegacyLink
                        to={`/users/${encodeURIComponent(revision.createdBy)}`}
                      >
                        @{revision.createdBy}
                      </LegacyLink>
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

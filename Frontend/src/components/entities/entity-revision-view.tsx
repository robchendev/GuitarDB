import { diffWords } from 'diff';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import table from '@/components/ui/table/table.module.css';
import type {
  EntityDiff,
  EntityField,
  EntityFrame as Frame,
  EntityRevision,
} from '@/types/entities';
import { alignParagraphs } from '@/utils/align-paragraphs';
import { readableDate } from '@/utils/dates';

import { EntityFrame } from './entity-frame';
import styles from './entity-revision.module.css';

function DiffText({
  before,
  after,
  newer,
  multiline = false,
  customComparison = false,
}: {
  before: ReactNode;
  after: ReactNode;
  newer: boolean;
  multiline?: boolean;
  customComparison?: boolean;
}) {
  if (customComparison) return <>{(newer ? after : before) ?? '\u2014'}</>;
  if (typeof (newer ? after : before) === 'number')
    return (
      <span className={newer ? styles.added : styles.removed}>
        {newer ? after : before}
      </span>
    );

  if (
    (before != null && typeof before !== 'string') ||
    (after != null && typeof after !== 'string')
  ) {
    const value = newer ? after : before;
    return value == null ? (
      '\u2014'
    ) : (
      <div className={newer ? styles.added : styles.removed}>{value}</div>
    );
  }
  const lines = multiline
    ? alignParagraphs(before ?? '', after ?? '')
    : [[before ?? '', after ?? '']];
  return (
    <div className={styles.multiline}>
      {lines.map(([oldLine, newLine], line) => (
        <p key={line}>
          {diffWords(oldLine ?? '', newLine ?? '').map((part, index) => {
            if ((newer && part.removed) || (!newer && part.added)) return null;
            return (
              <span
                key={index}
                className={
                  part.added
                    ? styles.added
                    : part.removed
                      ? styles.removed
                      : undefined
                }
              >
                {part.value}
              </span>
            );
          })}
        </p>
      ))}
    </div>
  );
}

function Paragraphs({ value }: { value: ReactNode }) {
  if (typeof value !== 'string') return <>{value}</>;
  return (
    <div className={styles.multiline}>
      {value
        ?.split(/\r?\n/)
        .filter((text) => text.trim())
        .map((text, index) => (
          <p key={index}>{text}</p>
        ))}
    </div>
  );
}

export function EntityRevisionView<R extends EntityRevision>({
  entity,
  entityId,
  snapshot,
  older,
  newer,
  compared,
  changes,
  editable,
  revertible = false,
  ready,
  feedback,
}: {
  entity: Pick<
    Frame,
    | 'path'
    | 'label'
    | 'plural'
    | 'navigation'
    | 'showIds'
    | 'omitDescription'
    | 'fieldLabels'
  > & { revisionFields: EntityField<R>[] };
  entityId: number | null;
  snapshot: R;
  older: R | undefined;
  newer: R;
  compared: boolean;
  changes: EntityDiff['changes'] | undefined;
  editable: boolean;
  revertible?: boolean;
  ready: boolean;
  feedback?: ReactNode;
}) {
  const metadata: {
    label: string;
    value: (revision: EntityRevision) => ReactNode;
  }[] = [
    ...(entity.showIds === false
      ? []
      : [
          {
            label: 'Revision ID',
            value: (revision: EntityRevision) => revision.id,
          },
        ]),
    { label: 'Version', value: (revision) => revision.version },
    {
      label: 'Author',
      value: (revision) =>
        revision.createdBy ? (
          <Link to={`/users/${encodeURIComponent(revision.createdBy)}`}>
            @{revision.createdBy}
          </Link>
        ) : null,
    },
    { label: 'Date', value: (revision) => readableDate(revision.createdAt) },
    {
      label: 'Last recorded action',
      value: ({ updatedAt, updatedBy }) =>
        updatedAt || updatedBy ? (
          <>
            {updatedAt && readableDate(updatedAt)}
            {updatedAt && updatedBy && ' · '}
            {updatedBy && (
              <Link to={`/users/${encodeURIComponent(updatedBy)}`}>
                @{updatedBy}
              </Link>
            )}
          </>
        ) : null,
    },
    {
      label: entity.fieldLabels.comment,
      value: (revision) => <Paragraphs value={revision.comment} />,
    },
    ...(older?.isModerated || newer.isModerated
      ? [
          {
            label: 'Notes',
            value: (revision: EntityRevision) =>
              revision.isModerated ? 'This revision was moderated' : null,
          },
        ]
      : []),
  ];
  const fields: EntityField<R>[] = [
    {
      key: 'name',
      label: entity.fieldLabels.name,
      value: (revision) => revision.name,
    },
    ...(!entity.omitDescription
      ? [
          {
            key: 'description',
            label: entity.fieldLabels.description,
            value: (revision: R) => revision.description,
            multiline: true,
          },
        ]
      : []),
    ...entity.revisionFields,
  ];
  const textRows = fields
    .filter(
      (field) =>
        field.visible?.(newer) !== false ||
        (older !== undefined && field.visible?.(older) !== false),
    )
    .map((field) => {
      const changed =
        changes !== undefined && Object.hasOwn(changes, field.key);
      const comparison =
        compared && changed && older
          ? field.compare?.(older, newer)
          : undefined;
      return {
        ...field,
        before: comparison
          ? comparison.before
          : older
            ? field.value(older)
            : null,
        after: comparison ? comparison.after : field.value(newer),
        customComparison: comparison !== undefined,
        changed,
      };
    });
  return (
    <div className={styles.page}>
      <EntityFrame entity={entity} id={entityId} />
      <header className={styles.heading}>
        <div>
          <h1
            data-document-title={`Revision ${snapshot.version ?? snapshot.status} | ${snapshot.name}`}
          >
            {`Revision ${snapshot.version === null ? snapshot.status : `v${snapshot.version}`}`}
          </h1>
          <p className={styles.context}>
            {entityId === null ? (
              `New ${entity.label.toLowerCase()} proposal`
            ) : (
              <>
                {entity.label}{' '}
                <Link to={`${entity.path}/${entityId}`}>#{entityId}</Link>
              </>
            )}
            {' · '}
            {newer.status}
            {ready && revertible && (
              <>
                {' · '}
                <Link
                  to={`${entity.path}/${entityId}/edit?revertRevisionId=${newer.id}`}
                >
                  Revert
                </Link>
              </>
            )}
          </p>
        </div>
        {ready && editable && (
          <Link
            className={styles.edit}
            to={`${entity.path}/${entityId ?? 'new'}/revisions/${newer.id}/edit`}
          >
            Edit This Revision
          </Link>
        )}
      </header>
      {feedback}
      {ready && (
        <div className={table.scroll}>
          <table
            className={`${table.base} ${styles.table}`}
            aria-label={`${entity.label} revision`}
          >
            <colgroup>
              <col className={styles.fieldColumn} />
              <col className={styles.valueColumn} />
              <col className={styles.valueColumn} />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">Field</th>
                <th scope="col">
                  Before{' '}
                  {older
                    ? `(${older.version === null ? older.status : `Version ${older.version}`})`
                    : '(No previous revision)'}
                </th>
                <th scope="col">
                  After (
                  {newer.version === null
                    ? newer.status
                    : `Version ${newer.version}`}
                  )
                </th>
              </tr>
            </thead>
            <tbody className={styles.metadata}>
              {metadata.map((field) => (
                <tr key={field.label}>
                  <th scope="row">{field.label}</th>
                  <td>{older ? (field.value(older) ?? '\u2014') : '\u2014'}</td>
                  <td>{field.value(newer) ?? '\u2014'}</td>
                </tr>
              ))}
            </tbody>
            <tbody>
              {textRows
                .filter((row) => (compared ? row.changed : row.after != null))
                .map((row) => (
                  <tr key={row.key}>
                    <th scope="row">{row.label}</th>
                    <td>
                      {compared ? (
                        <DiffText
                          before={row.before}
                          after={row.after}
                          newer={false}
                          multiline={row.multiline ?? false}
                          customComparison={row.customComparison}
                        />
                      ) : (
                        '\u2014'
                      )}
                    </td>
                    <td>
                      {compared ? (
                        <DiffText
                          before={row.before}
                          after={row.after}
                          newer
                          multiline={row.multiline ?? false}
                          customComparison={row.customComparison}
                        />
                      ) : (
                        <Paragraphs value={row.after} />
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

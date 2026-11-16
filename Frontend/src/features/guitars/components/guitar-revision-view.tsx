import { diffWords } from 'diff';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { z } from 'zod';

import table from '@/components/ui/table/table.module.css';
import { revisionPath } from '@/config/paths';
import { readableDate } from '@/utils/dates';

import type { GuitarRevision, guitarDiffSchema } from '../types/revisions';
import { alignParagraphs } from '../utils/align-paragraphs';

import { GuitarTabs } from './guitar-tabs';
import styles from './guitar-revision-page.module.css';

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

function Paragraphs({ value }: { value: string | null | undefined }) {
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

export function GuitarRevisionView({
  snapshot,
  older,
  newer,
  compared,
  changes,
  editable,
  ready,
  feedback,
}: {
  snapshot: GuitarRevision;
  older: GuitarRevision | undefined;
  newer: GuitarRevision;
  compared: boolean;
  changes: z.infer<typeof guitarDiffSchema>['changes'] | undefined;
  editable: boolean;
  ready: boolean;
  feedback?: ReactNode;
}) {
  const textRows = [
    {
      label: 'Name',
      before: older?.name ?? null,
      after: newer.name,
      changed: Boolean(changes?.name),
    },
    {
      label: 'Description',
      before: older?.description ?? null,
      after: newer.description,
      changed: Boolean(changes?.description),
      multiline: true,
    },
    {
      label: 'Luthier',
      before: older?.luthier?.name ?? null,
      after: newer.luthier?.name ?? null,
      changed: Boolean(changes?.luthier),
    },
    {
      label: 'Country',
      before: older?.country?.name ?? null,
      after: newer.country?.name ?? null,
      changed: Boolean(changes?.country),
    },
  ];
  return (
    <div className={styles.page}>
      <GuitarTabs id={snapshot.guitarId} />
      <header className={styles.heading}>
        <div>
          <h1>Revision #{snapshot.id}</h1>
          <p className={styles.context}>
            {snapshot.guitarId === null
              ? 'New guitar proposal'
              : `Guitar #${snapshot.guitarId}`}
            {' · '}
            {newer.status}
          </p>
        </div>
        {ready && editable && (
          <Link className={styles.edit} to={`${revisionPath(newer)}/edit`}>
            Edit This Revision
          </Link>
        )}
      </header>
      {feedback}
      {ready && (
        <div className={table.scroll}>
          <table
            className={`${table.base} ${styles.table}`}
            aria-label="Guitar revision"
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
                    ? `(Version ${older.version ?? 'pending'})`
                    : '(No previous revision)'}
                </th>
                <th scope="col">
                  After (Version {newer.version ?? 'pending'})
                </th>
              </tr>
            </thead>
            <tbody className={styles.metadata}>
              <tr>
                <th scope="row">Revision ID</th>
                <td>{older?.id ?? '\u2014'}</td>
                <td>{newer.id}</td>
              </tr>
              <tr>
                <th scope="row">Version</th>
                <td>{older ? (older.version ?? 'pending') : '\u2014'}</td>
                <td>{newer.version ?? 'pending'}</td>
              </tr>
              <tr>
                <th scope="row">Author</th>
                <td>
                  {older?.createdBy ? (
                    <Link to={`/users/${encodeURIComponent(older.createdBy)}`}>
                      @{older.createdBy}
                    </Link>
                  ) : (
                    '\u2014'
                  )}
                </td>
                <td>
                  {newer.createdBy && (
                    <Link to={`/users/${encodeURIComponent(newer.createdBy)}`}>
                      @{newer.createdBy}
                    </Link>
                  )}
                </td>
              </tr>
              <tr>
                <th scope="row">Date</th>
                <td>{older ? readableDate(older.createdAt) : '\u2014'}</td>
                <td>{readableDate(newer.createdAt)}</td>
              </tr>
              <tr>
                <th scope="row">Comment</th>
                <td>
                  {older ? <Paragraphs value={older.comment} /> : '\u2014'}
                </td>
                <td>
                  <Paragraphs value={newer.comment} />
                </td>
              </tr>
            </tbody>
            <tbody>
              {textRows
                .filter((row) => (compared ? row.changed : row.after !== null))
                .map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    <td>
                      {compared ? (
                        <DiffText
                          before={row.before}
                          after={row.after}
                          newer={false}
                          multiline={row.multiline ?? false}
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

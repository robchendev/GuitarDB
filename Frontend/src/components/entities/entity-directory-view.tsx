import type { ComponentProps } from 'react';
import { Link, useLocation } from 'react-router';

import { EntityDirectory } from '@/components/ui/directory/entity-directory';
import table from '@/components/ui/table/table.module.css';
import type { EntityField, EntityFrame, EntityRecord } from '@/types/entities';

import styles from './entity-manager.module.css';

type Props<T> = Omit<
  ComponentProps<typeof EntityDirectory>,
  'title' | 'headings' | 'children' | 'itemCount' | 'tableClassName'
> & {
  entity: EntityFrame & { directoryFields: EntityField<T>[] };
  items: T[] | undefined;
  onSelect?: (record: T) => void;
};

export function EntityDirectoryView<T extends EntityRecord>({
  entity,
  items,
  onSelect,
  ...props
}: Props<T>) {
  const location = useLocation();
  const name = { key: 'name', label: entity.fieldLabels.name };
  const headings = onSelect
    ? [{ key: 'id', label: 'ID' }, name, { key: 'actions', label: 'Actions' }]
    : [name, ...entity.directoryFields];
  return (
    <EntityDirectory
      {...props}
      title={onSelect ? `${entity.label} Manager` : entity.plural}
      itemCount={items?.length}
      tableClassName={onSelect ? styles.table : undefined}
      headings={headings.map((field, index) => (
        <th
          key={field.key}
          scope="col"
          className={!onSelect && index === 0 ? table.primary : undefined}
        >
          {field.label}
        </th>
      ))}
    >
      {items?.map((record) => (
        <tr key={record.id}>
          {onSelect && <td>{record.id}</td>}
          <td>
            <Link
              to={`${entity.path}/${record.id}`}
              state={
                onSelect
                  ? undefined
                  : {
                      directory:
                        location.pathname + location.search + location.hash,
                    }
              }
            >
              {record.name}
            </Link>
          </td>
          {onSelect ? (
            <td>
              <button
                type="button"
                aria-label={`Delete ${record.name}`}
                onClick={() => onSelect(record)}
              >
                Delete
              </button>
            </td>
          ) : (
            entity.directoryFields.map((field) => (
              <td key={field.key}>{field.value(record) ?? '\u2014'}</td>
            ))
          )}
        </tr>
      ))}
    </EntityDirectory>
  );
}

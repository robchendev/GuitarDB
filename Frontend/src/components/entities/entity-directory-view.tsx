import type { ComponentProps } from 'react';
import { Link, useLocation } from 'react-router';

import { EntityDirectory } from '@/components/ui/directory/entity-directory';
import table from '@/components/ui/table/table.module.css';
import type { EntityField, EntityFrame, EntityRecord } from '@/types/entities';

type Props<T> = Omit<
  ComponentProps<typeof EntityDirectory>,
  | 'title'
  | 'headings'
  | 'children'
  | 'itemCount'
  | 'tableClassName'
  | 'onPageSize'
> & {
  entity: Pick<EntityFrame, 'path' | 'plural'> & {
    fieldLabels: Pick<EntityFrame['fieldLabels'], 'name'>;
    directoryFields: EntityField<T>[];
  };
  items: T[] | undefined;
};

export function EntityDirectoryView<T extends EntityRecord>({
  entity,
  items,
  ...props
}: Props<T>) {
  const location = useLocation();
  const name = { key: 'name', label: entity.fieldLabels.name };
  const headings = [name, ...entity.directoryFields];
  return (
    <EntityDirectory
      {...props}
      title={entity.plural}
      itemCount={items?.length}
      headings={headings.map((field, index) => (
        <th
          key={field.key}
          scope="col"
          className={index === 0 ? table.primary : undefined}
        >
          {field.label}
        </th>
      ))}
    >
      {items?.map((record) => (
        <tr key={record.id}>
          <td>
            <Link
              to={`${entity.path}/${record.id}`}
              state={{
                directory: location.pathname + location.search + location.hash,
              }}
            >
              {record.name}
            </Link>
          </td>
          {entity.directoryFields.map((field) => (
            <td key={field.key}>{field.value(record) ?? '\u2014'}</td>
          ))}
        </tr>
      ))}
    </EntityDirectory>
  );
}

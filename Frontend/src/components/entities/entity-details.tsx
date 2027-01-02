import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link, useLocation, useParams } from 'react-router';

import { EntityDetails as Details } from '@/components/ui/details/entity-details';
import type {
  EntityContentDefinition,
  EntityDiff,
  EntityRecord,
  EntityRevision,
} from '@/types/entities';
import { ApiError } from '@/utils/errors';
import { routeId } from '@/utils/pagination';

import { EntityFrame } from './entity-frame';
import { QueryFeedback } from './query-feedback';
import { EntityEditingMode } from './entity-editing-mode';

export function EntityDetails<T extends EntityRecord>({
  entity,
  action,
  editingAction,
  children,
}: {
  entity: Pick<
    EntityContentDefinition<T, EntityRevision, EntityDiff>,
    | 'get'
    | 'path'
    | 'label'
    | 'plural'
    | 'navigation'
    | 'showIds'
    | 'showNameField'
    | 'detailFields'
    | 'detailSections'
    | 'renderContent'
  > & {
    fieldLabels: Pick<
      EntityContentDefinition<T, EntityRevision, EntityDiff>['fieldLabels'],
      'name' | 'description'
    >;
  };
  action?: (record: T) => ReactNode;
  editingAction?: (record: T) => ReactNode;
  children?: (record: T) => ReactNode;
}) {
  const { id: rawId } = useParams();
  const id = routeId(rawId);
  const result = useQuery({
    ...entity.get(id ?? 0),
    enabled: id !== null,
  });
  const location = useLocation();
  const record = result.data;
  const paragraphs =
    record?.description?.split('\n').filter((paragraph) => paragraph.trim()) ??
    [];
  const state: unknown = location.state;
  const candidate =
    state && typeof state === 'object' && 'directory' in state
      ? state.directory
      : null;
  const directory =
    typeof candidate === 'string' &&
    (candidate === entity.path ||
      candidate.startsWith(`${entity.path}?`) ||
      candidate.startsWith(`${entity.path}#`))
      ? candidate
      : entity.path;
  if (
    id === null ||
    (result.error instanceof ApiError && result.error.status === 404)
  ) {
    return (
      <Details
        title={`${entity.label} Not Found`}
        navigation={<Link to={directory}>All {entity.plural}</Link>}
      />
    );
  }
  return (
    <>
      <Details
        title={record?.name}
        navigation={
          <>
            <EntityFrame entity={entity} id={id} directory={directory} />
            {record && action?.(record)}
          </>
        }
        feedback={
          <QueryFeedback
            query={result}
            loading={`Loading ${entity.label.toLowerCase()}...`}
          />
        }
        metadata={
          record && (
            <>
              {entity.showIds !== false && (
                <>
                  <dt>ID</dt>
                  <dd>{record.id}</dd>
                </>
              )}
              {entity.showNameField !== false && (
                <Field label={entity.fieldLabels.name} value={record.name} />
              )}
              {entity.detailFields
                .filter((field) => field.visible?.(record) !== false)
                .map((field) => (
                  <Field
                    key={field.key}
                    label={field.label}
                    value={field.value(record)}
                  />
                ))}
            </>
          )
        }
        sections={
          record
            ? entity.detailSections?.map((section) => ({
                title: section.title,
                metadata: section.fields
                  .filter((field) => field.visible?.(record) !== false)
                  .map((field) => (
                    <Field
                      key={field.key}
                      label={field.label}
                      value={field.value(record)}
                    />
                  )),
              }))
            : undefined
        }
      >
        {record &&
          (entity.renderContent ? (
            entity.renderContent(record)
          ) : (
            <>
              <h2>{entity.fieldLabels.description}</h2>
              {paragraphs.length ? (
                paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))
              ) : (
                <p>{'\u2014'}</p>
              )}
            </>
          ))}
      </Details>
      {record && children?.(record)}
      {record && (
        <EntityEditingMode type={entity.label} id={record.id}>
          {editingAction?.(record)}
        </EntityEditingMode>
      )}
    </>
  );
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{value ?? '\u2014'}</dd>
    </>
  );
}

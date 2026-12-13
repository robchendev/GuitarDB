import type {
  UseMutationResult,
  UseQueryOptions,
  UseQueryResult,
} from '@tanstack/react-query';
import type { ReactNode } from 'react';

import type {
  DirectorySearchParams,
  FilterCategory,
  FilterField,
} from './catalog-filters';
import type { PageParams, Pagination } from './pagination';
import type {
  RevisionFieldLabels,
  RevisionMetadata,
  RevisionDependency,
} from './revisions';

export type EntityRecord = {
  id: number;
  baseRevisionId?: number | null | undefined;
  name: string;
  description: string | null;
};
export type EntityRevision = RevisionMetadata & {
  name: string;
  description: string | null;
  rowVersion: number;
  createdById: number | null;
  canApproveOwnRevision: boolean;
  updatedBy?: string | null;
  dependencies?: RevisionDependency[];
};
export type RevisionReviewProps = {
  revision: EntityRevision;
  entityId: number | null;
  path: string;
  label: string;
  ready: boolean;
  reload: () => void;
  reloading: boolean;
};
export type EntityDiff = {
  rowVersion: number;
  changes: {
    id: { old: number | null; new: number | null };
    [field: string]: unknown;
  };
};
export type EntityPage<T> = { items: T[]; pagination: Pagination };
export type EditorMode = 'create' | 'edit' | 'revision';
export type EntityFormProps<T, R> = {
  mode: EditorMode;
  id: number | null;
  initial: T | R | null;
  reload: () => void;
  reloading: boolean;
  revertVersion?: number | undefined;
};
export type EntityField<T> = {
  key: string;
  label: string;
  value: (entity: T) => ReactNode;
  multiline?: boolean;
  compare?: (before: T, after: T) => { before: ReactNode; after: ReactNode };
};
export type EntityFrame = {
  label: string;
  plural: string;
  path: string;
  fieldLabels: RevisionFieldLabels;
  navigation?: (id: number) => ReactNode;
};
export type EntityManagement = {
  useDelete: () => UseMutationResult<void, Error, number>;
};
export type EntityDefinition<
  T extends EntityRecord,
  R extends EntityRevision,
  D extends EntityDiff,
  DirectoryRecord extends EntityRecord = T,
> = EntityFrame & {
  get: (id: number) => UseQueryOptions<T>;
  revision: (id: number | null) => UseQueryOptions<R>;
  diff: (
    id: number | null,
    first: number | null,
    second: number | null,
  ) => UseQueryOptions<D>;
  history: (
    id: number | null,
    params: PageParams,
  ) => UseQueryOptions<EntityPage<RevisionMetadata> & { name: string }>;
  useDirectory: (
    params: DirectorySearchParams,
    enabled: boolean,
    retain: boolean,
  ) => UseQueryResult<EntityPage<DirectoryRecord>>;
  filterFields?: readonly FilterField[];
  filterCategories?: readonly (FilterCategory | FilterField)[];
  entityId: (revision: R) => number | null;
  revisionContent: (revision: R) => T;
  directoryFields: EntityField<DirectoryRecord>[];
  detailFields: EntityField<T>[];
  detailSections?: { title: string; fields: EntityField<T>[] }[];
  revisionFields: EntityField<R>[];
};

export type EntityContentDefinition<
  T extends EntityRecord,
  R extends EntityRevision,
  D extends EntityDiff,
> = Omit<
  EntityDefinition<T, R, D>,
  'useDirectory' | 'directoryFields' | 'filterFields' | 'filterCategories'
>;

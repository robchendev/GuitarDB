import type { User } from '@/types/auth';
import { decodeFilterTree } from '@/lib/entities/filter-tree-encoding';
import {
  maxFilterDepth,
  maxFilterItems,
  maxFilterLength,
} from '@/lib/entities/filter-tree';

export function requestFilters(search: URLSearchParams) {
  return decodeFilterTree(search.get('filters') ?? '', {
    length: maxFilterLength,
    items: maxFilterItems,
    depth: maxFilterDepth,
  });
}

export function sessionUser(
  roles: string[] = [],
  overrides: Partial<User> = {},
): User {
  const payload = btoa(
    JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600, role: roles }),
  );
  return {
    id: 1,
    username: 'Author',
    token: `header.${payload}.${crypto.randomUUID()}`,
    ...overrides,
  };
}

export function json(value: unknown, status = 200, headers?: HeadersInit) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

export function requestUrl(input: RequestInfo | URL | undefined) {
  if (input === undefined) throw new Error('Expected a request URL.');
  return input instanceof Request ? input.url : input.toString();
}

export function requestBody(options: RequestInit | undefined): unknown {
  if (typeof options?.body !== 'string')
    throw new Error('Expected a JSON string request body.');
  return JSON.parse(options.body) as unknown;
}

export function page(
  items: unknown[],
  page = 1,
  pageSize = 20,
  totalItems = items.length,
) {
  return json(items, 200, {
    Pagination: JSON.stringify({
      currentPage: page,
      itemsPerPage: pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    }),
  });
}

export function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

export function abortableResponse(
  promise: Promise<Response>,
  signal: AbortSignal | null | undefined,
) {
  return new Promise<Response>((resolve, reject) => {
    signal?.addEventListener(
      'abort',
      () => reject(new DOMException('Aborted', 'AbortError')),
      { once: true },
    );
    void promise.then(resolve, reject);
  });
}

export const guitarMaterials = {
  fingerboardMaterial: null,
  fingerboardMaterialConstructionGrade: null,
  neckMaterial: null,
  neckMaterialConstructionGrade: null,
  topMaterial: null,
  topMaterialConstructionGrade: null,
  backMaterial: null,
  backMaterialConstructionGrade: null,
  sidesMaterial: null,
  sidesMaterialConstructionGrade: null,
  bridgeMaterial: null,
  bridgeMaterialConstructionGrade: null,
  bindingMaterial: null,
  saddleMaterial: null,
  nutMaterial: null,
  bridgePinMaterial: null,
  bodyMaterial: null,
};

export const guitarSpecificationInput = {
  pickups: [],
  stringSetId: null,
  tunerMachineHeadId: null,
  guitarType: 1 as const,
  guitarBodyShapeId: null,
  guitarBracingTypeId: null,
  numberOfStrings: null,
  numberOfFrets: null,
  scaleLength: null,
  isLeftHanded: null,
  weightGrams: null,
  fingerboardMaterialId: null,
  fingerboardMaterialConstructionGradeId: null,
  neckMaterialId: null,
  neckMaterialConstructionGradeId: null,
  topMaterialId: null,
  topMaterialConstructionGradeId: null,
  backMaterialId: null,
  backMaterialConstructionGradeId: null,
  sidesMaterialId: null,
  sidesMaterialConstructionGradeId: null,
  bridgeMaterialId: null,
  bridgeMaterialConstructionGradeId: null,
  bindingMaterialId: null,
  saddleMaterialId: null,
  nutMaterialId: null,
  bridgePinMaterialId: null,
  nutWidthMm: null,
  neckJoint: null,
  fingerboardRadiusType: null,
  fingerboardRadiusMm: null,
  fingerboardEndRadiusMm: null,
  lockingTuners: null,
  tunerGearRatio: null,
  hasOnboardPreamp: null,
  supportsCoilSplitting: null,
  supportsCoilTapping: null,
};

export const specificationOptions = {
  bodyShapes: [],
  bracingTypes: [],
  materials: [],
  materialConstructionGrades: [],
};

export const guitar = {
  ...guitarMaterials,
  id: 7,
  votes: 0,
  name: 'Test guitar',
  description: 'Original paragraph',
  brand: null,
  luthier: null,
  country: null,
  guitarType: guitarSpecificationInput.guitarType,
  guitarBodyShape: null,
  guitarBracingType: null,
  numberOfStrings: null,
  numberOfFrets: null,
  scaleLength: null,
  isLeftHanded: null,
  weightGrams: null,
  pickups: [],
  stringSet: null,
  tunerMachineHead: null,
  bodyConstruction: null,
  nutWidthMm: null,
  neckJoint: null,
  fingerboardRadiusType: null,
  fingerboardRadiusMm: null,
  fingerboardEndRadiusMm: null,
  lockingTuners: null,
  tunerGearRatio: null,
  hasVibrato: null,
  bridgeStringLocking: null,
  nutStringLocking: null,
  supportsCoilSplitting: null,
  supportsCoilTapping: null,
  hasOnboardPreamp: null,
};

export const revision = {
  ...guitar,
  id: 11,
  guitarId: 7,
  status: 'Draft',
  rowVersion: 42,
  version: null,
  parentRevisionId: null,
  comment: 'Explain this change',
  createdBy: 'Author',
  createdById: 1,
  createdAt: '2026-11-01T10:00:00Z',
  updatedAt: null,
  updatedBy: null,
  updatedById: null,
  isModerated: false,
};

import type { User } from '@/types/auth';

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
  fingerboardMaterialConstruction: null,
  fingerboardMaterialGrade: null,
  neckMaterial: null,
  neckMaterialConstruction: null,
  neckMaterialGrade: null,
  topMaterial: null,
  topMaterialConstruction: null,
  topMaterialGrade: null,
  backMaterial: null,
  backMaterialConstruction: null,
  backMaterialGrade: null,
  sidesMaterial: null,
  sidesMaterialConstruction: null,
  sidesMaterialGrade: null,
  bridgeMaterial: null,
  bridgeMaterialConstruction: null,
  bridgeMaterialGrade: null,
  bindingMaterial: null,
  saddleMaterial: null,
  nutMaterial: null,
  bridgePinMaterial: null,
};

export const guitarSpecificationInput = {
  pickupIds: [],
  stringSetId: null,
  guitarTypeId: null,
  guitarBodyShapeId: null,
  guitarBracingTypeId: null,
  numberOfStrings: null,
  numberOfFrets: null,
  scaleLength: null,
  isLeftHanded: null,
  weightGrams: null,
  fingerboardMaterialId: null,
  fingerboardMaterialConstructionId: null,
  fingerboardMaterialGradeId: null,
  neckMaterialId: null,
  neckMaterialConstructionId: null,
  neckMaterialGradeId: null,
  topMaterialId: null,
  topMaterialConstructionId: null,
  topMaterialGradeId: null,
  backMaterialId: null,
  backMaterialConstructionId: null,
  backMaterialGradeId: null,
  sidesMaterialId: null,
  sidesMaterialConstructionId: null,
  sidesMaterialGradeId: null,
  bridgeMaterialId: null,
  bridgeMaterialConstructionId: null,
  bridgeMaterialGradeId: null,
  bindingMaterialId: null,
  saddleMaterialId: null,
  nutMaterialId: null,
  bridgePinMaterialId: null,
};

export const specificationOptions = {
  guitarTypes: [],
  bodyShapes: [],
  bracingTypes: [],
  materials: [],
  materialConstructions: [],
  materialGrades: [],
};

export const guitar = {
  ...guitarMaterials,
  id: 7,
  name: 'Test guitar',
  description: 'Original paragraph',
  brand: null,
  luthier: null,
  country: null,
  guitarType: null,
  guitarBodyShape: null,
  guitarBracingType: null,
  numberOfStrings: null,
  numberOfFrets: null,
  scaleLength: null,
  isLeftHanded: null,
  weightGrams: null,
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
};

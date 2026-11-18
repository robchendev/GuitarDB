import { getLookupOptionsQueryOptions } from './get-lookup-options';

export function getBrandsQueryOptions(name: string) {
  return getLookupOptionsQueryOptions('brands', name);
}

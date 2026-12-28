import { cachedFilter } from '@/components/entities/filter-options';
import { getCountriesQueryOptions } from '@/lib/catalog/get-countries';

export const countryFilter = cachedFilter(
  'countryId',
  'Country',
  'country',
  getCountriesQueryOptions,
  (countries) => countries,
  true,
);

import { useState } from 'react';
import { useLocation } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { DirectorySearch } from '@/components/ui/form/directory-search';
import { usePagination } from '@/hooks/use-pagination';

import { useGuitars } from '../api/get-guitars';
import type { Guitar } from '../types/guitar';

import { DeleteGuitarDialog } from './delete-guitar-dialog';
import { GuitarManagerView } from './guitar-manager-view';

export function GuitarManager() {
  const pagination = usePagination();
  const location = useLocation();
  const name = pagination.search.get('n') ?? '';
  const [selected, setSelected] = useState<Guitar | null>(null);
  const result = useGuitars(
    { page: pagination.page, pageSize: pagination.pageSize, name },
    name.length <= 100,
  );
  return (
    <>
      <GuitarManagerView
        guitars={result.data?.items}
        page={pagination.page}
        pageSize={pagination.pageSize}
        pagination={result.data?.pagination}
        loading={result.isFetching}
        onPage={pagination.setPage}
        onPageSize={pagination.setPageSize}
        onSelect={setSelected}
        search={
          <DirectorySearch
            key={location.search}
            label="Name"
            initial={name}
            maxLength={100}
            onSearch={(value) => pagination.setFilter('n', value)}
            variant="directory"
          />
        }
        feedback={
          <>
            {name.length > 100 && (
              <ErrorPanel
                error={
                  new Error('Name cannot be more than 100 characters long.')
                }
              />
            )}
            {result.isFetching && <p role="status">Loading guitars...</p>}
            {result.isError && (
              <ErrorPanel
                error={result.error}
                retry={() => {
                  void result.refetch();
                }}
              />
            )}
          </>
        }
      />
      {selected && (
        <DeleteGuitarDialog guitar={selected} close={() => setSelected(null)} />
      )}
    </>
  );
}

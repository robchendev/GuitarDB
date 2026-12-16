import type { MaterialResource } from '@/features/materials/types/material';
import { MaterialDetails } from '@/features/materials/components/material-details';

export default function MaterialRoute({
  resource,
}: {
  resource: MaterialResource;
}) {
  return <MaterialDetails resource={resource} />;
}

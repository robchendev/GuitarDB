import { Link } from 'react-router';

import { serializeFilterTree } from '@/lib/entities/filter-tree';

import type { TutorialTag } from '../types/tutorial';

export function TutorialTags({ tags }: { tags: TutorialTag[] }) {
  return tags.map((tag, index) => (
    <span key={tag.id}>
      {index > 0 && ', '}
      <Link
        to={`/tutorials?${new URLSearchParams({ filters: serializeFilterTree({ operator: 'and', items: [{ field: 'tagId', value: tag.id }] }) })}`}
      >
        {tag.name}
      </Link>
    </span>
  ));
}

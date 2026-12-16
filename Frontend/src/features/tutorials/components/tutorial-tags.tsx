import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';

import { QueryFeedback } from '@/components/entities/query-feedback';
import { serializeFilterTree } from '@/lib/entities/filter-tree';

import { tutorialTagsQueryOptions } from '../api/get-tags';
import type { TutorialTag } from '../types/tutorial';

import styles from './tutorial-detail.module.css';

function TagLinks({ tags }: { tags: TutorialTag[] }) {
  return tags.map((tag, index) => (
    <span key={tag.id}>
      {index > 0 && ', '}
      {tag.isGroupOnly ? (
        tag.name
      ) : (
        <Link
          to={`/tutorials?${new URLSearchParams({ filters: serializeFilterTree({ operator: 'and', items: [{ field: 'tagId', value: tag.id }] }) })}`}
        >
          {tag.name}
        </Link>
      )}
    </span>
  ));
}

export function TutorialTags({
  tags,
  showGroups = false,
}: {
  tags: TutorialTag[];
  showGroups?: boolean;
}) {
  const tree = useQuery({ ...tutorialTagsQueryOptions(), enabled: showGroups });
  if (!showGroups) return <TagLinks tags={tags} />;
  const groups = new Map<string | undefined, TutorialTag[]>();
  for (const tag of tags) {
    const parent = tree.data?.find((entry) => entry.id === tag.parentId);
    const name = parent?.name;
    const entries = groups.get(name) ?? [];
    entries.push(tag);
    groups.set(name, entries);
  }
  return (
    <>
      <QueryFeedback query={tree} />
      <span className={styles.tagPaths}>
        {[...groups].map(([group, entries]) => (
          <span key={group ?? 'ungrouped'}>
            {group && <span className={styles.groupName}>{group} › </span>}
            <TagLinks tags={entries} />
          </span>
        ))}
      </span>
    </>
  );
}

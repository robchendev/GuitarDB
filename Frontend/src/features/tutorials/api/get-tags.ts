import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { tutorialTagSchema, type TutorialTag } from '../types/tutorial';

export function tutorialTagsQueryOptions() {
  return queryOptions({
    queryKey: ['tutorial-tags'],
    queryFn: async ({ signal }) =>
      (await request('tutorialtags', tutorialTagSchema.array(), { signal }))
        .data,
  });
}

export function tagTreeOptions(
  tags: TutorialTag[],
  parentId: number | null = null,
  ancestors: number[] = [],
): TutorialTag[] {
  return tags
    .filter((tag) => tag.parentId === parentId && !ancestors.includes(tag.id))
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((tag) => [
      { ...tag, name: `${'— '.repeat(ancestors.length)}${tag.name}` },
      ...tagTreeOptions(tags, tag.id, [...ancestors, tag.id]),
    ]);
}

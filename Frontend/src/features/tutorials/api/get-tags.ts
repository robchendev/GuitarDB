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
): (TutorialTag & { depth: number })[] {
  return tags
    .filter((tag) => tag.parentId === parentId && !ancestors.includes(tag.id))
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((tag) => [
      { ...tag, depth: ancestors.length },
      ...tagTreeOptions(tags, tag.id, [...ancestors, tag.id]),
    ]);
}

export function selectableTutorialTags(tags: TutorialTag[]) {
  return tagTreeOptions(tags)
    .filter((tag) => !tag.isGroupOnly)
    .map((tag) => {
      const parent = tags.find((value) => value.id === tag.parentId);
      return { ...tag, ...(parent ? { group: parent.name } : {}) };
    });
}

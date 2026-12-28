import type { SoundProfileFilterDraft } from '@/components/sound-profile/sound-profile-filter-draft';
import type { FilterGroup, FilterCondition } from '@/types/entity-filters';
import { isScopedFilter } from '@/lib/entities/scoped-filter';

type Node = FilterGroup | FilterCondition;

export function createFilterEditorState() {
  const identities = new WeakMap<Node, string>();
  const drafts = new Map<string, SoundProfileFilterDraft>();
  let nextId = 0;
  function id(node: Node): string {
    const existing = identities.get(node);
    if (existing) return existing;
    const value = String(++nextId);
    identities.set(node, value);
    return value;
  }
  function inherit(previous: Node, next: Node) {
    identities.set(next, id(previous));
  }
  function forget(node: Node) {
    drafts.delete(id(node));
    drafts.delete(`${id(node)}:add`);
  }
  function remove(node: Node) {
    forget(node);
    if ('operator' in node) node.items.forEach(remove);
    else if (isScopedFilter(node)) remove(node.value);
  }
  function restore(previous: FilterGroup, next: FilterGroup) {
    inherit(previous, next);
    previous.items.forEach((item, index) => {
      const nextItem = next.items[index];
      if (!nextItem) return;
      inherit(item, nextItem);
      if ('operator' in item && 'operator' in nextItem) restore(item, nextItem);
      else if (isScopedFilter(item) && isScopedFilter(nextItem))
        restore(item.value, nextItem.value);
    });
  }
  return { id, inherit, remove, forget, restore, drafts };
}

export type FilterEditorState = ReturnType<typeof createFilterEditorState>;

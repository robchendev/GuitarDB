import { diffArrays } from 'diff';

export function alignParagraphs(before: string, after: string) {
  const changes = diffArrays(before.split(/\r?\n/), after.split(/\r?\n/));
  const rows: Array<[string, string]> = [];
  let pairedAddition = false;
  for (const [index, change] of changes.entries()) {
    if (pairedAddition) {
      pairedAddition = false;
      continue;
    }
    const next = changes[index + 1];
    if (change.removed && next?.added) {
      for (
        let line = 0;
        line < Math.max(change.value.length, next.value.length);
        line++
      ) {
        rows.push([change.value[line] ?? '', next.value[line] ?? '']);
      }
      pairedAddition = true;
    } else {
      for (const line of change.value) {
        rows.push([change.added ? '' : line, change.removed ? '' : line]);
      }
    }
  }
  return rows;
}

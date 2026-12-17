import type { LocalNotation } from '@/components/markdown/notation-local';
import { notationReferences } from '@/components/markdown/notation-references';
import type { RequestOptions, UploadProgress } from '@/lib/api-client';

export function tutorialSaveOptions(
  input: object,
  imports: ReadonlyMap<string, LocalNotation>,
  onUploadProgress: (progress: UploadProgress) => void,
  signal: AbortSignal,
): { options: RequestOptions; ids: string[] } {
  const body =
    'body' in input && typeof input.body === 'string' ? input.body : '';
  const ids = [
    ...new Set(
      notationReferences(body).map((reference) => reference.id.toLowerCase()),
    ),
  ].filter((id) => {
    const local = imports.get(id);
    return local && !local.saved;
  });
  if (
    ids.length > 20 ||
    ids.reduce((total, id) => total + (imports.get(id)?.file.size ?? 0), 0) >
      16 * 1024 * 1024
  )
    throw new Error(
      'Notation files exceed the supported save limit (20 files, 16 MiB total).',
    );
  if (!ids.length)
    return { options: { body: JSON.stringify(input), signal }, ids };
  const form = new FormData();
  form.set('input', JSON.stringify(input));
  for (const id of ids) {
    const local = imports.get(id);
    if (local) form.append(id, local.file);
  }
  return { options: { body: form, signal, onUploadProgress }, ids };
}

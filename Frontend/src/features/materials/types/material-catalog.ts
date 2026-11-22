import { z } from 'zod';

export const materialCatalogs = {
  materials: 'Materials',
  materialConstructions: 'Material constructions',
  materialGrades: 'Material grades',
} as const;

export type MaterialCatalogType = keyof typeof materialCatalogs;

export const materialNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter a name.')
    .max(100, 'Name cannot exceed 100 characters.')
    .refine(
      (name) =>
        ![...name].some((character) => {
          const code = character.charCodeAt(0);
          return code < 32 || (code >= 127 && code <= 159);
        }),
      'Name cannot contain control characters.',
    ),
});

# React conventions

Use the feature-based organization popularized by [Bulletproof React](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md) and [Airbnb React's component naming](https://github.com/airbnb/javascript/tree/master/react#naming). These project rules adapt those conventions to functional React, strict TypeScript and the existing Vite stack; do not adopt class components, PropTypes or the Airbnb ESLint preset.

## Files and boundaries

- Name component files and their main named exports in PascalCase: `GuitarDetails.tsx` exports `GuitarDetails`. Give each independent route its own file. Keep one main public component per file; small, cohesive implementation helpers can remain private.
- Keep shared forms/editors in their own components and reuse them from route components. Do not duplicate form state, validation or revision lifecycle logic to split routes.
- Name hook modules `useCamelCase.ts`, such as `useAuth.ts` and `usePagination.ts`. Related hooks may share a module. Domain query options and mutation hooks can stay together in `queries.ts`.
- Use lowercase kebab-case for ordinary utility modules, such as `query-client.ts`; use descriptive role names such as `models.ts`, `queries.ts` and `validation.ts`. `main.tsx` is the entry point and `app/router.tsx` is router configuration, not a component file.
- Keep directory names lowercase. Match import paths to exact on-disk casing, including on Windows.

Keep the structure lean:

- `src/app/`: application composition, router, shell and application-level fallback routes.
- `src/features/<domain>/`: domain screens, forms, hooks, query contracts and schemas. Keep small features flat; add local `components`, `hooks` or `api` directories only when they clarify a real grouping.
- `src/components/`: reusable, domain-independent controls and feedback.
- `src/hooks/`: reusable, domain-independent hooks.
- `src/lib/`: shared HTTP, session, cache, error and utility infrastructure.
- `src/main.tsx` and `src/styles.scss`: application entry and current shared SCSS.

Use direct file imports, not barrel files or a global component registry. Application composition imports features; shared components, hooks and libraries must not import feature UI. Reuse existing domain schemas/query contracts directly when features need them, without copying entities or introducing cycles. Keep route imports lazy.

## Implementation

Use named functional components and hooks, React Router for navigation, TanStack Query for server state, and React Hook Form/Zod for forms. Preserve strict types, cancellation, explicit API errors and server-authoritative authorization. Keep loaded revision tokens until an explicit reload after a conflict.

Preserve the existing UI, assets, SCSS classes, responsive behavior and accessible labels/focus. Do not introduce a styling system or state framework as part of organization work. Root Prettier is authoritative; use the existing type-aware flat ESLint configuration rather than a second formatter or legacy preset.

## Commands

From the repository root, run `npm run format`, then `npm run format:check`, `npm --prefix Frontend run lint` and `npm --prefix Frontend run build`. The production build includes strict typechecking. Frontend automated tests remain deferred; do not invent an `npm test` command or add a test framework without approval.

Use the repository's `create-pr` skill before creating or updating a PR.

# React conventions

Follow [Bulletproof React's project structure](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md) and its [React/Vite reference app](https://github.com/alan2207/bulletproof-react/tree/master/apps/react-vite/src), including its [naming and dependency rules](https://github.com/alan2207/bulletproof-react/blob/master/apps/react-vite/.eslintrc.cjs). Keep this project's existing functional React/Vite/Router/Query/RHF/Zod stack; following the conventions does not mean installing the example's frameworks or test infrastructure.

## Files and exports

- Use kebab-case files and directories, including component files: `guitar-details.tsx` exports `GuitarDetails`. Component symbols remain PascalCase; hooks remain camelCase, with files such as `use-pagination.ts`.
- Use default exports for application route components and named exports for feature/shared components, hooks and API functions. Keep one main component per file; small, cohesive implementation helpers can remain private.
- Put API requests, query options and mutation hooks in action-specific feature `api` modules, such as `get-guitar.ts`. Reuse shared forms/editors rather than duplicating their state, validation or lifecycle logic.
- Use direct imports, not barrel exports or a global registry. `app/index.tsx` contains the application component, not a barrel. Use `@/` for shared and cross-layer imports and relative paths within a feature or shared area. Group imports as built-in, external, internal, parent and sibling. Match exact path casing on Windows and Linux.

## Structure and dependency direction

- `src/app/index.tsx`, `provider.tsx`, `router.tsx`: application component, global providers and router.
- `src/app/routes/`: default-exporting route composition, shell and fallback pages. Compose domain features here; keep route imports lazy.
- `src/features/auth/components/`: authentication forms. Shared auth API/hooks/validation live in `src/lib/auth.ts`, as in the reference app.
- `src/features/guitars/{api,components,types}/`: guitar browsing, editing, revision lifecycle UI and deletion.
- `src/features/users/{api,components,types}/`: user profiles, history, account settings and role management.
- `src/components/{auth,errors,ui}/`: shared guards, feedback and controls.
- `src/config/`: validated environment configuration and navigation paths.
- `src/hooks/`: shared hooks.
- `src/lib/`: configured HTTP/Query clients, shared authentication and paginated requests.
- `src/stores/`: session, loading and server-diagnostic state.
- `src/types/`: contracts shared across features, including auth, pagination and revision metadata.
- `src/utils/`: pure date, error and numeric helpers.

Use only the feature subdirectories that are needed; do not create empty optional folders. Domain-specific types/schemas belong in that feature's `types`, with one shared owner for contracts genuinely used across features.

Enforce **shared -> features -> app**: shared code must not import features or app; a feature must not import app or another feature, including type-only imports. Compose features in `app/routes` instead. Do not introduce dependency cycles. The existing flat ESLint configuration enforces resolved relative/`@/` import boundaries and kebab-case names without additional plugins.

## Implementation

Use named functional components and hooks, React Router for navigation, TanStack Query for server state, and React Hook Form/Zod for forms. Preserve strict types, cancellation, explicit API errors and server-authoritative authorization. Keep loaded revision tokens until an explicit reload after a conflict.

Preserve the existing UI, assets, responsive behavior and accessible labels/focus. Colocate scoped styles in kebab-case `.module.css` files using native CSS nesting. Keep resets, fonts and shared custom-property tokens in `src/styles.css`; reuse shared control/layout modules instead of global component selectors. Use semantic native state or explicit data attributes for stateful styles, not invented ARIA attributes. Vite's Lightning CSS transformer lowers nesting in development and production for Chrome 111, Firefox 114 and Safari 16.4; this is a compilation target, not a claim that every CSS feature works identically in all browsers. Root Prettier is authoritative; use the existing type-aware flat ESLint configuration rather than a second formatter or legacy preset.

Colocate `.stories.tsx` files with real shared components. Storybook is a development-only visual workbench, not an automated test suite. Reuse production components, tokens and styles; document interactive states without fake API flows, demo components or a test runner.

## Commands

From the repository root, run `npm run format`, then `npm run format:check`, `npm --prefix Frontend run lint` and `npm --prefix Frontend run build`. The production build includes strict typechecking. Frontend automated tests remain deferred; do not invent an `npm test` command or add a test framework without approval.

Use the repository's `create-pr` skill before creating or updating a PR.

Run `npm --prefix Frontend run storybook` for the loopback-only workbench on port 6006, and `npm --prefix Frontend run build-storybook` for its static build. Keyboard navigation and the viewport toolbar support manual review; stories do not certify accessibility or visual parity.

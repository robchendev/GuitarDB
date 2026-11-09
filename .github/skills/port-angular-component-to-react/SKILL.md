---
name: port-angular-component-to-react
description: Step-by-step procedure for porting one Angular component (or service) from GuitarDB's Frontend/ to its React replacement, per _plan-angular-to-react-migration.md. Use this when asked to migrate, port, or rewrite a specific Angular component/service/route to React.
---

# Port one Angular component to React

This skill handles **one unit at a time** (one component or one service), following the phased approach in `_plan-angular-to-react-migration.md` at the repo root. Re-read that plan first if it still exists — it has the full target stack decision (Vite, React Router, TanStack Query, React Hook Form + Zod, Vitest + RTL) and the recommended migration order. Don't deviate from the stack choices already recorded there without checking with the user first, since consistency across the whole migration matters more than any single component's local optimum.

## Steps

1. **Identify the unit's dependencies first.** Read the Angular source file(s) under `Frontend/src/app/components/<name>/` or `Frontend/src/app/services/<name>.service.ts` and list what it imports from `models/`, `utils/`, `constants/`, other services, or `abstract/` base classes. Port or confirm-already-ported those dependencies before the unit itself — don't port a component before its service, or a service before the `models/`/`utils/` types it relies on.

2. **Services → React Query hooks.** An Angular service method returning an `Observable` via `HttpClient` becomes a `useQuery`/`useMutation` hook. Preserve the exact API endpoint/params/response shape — don't change backend contracts as part of this port. Keep the hook's name close to the original service method name for traceability.

3. **Components extending an `abstract/` base class** (e.g. `PaginatedDirectoryComponent`) don't have a direct React equivalent — inheritance-based composition needs to become a custom hook (e.g. `usePaginatedDirectory`) that the new functional component calls, not a literal class-to-class translation. Check whether that shared hook already exists before writing another one.

4. **Template → JSX.** Port the `.html` template to JSX in the same pass as the component logic, not separately — Angular template syntax (`*ngIf`, `*ngFor`, `[class]`, `(click)`) has no 1:1 JSX equivalent and is easiest to get right while you still have the component's data shape fresh in context.

5. **Styles.** SCSS can usually carry over largely as-is; re-check any Angular view-encapsulation-dependent selector (e.g. `:host`) since React has no view encapsulation by default.

6. **Tests.** Port the existing Jest test file (if one exists) to Vitest + React Testing Library, preserving the same test cases/assertions — this is a porting task, not a rewrite of test coverage. If no test exists for this unit yet, note that as a gap rather than silently skipping it.

7. **Manual smoke test** against the real backend (not just unit tests) before considering the unit done — the plan explicitly calls for per-feature manual QA before moving to the next one.

## Done when

- The ported unit's dependencies are already ported (or were ported first as part of this pass).
- Behavior matches the Angular original against the real backend.
- Test coverage for this unit isn't lower than it was in Angular.
- `_plan-angular-to-react-migration.md`'s checklist is updated to reflect progress.

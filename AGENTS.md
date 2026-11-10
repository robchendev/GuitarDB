# Agent Instructions — GuitarDB

GuitarDB is a full-stack app for cataloguing guitars, luthiers, and brands, with a
Wikipedia-style community revision/approval system. It was originally forked from a project
called **CoffeeDB** and pivoted to guitars — most naming has been migrated, but see
`_plan-coffee-to-guitar-cleanup.md` at the repo root for known leftovers if you see
coffee/roaster/grinder terminology anywhere.

- `Backend/` — .NET 9 (ASP.NET Core Web API), EF Core, PostgreSQL, and ASP.NET Identity (JWT auth). Layered as Controllers → Services → Repository → EF Core `DataContext`. Tests use xUnit/Moq in `Backend.Tests/`.
- `Frontend/` — Angular 19, standalone components, reactive forms, RxJS,
  Jest tests. (A migration to React is planned — see the `_plan-*.md` files at the repo
  root before making large frontend changes.)
- Guitars, Brands, and Luthiers are "revisionable" entities — edits go
  through `GuitarRevision`/`BrandRevision`/`LuthierRevision`, each 1:1 with a shared
  `RevisionMetadata` row (status/version/approval workflow), rather than being written
  directly.

`IRevisionService` / `RevisionService` owns revision submission, editing, approval, rejection, metadata, permissions, versions, parent links, audit stamps and serializable transaction boundaries. Typed `IRevisionContent<TEntity, TRevision, TInput>` adapters under `Backend/Services/RevisionContent/` validate and map entity-specific content without saving or implementing lifecycle rules. Register each adapter with `AddRevisionContent` in `ApplicationServiceExtensions` so its identity projection also participates in global revision queries. Catalog queries and content diffs remain entity-specific; controllers translate claims into `RevisionActor` and add response headers.

## Active planning docs

Root-level files prefixed `_plan-*.md` are living planning documents for large in-flight
initiatives (EF Core/configuration fixes, the Angular→React migration, the .NET version
upgrade, and coffee-to-guitar naming cleanup). Check these before starting related work, and
keep them updated/check off items as they're completed. Delete a plan file once its
checklist is fully done.

## Agent skills

Reusable, multi-step procedures for this repo live under `.github/skills/` (one
`SKILL.md` per skill). Check there before freehanding a task that might already have a
documented procedure (e.g. scaffolding a new revisionable entity, reviewing an EF Core
migration, porting an Angular component to React).

## Conventions

- Keep stabilization work focused on implementation; add new tests only when explicitly requested.
- Document current behavior and requirements directly; keep removed-feature explanations in commit and PR history.
- Commit messages look like `[tag] short description`, e.g. `[feat] guitar revision history page`.
- Branches/PRs are named after the issue they address, e.g. issue #123 → branch
  `123-short-description`.
- Nullable reference types and implicit usings are enabled on the backend; follow existing
  `IEntityTypeConfiguration<T>` patterns under `Backend/Data/Configurations/` for any new
  entity, and the existing Controller → Service → Repository layering for new features.
- Use standalone Angular components only (no NgModules), with reactive forms for any form
  input, on the frontend.
- Every GitHub issue created for this repo must be linked to the
  [GuitarDB project board](https://github.com/users/robchendev/projects/4) (project number
  `4`, owner `robchendev`). After creating an issue, run:
  `gh project item-add 4 --owner robchendev --url <issue-url>`
- Push only with explicit user approval, or as a cloud agent pushing its own
  task branch to open a PR. Ask before any force-push or history rewrite on pushed commits.
  Give a new branch its own upstream with `git branch --unset-upstream` then
  `git push -u origin <branch>`.
- Assert the actual resulting behavior in tests, treating an absence-only
  check (a name/flag/step is merely gone) as insufficient, since that passes for any reason,
  including never existing. Remove obsolete assertions together with the code they tested.
- Verify the symptom, diagnosis, and fix independently
  against real inputs and the actual code path before coding, and report back if it doesn't
  reproduce.
- For `.md`-only edits, verify they match the code and stay
  consistent with related docs (this file, `.github/skills/`, READMEs); run tests too once
  the change touches code.

## Writing issues and PRs

Write issue and PR descriptions the way the repo owner writes them: clear, complete
sentences with real explanation and reasoning, like you're talking a teammate through it,
not clipped, telegraphic, keyword-dense shorthand optimized for token count. These are
read by humans first. Minor informality (contractions, the occasional dropped apostrophe)
is fine and expected — the goal is a reader-friendly, conversational tone, not perfect
grammar. For reference, look at the issue/PR history in `robchendev/CoffeeDB`, this
project's predecessor, which was written in the same voice this project should keep using.

Issue titles: `[Tag] Title Case Description`, e.g. `[Feat] Guitarist Entity`,
`[Fix] Guitar Existence Check Logic`, `[Refactor] Shared Repository Layer`. Common tags
already used in this project: Feat, Fix, Bug, Refactor, Data, Tests, Style, UX, Perf,
Cleanup, Update, Mock, Documentation.

Issue bodies: a short, plain-language explanation of the problem or task. A small issue
can be a single sentence — don't pad it with headers or bullet lists it doesn't need.
Explain why something matters whenever that's not obvious, not just what to do.

PR bodies:
- Start with `Closes #<issue>` (or `Relates to #<issue>` if the PR doesn't fully close it).
- If the PR touches multiple layers, split it with level-1 markdown headers, e.g.
  `# Backend / API` and `# Frontend / UI`.
- For anything that changes user-facing or system behavior, walk through how it actually
  works as a numbered sequence of steps — not just a list of files changed — written like
  you're explaining the workflow to a teammate.
- Attach screenshots or screen recordings for any UI change.
- Close with a `## Notes:` section covering known limitations, intentionally deferred work
  (link forward to the follow-up issue, e.g. "This will be implemented in #115"), and the
  reasoning behind any non-obvious design decision.

## Before opening a PR

- Run `dotnet test` in `Backend.Tests/` for backend changes.
- Run `npm run test` in `Frontend/` for frontend changes.

---
name: create-pr
description: Prepare, validate and publish a GuitarDB pull request, or update the existing PR for the working branch.
---

# Prepare and publish a pull request

## Inspect

1. Read the root and applicable scoped `AGENTS.md` files, available related plans in `~/git/plans`, and the actual PR template. This repository uses `.github/PULL_REQUEST_TEMPLATE.md`; also check for `.github/pull_request_template.md` and `.github/PULL_REQUEST_TEMPLATE/` when the layout changes. Use the applicable template rather than a remembered copy.
2. Inspect the current branch, working tree, intended base and full proposed diff, including existing user changes. Confirm the linked issue and existing PR, if any. Do not switch branches, stash, reset, rewrite history or stage unrelated work. Obtain any missing commit/push authorization.
3. Use the Node version required by `Frontend/package.json` and the SDK pinned by `global.json`. Use existing dependencies; restore/install only after manifest changes or a missing-dependency failure. Surface environment, authentication or permission blockers instead of claiming validation passed.

## Format and validate

Run commands from the repository root unless stated otherwise.

1. Run `npm run format`. This runs shared Prettier and C# formatting with the repository's exclusions. Diagnose and fix formatter/parser/configuration errors; do not hide them by narrowing scripts or excluding valid source.
2. Review the resulting diff. Keep only authorized, relevant edits; do not overwrite or revert someone else's work. Commit relevant formatting corrections with the authorized changes, or as a focused formatting commit, and recheck. If formatting conflicts with unrelated user work, stop and surface the conflict rather than broadly staging or reverting it.
3. Run `npm run format:check`.
4. For frontend changes, run `npm --prefix Frontend run lint` and `npm --prefix Frontend run build`. The build includes strict typechecking.
5. Run the existing automated suite: in `Backend.Tests`, run `dotnet test`. Use `--no-restore` only if dependencies are already restored. Discover any additional relevant commands in manifests and project documentation. Frontend automated tests are deferred: do not invent `npm test`, add a pass stub or install a test framework without approval. Report that coverage gap honestly.
6. If a check fails, reproduce the failure and distinguish broken implementation from a broken test. Fix the actual cause, rerun the smallest relevant check and then the required checks above. Do not weaken valid assertions, skip/remove tests to get green or bypass lint/build failures. Commit meaningful fixes before publication. If the fix is blocked or outside the authorized scope, explain it and do not claim readiness.
7. Verify changed behavior through the actual application/API where applicable. For UI changes, check representative desktop/mobile states, keyboard/focus behavior and errors, and retain genuine screenshots or recordings. Reuse unchanged evidence for source-only reorganization only after confirming the UI is unchanged. Keep existing review servers, data, credentials and user browser sessions intact; clean up only helpers you own.

## Write the description

Use the template's visible structure and order, ending with `## Notes:`. Fill its closing-reference placeholder with the actual issue, using `Closes #<issue>` or `Relates to #<issue>` as appropriate. Never invent an issue number; if no issue applies, omit the empty closing-reference line.

Write clear, complete sentences for a teammate. The repository template is deliberately comment-free: all authoring guidance belongs here, not in the published description. Replace placeholders with final prose rather than writing alongside them.

- Use level-one headers such as `# Backend / API` and `# Frontend / UI` when multiple layers are involved.
- Explain changes to user-facing/system behavior as numbered workflow steps, not a list of filenames.
- Include genuine UI screenshots/recordings when appearance changes. Upload through supported media tooling, read back every hosted URL and embed those URLs, never local file paths.
- Include the exact validation commands and their actual results. State what was not run and why; never claim absent/deferred tests passed.
- In `## Notes:`, explain known limitations, intentional differences, non-obvious decisions and deferred work with real follow-up issues where available.

Preserve accurate existing narrative and media when updating a PR. Remove obsolete claims, leftover instructional comments and unresolved placeholders; do not fabricate new validation or issue closures.

## Publish and verify

1. Review the final diff and stage only relevant files. Use the repository's `[tag] short description` commit convention and applicable author/attribution instructions. Check staged whitespace and exact filename/import casing; do not amend or force-push without explicit approval.
2. Immediately before publication, read the live PR and verify its repository, intended head/base and open/unmerged state. Reuse the existing PR for this branch. If it is closed, merged or unexpectedly changed, stop rather than resurrecting it or creating a duplicate.
3. Push normally only with authorization. Verify an existing upstream belongs to this branch; give a new branch its own upstream according to `AGENTS.md`. Never silently push to the base branch, force-update refs or merge.
4. Prefer available native PR create/update tools. Otherwise use the provider-supported CLI under the current session's tool and authentication policies, including any REST/SSO restrictions. Do not assume a host-specific tool exists in every client. Apply the current template and final prose; do not use GraphQL when the host requires the native REST updater.
5. Read back the live PR description/media, published commits/files and head/base. Confirm the remote head matches the intended local commit and inspect CI for that exact head, not an earlier passing run. Diagnose branch-caused failures; report pending or blocked checks accurately. Do not enable merge automation or merge unless explicitly requested.
6. Report the PR URL, published head, checks/results, remaining coverage gaps and working-tree state. Confirm any retained review environment is responsive.

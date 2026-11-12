---
name: accessibility-audit
description: Use on demand to review accessibility of a rendered local page or component.
---

Follow root `AGENTS.md`. This is a development audit, not a test suite or a claim
of WCAG conformance.

1. Select the local route/component, viewport and state to inspect. Probe the
   existing development URL; do not restart another session's app, database or
   browser. Run `npm run agents:setup` if tooling is missing.
2. With the user's client/project trust and tool approvals, use the configured
   Chrome DevTools MCP to open the route in its isolated browser. Never attach
   a personal profile or sign in with a real account. Chrome or Chrome for Testing
   must already be installed; Edge via `GUITARDB_BROWSER_EXECUTABLE` is an
   explicitly unsupported Chromium alternative, not a Chrome compatibility claim.
3. Run `npm run audit:a11y -- http://localhost:5173/route` for a local axe-core
   WCAG 2.2 A/AA scan in a separate clean browser. Inspect violations **and**
   incomplete/manual checks. The command uses no CDN, remote scanner or paid
   service and closes only its own browser. Dynamic states exercised in MCP
   are not automatically reproduced in this separate scan. An optional axe
   DevTools browser extension can inspect those states manually; it is not
   required or installed by setup.
4. Inspect the accessibility snapshot, computed styles and screenshots. Review
   names, roles, headings/landmarks, labels/errors, contrast, keyboard-only Tab /
   Shift+Tab / Enter / Escape operation, visible focus, dialog focus containment
   and restoration, 200% zoom/reflow, touch targets and reduced motion.
   Record keyboard and screen-reader checks that were not actually performed.
5. Report route, viewport, state, axe version, reproducible findings, impact,
   affected selectors, and manual limitations. Do not include private page
   content, credentials, cookies or account data. Fix only approved scope, then
   repeat the relevant rendered check; do not introduce tests or fixtures.

Stop and report missing browser/tool permissions or unaudited states honestly.
Never weaken CSP, browser security, provider trust or approvals to make an audit run.

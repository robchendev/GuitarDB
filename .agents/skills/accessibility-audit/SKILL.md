---
name: accessibility-audit
description: Use on demand to review accessibility of a rendered local page or component.
---

Follow root `AGENTS.md`; do not claim WCAG conformance from a scan.

1. Select the local route/component, viewport and state. Probe the existing URL; preserve existing services/browsers. Run `npm run agents:setup` if needed.
2. Obtain client/project trust and tool approvals. Use Chrome DevTools MCP with separately installed Chrome/Chrome for Testing and an isolated profile. Never attach a personal profile or use a real account. Set `GUITARDB_BROWSER_EXECUTABLE` only for an explicitly selected alternative; report Edge as unsupported, not verified Chrome.
3. Run `npm run audit:a11y -- http://localhost:5173/route`. Inspect violations and incomplete checks; reproduce dynamic states separately. Use the optional axe DevTools extension only if already installed or separately approved.
4. Review names, roles, landmarks, labels/errors, contrast, Tab/Shift+Tab/Enter/ Escape, visible focus, dialog focus containment/restoration, 200% zoom/reflow, touch targets and reduced motion. Report unperformed keyboard/screen-reader checks.
5. Report route, viewport, state, axe version, reproducible findings, impact, selectors and manual limitations. Exclude private content, credentials, cookies and account data. Fix only approved scope and repeat the rendered check; do not add tests, fixtures or CI gates.

Report missing permissions and unaudited states. Request client MCP roots instead of unrestricted filesystem access. Never weaken CSP, browser security, provider trust or approvals.

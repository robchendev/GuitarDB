---
name: agent-tooling-setup
description: Use to install or verify the pinned project development-agent tooling.
---

Follow root `AGENTS.md`. From the repository root with Node.js 22.23.4 and
the .NET SDK pinned in `global.json` on PATH:

1. Run `npm run agents:setup`, then `npm run agents:verify`. Keep source/engine
   checksums and exact package/EF-tool version checks enabled. Move modified
   generated files aside yourself; never force an overwrite or use global fallbacks.
2. Keep one source per upstream and retain its verified license. Do not invoke
   upstream installers, stock Impeccable launchers, updates, hooks, background
   agents or the full .NET marketplace. Review pins, licenses, checksums and
   installation behavior separately before changing a source.
3. Open the client inside this checkout, review its trust/MCP prompts and reload
   discovery. Use README's client/configuration table; do not change global
   configuration or approve prompts through setup.
4. Verify discovery in the client's skills/MCP view and make an actual tool
   request. With separately installed Chrome, open the existing local app in an
   isolated browser and inspect its title. Do not attach a personal browser or
   change existing services. Report Edge as unsupported, not verified Chrome.
5. Verify Learn with public `microsoft_docs_search`/`microsoft_docs_fetch`
   requests only. Never send private code, logs, database data, secrets or account data.

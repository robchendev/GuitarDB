import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { root } from "./agent-tools.mjs";

let browser;
const profile = join(root, ".agent-tools-cache", `audit-${randomUUID()}`);
try {
  const [target, ...extra] = process.argv.slice(2);
  if (!target || extra.length)
    throw new Error("Usage: npm run audit:a11y -- http://localhost:5173/route");
  const url = new URL(target);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.username ||
    url.password
  ) {
    throw new Error(
      "Audit only an explicitly selected local development URL, without credentials.",
    );
  }
  const versions = JSON.parse(
    readFileSync(join(root, "scripts", "agent-tools.sources.json")),
  ).packages;
  for (const name of ["chrome-devtools-mcp", "axe-core"]) {
    if (
      JSON.parse(readFileSync(join(root, "node_modules", name, "package.json")))
        .version !== versions[name]
    ) {
      throw new Error(
        "Unexpected audit dependency version. Run npm run agents:setup.",
      );
    }
  }
  // The pinned MCP package ships Puppeteer; reuse it rather than install another browser stack.
  const { puppeteer } = await import(
    pathToFileURL(
      join(
        root,
        "node_modules",
        "chrome-devtools-mcp",
        "build",
        "src",
        "third_party",
        "index.js",
      ),
    )
  );
  mkdirSync(profile, { recursive: true });
  browser = await puppeteer.launch({
    ...(process.env.GUITARDB_BROWSER_EXECUTABLE
      ? { executablePath: process.env.GUITARDB_BROWSER_EXECUTABLE }
      : { channel: "chrome" }),
    headless: true,
    pipe: true,
    userDataDir: profile,
    defaultViewport: { width: 1280, height: 900 },
  });
  const page = await browser.newPage();
  await page.goto(url.href, { waitUntil: "networkidle2", timeout: 30_000 });
  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(new URL(page.url()).hostname)
  ) {
    throw new Error(
      "The local page redirected outside the development origin; audit cancelled.",
    );
  }
  await page.evaluate(
    readFileSync(join(root, "node_modules", "axe-core", "axe.min.js"), "utf8"),
  );
  const result = await page.evaluate(async () => {
    const audit = await window.axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    });
    const summarize = (rule) => ({
      id: rule.id,
      impact: rule.impact,
      description: rule.description,
      helpUrl: rule.helpUrl,
      nodes: rule.nodes.map(({ target, failureSummary }) => ({
        target,
        failureSummary,
      })),
    });
    return {
      engine: audit.testEngine,
      url: audit.url,
      timestamp: audit.timestamp,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      violations: audit.violations.map(summarize),
      incomplete: audit.incomplete.map(summarize),
      passingRuleCount: audit.passes.length,
      note: "On-demand rendered-page scan, not a test suite or accessibility certification. Complete keyboard, zoom, focus and screen-reader review separately.",
    };
  });
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  try {
    await browser?.close();
  } finally {
    rmSync(profile, { recursive: true, force: true });
  }
}

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sources = JSON.parse(
  readFileSync(join(root, "scripts", "agent-tools.sources.json")),
);
const upstream = join(root, ".impeccable", "upstream");
const dotnetSource = join(root, ".agent-tools-cache", "dotnet-skills");
const digest = (data) => createHash("sha256").update(data).digest("hex");
export const privateEnvironment = {
  ...process.env,
  DO_NOT_TRACK: "1",
  DOTNET_CLI_TELEMETRY_OPTOUT: "1",
  IMPECCABLE_LIVE_COPY_AGENT: "off",
  IMPECCABLE_HOOK_DISABLED: "1",
  IMPECCABLE_NO_STALENESS_CHECK: "1",
  IMPECCABLE_NO_UPDATE_CHECK: "1",
  IMPECCABLE_UPDATE_CACHE: join(
    root,
    ".impeccable",
    "cache",
    "update-check.json",
  ),
  CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS: "1",
  CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS: "1",
};

function packageRoot(name, version) {
  const directory = join(root, "node_modules", ...name.split("/"));
  const installed = JSON.parse(readFileSync(join(directory, "package.json")));
  if (installed.version !== version) {
    throw new Error(
      `${name}: expected ${version}, got ${installed.version}. Run npm run agents:setup.`,
    );
  }
  return directory;
}

function engineLocation() {
  const os = { win32: "windows", darwin: "darwin", linux: "linux" }[
    process.platform
  ];
  const target = `${os}-${process.arch}`;
  if (!sources.impeccable.engines[target]) {
    throw new Error(
      `Unsupported Impeccable platform ${target}; no download fallback is allowed.`,
    );
  }
  const directory = join(
    root,
    ".agent-tools-cache",
    "impeccable-engine",
    sources.impeccable.engineVersion,
    target,
  );
  const filename =
    process.platform === "win32" ? "impeccable.exe" : "impeccable";
  return {
    directory,
    filename,
    binary: join(directory, filename),
    expected: sources.impeccable.engines[target],
    url: `${sources.impeccable.engineReleaseUrl}/impeccable-${target}${process.platform === "win32" ? ".exe" : ""}`,
  };
}

function engine() {
  const { directory, filename, binary, expected } = engineLocation();
  if (!existsSync(binary)) {
    throw new Error(
      "The pinned Impeccable engine is missing. Run npm run agents:setup; launch never downloads or falls back to global tools.",
    );
  }
  if (
    lstatSync(directory).isSymbolicLink() ||
    !lstatSync(binary).isFile() ||
    lstatSync(binary).isSymbolicLink() ||
    JSON.stringify(readdirSync(directory)) !== JSON.stringify([filename])
  ) {
    throw new Error(
      "Unexpected engine cache contents; move changed files aside before setup.",
    );
  }
  if (digest(readFileSync(binary)) !== expected) {
    throw new Error("Impeccable engine checksum mismatch; refusing execution.");
  }
  const result = spawnSync(binary, ["engine-probe"], {
    cwd: root,
    env: privateEnvironment,
    encoding: "utf8",
  });
  if (
    result.status !== 0 ||
    result.stdout.trim() !==
      `impeccable-engine ${sources.impeccable.engineVersion}`
  ) {
    throw new Error(
      `Impeccable engine version probe failed: ${result.stderr || result.error || result.stdout}`,
    );
  }
  return binary;
}

function checkedPackages() {
  for (const [name, version] of Object.entries(sources.packages))
    packageRoot(name, version);
  const bins = join(root, "node_modules", ".bin");
  const platformPackages = join(root, "node_modules", "@impeccable");
  if (
    existsSync(join(root, "node_modules", "impeccable")) ||
    (existsSync(platformPackages) &&
      readdirSync(platformPackages).length > 0) ||
    (existsSync(bins) &&
      readdirSync(bins).some((name) => /^impeccable(?:[.-]|$)/.test(name)))
  ) {
    throw new Error(
      "Stock Impeccable npm packages/entrypoints are not allowed. Run npm run agents:setup.",
    );
  }
}

async function downloadVerified(url, expected, label) {
  const response = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  if (!response.ok)
    throw new Error(`${label} download failed: HTTP ${response.status}`);
  const data = Buffer.from(await response.arrayBuffer());
  if (digest(data) !== expected) throw new Error(`${label} checksum mismatch.`);
  return data;
}

async function setupEngine() {
  const { directory, binary, url, expected } = engineLocation();
  if (existsSync(directory)) {
    engine();
    console.log(
      "Pinned Impeccable engine is already installed; left unchanged.",
    );
    return;
  }
  const data = await downloadVerified(url, expected, "Impeccable engine");
  mkdirSync(dirname(directory), { recursive: true });
  mkdirSync(directory);
  try {
    writeFileSync(binary, data, { flag: "wx", mode: 0o755 });
    engine();
  } catch (error) {
    rmSync(directory, { recursive: true, force: true });
    throw error;
  }
  console.log(
    `Installed checksum-verified Impeccable engine ${sources.impeccable.engineVersion} in the project cache.`,
  );
}

function files(directory, prefix = "") {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const name = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isSymbolicLink())
      throw new Error(`Unexpected symlink in generated source: ${name}`);
    return entry.isDirectory()
      ? files(join(directory, entry.name), name)
      : [name];
  });
}

function verifySource() {
  const statePath = join(upstream, "source.json");
  if (!existsSync(statePath))
    throw new Error("Impeccable source is missing. Run npm run agents:setup.");
  const state = JSON.parse(readFileSync(statePath));
  if (state.archiveSha256 !== sources.impeccable.sha256)
    throw new Error("Wrong Impeccable source.");
  if (
    digest(JSON.stringify(Object.entries(state.files).sort())) !==
    sources.impeccable.filesSha256
  ) {
    throw new Error(
      "Impeccable source manifest differs from the reviewed release.",
    );
  }
  const expectedFiles = [...Object.keys(state.files), "source.json"].sort();
  if (
    JSON.stringify(files(upstream).sort()) !== JSON.stringify(expectedFiles)
  ) {
    throw new Error(
      "Unexpected files in generated Impeccable source; move them aside before setup.",
    );
  }
  for (const [name, hash] of Object.entries(state.files)) {
    if (digest(readFileSync(join(upstream, name))) !== hash) {
      throw new Error(
        `Generated Impeccable source changed: ${name}. Move it aside before setup.`,
      );
    }
  }
}

async function setup() {
  checkedPackages();
  dotnetTool(true);
  await setupEngine();
  if (existsSync(upstream)) {
    verifySource();
    console.log(
      "Pinned Impeccable source is already installed; left unchanged.",
    );
  } else {
    const archive = await downloadVerified(
      sources.impeccable.url,
      sources.impeccable.sha256,
      "Impeccable archive",
    );
    const { unzipSync } = await import("fflate");
    const entries = unzipSync(archive);
    const prefix = ".github/skills/impeccable/";
    const selected = Object.entries(entries).filter(
      ([name]) =>
        name.startsWith(prefix) &&
        (/^(SKILL\.md|reference\/[\w./-]+\.md)$/.test(
          name.slice(prefix.length),
        ) ||
          [
            "scripts/VERSION",
            "scripts/command-metadata.json",
            "scripts/engine-checksums.txt",
          ].includes(name.slice(prefix.length))),
    );
    if (!selected.some(([name]) => name === `${prefix}SKILL.md`))
      throw new Error("Unexpected upstream archive layout.");
    const contents = Object.fromEntries(
      selected.map(([name, data]) => [name.slice(prefix.length), data]),
    );
    const skill = Buffer.from(contents["SKILL.md"]).toString();
    if (
      !skill.includes(`version: ${sources.impeccable.skillVersion}\n`) ||
      Buffer.from(contents["scripts/VERSION"]).toString().trim() !==
        sources.impeccable.engineVersion
    ) {
      throw new Error(
        "Upstream skill and engine versions do not match the reviewed pins.",
      );
    }
    contents.LICENSE = await downloadVerified(
      sources.impeccable.licenseUrl,
      sources.impeccable.licenseSha256,
      "Impeccable license",
    );
    const hashes = {};
    mkdirSync(upstream, { recursive: false });
    try {
      for (const [name, data] of Object.entries(contents)) {
        const destination = resolve(upstream, name);
        if (relative(upstream, destination).startsWith(".."))
          throw new Error("Invalid archive path.");
        mkdirSync(dirname(destination), { recursive: true });
        writeFileSync(destination, data, { flag: "wx" });
        hashes[name] = digest(data);
      }
      if (
        digest(JSON.stringify(Object.entries(hashes).sort())) !==
        sources.impeccable.filesSha256
      ) {
        throw new Error(
          "Impeccable source manifest differs from the reviewed release.",
        );
      }
      writeFileSync(
        join(upstream, "source.json"),
        JSON.stringify(
          {
            archiveSha256: sources.impeccable.sha256,
            files: hashes,
          },
          null,
          2,
        ) + "\n",
        { flag: "wx" },
      );
    } catch (error) {
      rmSync(upstream, { recursive: true, force: true });
      throw error;
    }
    console.log(
      "Installed one checksum-verified Impeccable 4.8.0 source (no hooks, agents or launchers).",
    );
  }
  await setupDotnet();
  await verify();
}

function verifyDotnet() {
  for (const [name, source] of Object.entries(sources.dotnet.files)) {
    const destination = join(dotnetSource, name);
    if (
      !existsSync(destination) ||
      digest(readFileSync(destination)) !== source.sha256
    ) {
      throw new Error(
        `Missing or modified pinned .NET skill source: ${name}. Move changed files aside before setup.`,
      );
    }
  }
  const expected = Object.keys(sources.dotnet.files).sort();
  if (JSON.stringify(files(dotnetSource).sort()) !== JSON.stringify(expected)) {
    throw new Error(
      "Unexpected files in the selected .NET skill source; move them aside before setup.",
    );
  }
}

async function setupDotnet() {
  if (existsSync(dotnetSource)) {
    verifyDotnet();
    console.log(
      "Selected official .NET skills are already installed; left unchanged.",
    );
    return;
  }
  const contents = {};
  for (const [name, source] of Object.entries(sources.dotnet.files)) {
    const url = `https://raw.githubusercontent.com/dotnet/skills/${sources.dotnet.commit}/${source.path}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!response.ok)
      throw new Error(`.NET skill download failed: HTTP ${response.status}`);
    const data = Buffer.from(await response.arrayBuffer());
    if (digest(data) !== source.sha256)
      throw new Error(`.NET skill checksum mismatch: ${name}`);
    contents[name] = data;
  }
  mkdirSync(dotnetSource, { recursive: true });
  try {
    for (const [name, data] of Object.entries(contents)) {
      mkdirSync(dirname(join(dotnetSource, name)), { recursive: true });
      writeFileSync(join(dotnetSource, name), data, { flag: "wx" });
    }
  } catch (error) {
    rmSync(dotnetSource, { recursive: true, force: true });
    throw error;
  }
  console.log(
    "Installed only dotnet-webapi and optimizing-ef-core-queries, with their MIT license.",
  );
}

async function verify() {
  checkedPackages();
  engine();
  dotnetTool(false);
  verifySource();
  verifyDotnet();
  const config = JSON.parse(
    readFileSync(join(root, ".impeccable", "config.json")),
  );
  if (config.telemetry !== false || config.hook?.enabled !== false) {
    throw new Error("Impeccable telemetry and hooks must remain disabled.");
  }
  for (const directory of [".github", ".claude", ".agents"]) {
    const skill = readFileSync(
      join(root, directory, "skills", "impeccable", "SKILL.md"),
      "utf8",
    );
    if (
      !skill.includes(".impeccable/upstream/SKILL.md") ||
      !skill.includes("IMPECCABLE_LIVE_COPY_AGENT=off")
    ) {
      throw new Error(`Missing guarded Impeccable adapter in ${directory}.`);
    }
    for (const name of [
      "dotnet-webapi",
      "optimizing-ef-core-queries",
      "accessibility-audit",
      "run-local-stack",
    ]) {
      if (!existsSync(join(root, directory, "skills", name, "SKILL.md"))) {
        throw new Error(`Missing ${name} adapter in ${directory}.`);
      }
    }
  }
  const primary = JSON.parse(readFileSync(join(root, ".mcp.json"))).mcpServers;
  for (const configFile of [
    ".mcp.json",
    ".github/mcp.json",
    ".vscode/mcp.json",
  ]) {
    const config = JSON.parse(readFileSync(join(root, configFile)));
    const servers = config.mcpServers ?? config.servers;
    const chrome = servers["chrome-devtools"];
    const learn = servers["microsoft-learn"];
    if (
      chrome.command !== "node" ||
      chrome.type !== "stdio" ||
      JSON.stringify(chrome.args) !==
        JSON.stringify(primary["chrome-devtools"].args) ||
      !chrome.args.at(-1).includes("agent-tools.mjs") ||
      chrome.env.IMPECCABLE_LIVE_COPY_AGENT !== "off" ||
      chrome.env.DO_NOT_TRACK !== "1" ||
      learn.type !== "http" ||
      learn.url !== sources.microsoftLearn.url
    ) {
      throw new Error(`Invalid MCP adapter or privacy setting: ${configFile}`);
    }
  }
  const codex = readFileSync(join(root, ".codex", "config.toml"), "utf8");
  const codexArgs = JSON.parse(codex.match(/^args = (.+)$/m)?.[1] ?? "null");
  if (
    JSON.stringify(codexArgs) !==
      JSON.stringify(primary["chrome-devtools"].args) ||
    !codex.includes('IMPECCABLE_LIVE_COPY_AGENT = "off"') ||
    !codex.includes(`url = "${sources.microsoftLearn.url}"`)
  ) {
    throw new Error(
      "Codex MCP adapter does not match the reviewed project configuration.",
    );
  }
  console.log(
    "Verified exact npm pins, local dotnet-ef, source integrity, local engine, provider adapters and privacy settings.",
  );
  console.log(
    "Browser execution still requires installed Chrome and explicit client/project trust; no approvals were changed.",
  );
}

function dotnetTool(restore) {
  const manifest = JSON.parse(
    readFileSync(join(root, ".config", "dotnet-tools.json")),
  );
  if (manifest.tools?.["dotnet-ef"]?.version !== sources.dotnetEf) {
    throw new Error(
      `The local dotnet-ef manifest must pin ${sources.dotnetEf}.`,
    );
  }
  const args = restore
    ? ["tool", "restore"]
    : ["tool", "run", "dotnet-ef", "--version"];
  const result = spawnSync("dotnet", args, {
    cwd: root,
    env: privateEnvironment,
    encoding: "utf8",
  });
  if (result.error || result.status !== 0) {
    throw new Error(
      `Local .NET tooling is unavailable. Install the SDK pinned in global.json and run npm run agents:setup.\n${result.stderr || result.error || result.stdout}`,
    );
  }
  if (!restore && !result.stdout.split(/\s+/).includes(sources.dotnetEf)) {
    throw new Error(
      `Expected local dotnet-ef ${sources.dotnetEf}: ${result.stdout}`,
    );
  }
  console.log(result.stdout.trim());
}

function child(command, args, env = privateEnvironment) {
  return new Promise((resolvePromise, reject) => {
    const process = spawn(command, args, {
      cwd: root,
      env,
      stdio: "inherit",
      shell: false,
    });
    process.once("error", reject);
    process.once("exit", (code) => {
      if (code !== 0) {
        const error = new Error(`Tool exited with code ${code}.`);
        error.exitCode = code ?? 1;
        reject(error);
      } else resolvePromise();
    });
  });
}

export async function run(action, args = []) {
  if (action === "setup") return setup();
  if (action === "verify") return verify();
  if (action === "mcp") {
    if (args.length)
      throw new Error("MCP options are controlled by the project wrapper.");
    const directory = packageRoot(
      "chrome-devtools-mcp",
      sources.packages["chrome-devtools-mcp"],
    );
    const flags = [
      "--isolated",
      "--no-usage-statistics",
      "--no-performance-crux",
    ];
    if (process.env.GUITARDB_BROWSER_EXECUTABLE) {
      flags.push(`--executablePath=${process.env.GUITARDB_BROWSER_EXECUTABLE}`);
    }
    const cache = join(root, ".agent-tools-cache", "browser");
    mkdirSync(cache, { recursive: true });
    Object.assign(process.env, privateEnvironment, {
      TMP: cache,
      TEMP: cache,
      TMPDIR: cache,
    });
    const executable = join(
      directory,
      "build",
      "src",
      "bin",
      "chrome-devtools-mcp.js",
    );
    process.argv = [process.execPath, executable, ...flags];
    return import(pathToFileURL(executable));
  }
  if (action === "impeccable") {
    verifySource();
    const allowed = [
      "context",
      "detect",
      "palette",
      "signals",
      "detect-csp",
      "--version",
      "--help",
      "engine-probe",
    ];
    if (!allowed.includes(args[0])) {
      throw new Error(
        `Only on-demand local analysis is enabled: ${allowed.join(", ")}. No live helpers, hooks, installers or external agents.`,
      );
    }
    if (
      args[0] === "detect" &&
      args.some((arg) => /^https?:\/\//i.test(arg) || /^--cdp/.test(arg))
    ) {
      throw new Error(
        "Use Chrome DevTools MCP or audit:a11y for rendered pages; Impeccable detection is local-source-only.",
      );
    }
    return child(engine(), args, {
      ...privateEnvironment,
      IMPECCABLE_HOME: join(root, ".impeccable", "cache"),
      IMPECCABLE_SKILL_DIR: upstream,
      IMPECCABLE_SELF: "node scripts/agent-tools.mjs impeccable",
    });
  }
  throw new Error(
    "Usage: node scripts/agent-tools.mjs setup|verify|mcp|impeccable [analysis arguments]",
  );
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  run(process.argv[2], process.argv.slice(3)).catch((error) => {
    console.error(error.message);
    process.exitCode = error.exitCode ?? 1;
  });
}

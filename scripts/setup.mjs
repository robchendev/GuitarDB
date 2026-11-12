import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, constants } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(
      `${command} ${args.join(" ")} failed (${result.status ?? result.signal}).`,
    );
}

try {
  if (process.version !== "v22.23.4")
    throw new Error("Use Node.js 22.23.4 to run setup.");
  const npm = process.env.npm_execpath;
  if (!npm) throw new Error("Run setup with npm run setup.");
  const expected = JSON.parse(readFileSync(join(root, "global.json"))).sdk
    .version;
  const sdk = spawnSync("dotnet", ["--version"], {
    cwd: root,
    encoding: "utf8",
  });
  if (sdk.error || sdk.status !== 0 || sdk.stdout.trim() !== expected)
    throw new Error(`Install the .NET SDK ${expected} pinned in global.json.`);

  run(process.execPath, [
    npm,
    "ci",
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
  ]);
  run(process.execPath, [
    npm,
    "--prefix",
    "Frontend",
    "ci",
    "--no-audit",
    "--no-fund",
  ]);
  run("dotnet", ["restore", "guitardb.sln"]);
  run("dotnet", ["tool", "restore"]);

  const environment = join(root, "Frontend", ".env.local");
  if (!existsSync(environment))
    copyFileSync(
      join(root, "Frontend", ".env.example"),
      environment,
      constants.COPYFILE_EXCL,
    );
  console.log(
    "Setup complete. Configure credentials before initializing the database.",
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

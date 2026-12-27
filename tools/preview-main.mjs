// Run from the user's existing Expo project. Never reset or stash the user's work.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const repo = "https://github.com/mihirshiroya/playmint.git";
const root = mkdtempSync(join(tmpdir(), "playmint-preview-"));
const local = JSON.parse(readFileSync("app.json", "utf8")).expo;
const run = (cmd, args) =>
  execFileSync(cmd, args, {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
const read = (file) => JSON.parse(readFileSync(join(root, file), "utf8"));
const save = (file, data) =>
  writeFileSync(join(root, file), JSON.stringify(data, null, 2) + "\n");

try {
  run("git", ["clone", "--depth=1", "--branch", "main", repo, "."]);
  const sha = execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  console.log("Building main", sha);
  const app = read("app.json");
  if (local.slug !== app.expo.slug)
    throw Error("Run this from your playmint project directory.");
  // Transfer only Expo linking metadata. No local code, Android folders or bundles.
  const projectId = local.extra?.eas?.projectId || process.env.EXPO_PROJECT_ID;
  if (projectId) {
    app.expo.extra = { ...app.expo.extra, eas: { projectId } };
    if (local.owner) app.expo.owner = local.owner;
    save("app.json", app);
  }
  const profiles = read("eas.json");
  profiles.build.preview.env.EXPO_PUBLIC_REVISION = sha;
  save("eas.json", profiles);
  if (process.argv.includes("--check")) {
    run(process.execPath, ["tools/verify-preview.mjs", sha]);
    console.log("Verified clean source. No build submitted.");
  } else {
    run("npm", ["ci"]);
    run("eas", [
      "build",
      "--platform",
      "android",
      "--profile",
      "preview",
      "--clear-cache",
    ]);
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}

// EAS invokes this before installing dependencies. Only use Node and Git.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const env = process.env;
if (env.EAS_BUILD_PROFILE === "preview" || process.argv[2]) {
  const expected = execFileSync(
    "git",
    [
      "ls-remote",
      "--exit-code",
      "https://github.com/mihirshiroya/playmint.git",
      "refs/heads/main",
    ],
    { encoding: "utf8", timeout: 30000 },
  ).split(/\s/)[0];
  const revision =
    process.argv[2] ||
    env.EAS_BUILD_GIT_COMMIT_HASH ||
    env.EXPO_PUBLIC_REVISION;
  if (
    !revision ||
    revision !== expected ||
    (env.EXPO_PUBLIC_REVISION && env.EXPO_PUBLIC_REVISION !== expected)
  ) {
    throw Error(
      "Preview source is not current main (" +
        expected +
        "). Run npm run preview:android from the linked playmint folder.",
    );
  }
  if (existsSync("android") || existsSync("dist"))
    throw Error("Preview must regenerate native files. Check .easignore.");
  console.log("Verified preview source", expected);
}

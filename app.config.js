// Keep the same application ID so previews can update an existing installation.
module.exports = ({ config }) => {
  const preview = process.env.EXPO_PUBLIC_PREVIEW;
  if (!preview) return config;
  const revision = (
    process.env.EXPO_PUBLIC_REVISION ||
    process.env.EAS_BUILD_GIT_COMMIT_HASH ||
    ""
  ).slice(0, 7);
  return {
    ...config,
    name: "Turntable Preview",
    android: {
      ...config.android,
      versionCode: process.env.GITHUB_RUN_NUMBER
        ? 111 + Number(process.env.GITHUB_RUN_NUMBER)
        : config.android.versionCode,
    },
    version: revision ? config.version + "-" + revision : config.version,
  };
};

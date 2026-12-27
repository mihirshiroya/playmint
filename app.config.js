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
    name: revision ? "Mint " + revision : "Mint Preview",
    android: {
      ...config.android,
      package: config.android.package + ".preview",
      allowBackup: false,
      versionCode: process.env.GITHUB_RUN_NUMBER
        ? config.android.versionCode + Number(process.env.GITHUB_RUN_NUMBER)
        : config.android.versionCode,
    },
    version: revision ? config.version + "-" + revision : config.version,
  };
};

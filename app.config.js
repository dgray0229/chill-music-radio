// Learn more https://docs.expo.dev/guides/customizing/

module.exports = {
  name: "Murmurfield",
  slug: "chill-radio",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: "murmurfield",
  userInterfaceStyle: "dark",
  splash: {
    image: "./assets/images/splash-icon.png",
    resizeMode: "contain",
    backgroundColor: "#071019",
  },
  ios: {
    supportsTablet: true,
    infoPlist: {
      UIBackgroundModes: ["audio"],
      ITSAppUsesNonExemptEncryption: false,
    },
    bundleIdentifier: "com.dgray0229.chillradio",
  },
  android: {
    adaptiveIcon: {
      foregroundImage: "./assets/images/adaptive-icon.png",
      backgroundColor: "#071019",
    },
    predictiveBackGestureEnabled: false,
    package: "com.dgray0229.chillradio",
  },
  web: {
    bundler: "metro",
    output: "single",
    favicon: "./assets/images/favicon.png",
  },
  plugins: [
    "expo-router",
    "expo-splash-screen",
    "expo-sqlite",
    "expo-status-bar",
    [
      "expo-audio",
      {
        microphonePermission: false,
        recordAudioAndroid: false,
        enableBackgroundPlayback: true,
        enableBackgroundRecording: false
      }
    ],
    "expo-asset",
    "./plugins/removeMicPermission",
    [
      "expo-build-properties",
      {
        ios: {
          deploymentTarget: "16.4",
          swiftStrictConcurrency: "minimal",
          useFrameworks: "static",
          usePrecompiledModules: false,
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    router: {},
    eas: {
      projectId: "94c861b1-7269-401c-95ee-bc6f7a9b553b",
    },
  },
};

import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.biblecomet.app",
  appName: "Bible Comet",
  webDir: "out", // made by `npm run app:web`
  backgroundColor: "#2a0f14",
  loggingBehavior: "debug",
  android: { path: "mobile/android" },
  ios: { path: "mobile/ios" },
  plugins: {
    // the pages keep clear of the status bar and the gesture bar themselves (env(safe-area-inset-…))
    SystemBars: { initialViewportFitValueHint: "cover", style: "DARK" },
  },
};

export default config;

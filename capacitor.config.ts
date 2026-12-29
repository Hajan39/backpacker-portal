import type { CapacitorConfig } from "@capacitor/cli";

/** The apps for Android and iOS, see docs/mobile-app.md. */
const config: CapacitorConfig = {
  // Cannot change once a store knows the app.
  appId: "com.backpackerportal.app",
  appName: "Backpacker Portal",
  // `npm run build:app`, not the build of the website.
  webDir: "dist-app",
  plugins: {
    SplashScreen: {
      // src/app/start.ts hides it sooner. This is for a start that failed.
      launchShowDuration: 5000,
      launchFadeOutDuration: 200,
    },
  },
};

export default config;

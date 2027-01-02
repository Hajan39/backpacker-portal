import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import capacitor from "../../capacitor.config";
import { androidLinks, appleLinks } from "../../scripts/build/app-links";
import { nativeTexts } from "../../scripts/build/native-texts.mjs";
import { APP_ID, APP_PATHS, SITE } from "../../src/settings/app-addresses";

const read = (file: string) => readFileSync(file, "utf8");
const manifest = read("android/app/src/main/AndroidManifest.xml");
const FINGERPRINT = Array.from({ length: 32 }, () => "AB").join(":");

it("names the app the same everywhere", () => {
  expect(capacitor.appId).toBe(APP_ID);
  expect(read("android/app/build.gradle")).toContain(`applicationId "${APP_ID}"`);
  expect(read("ios/App/App.xcodeproj/project.pbxproj")).toContain(`PRODUCT_BUNDLE_IDENTIFIER = ${APP_ID};`);
  expect(read("scripts/mobile/upload-to-play.mjs")).toContain(`"${APP_ID}"`);
  expect(read("ios/App/App/App.entitlements")).toContain(`applinks:${new URL(SITE).host}`);
});

it("opens the same pages on both phones", () => {
  const prefixes = [...manifest.matchAll(/android:pathPrefix="([^"]+)"/g)].map(([, path]) => path);
  expect(prefixes.sort()).toEqual([...APP_PATHS].sort());
  expect(JSON.stringify(appleLinks("ABCDE12345"))).toContain('{"/":"/auth/*"}');
});

it("says nothing about an app with a wrong value", () => {
  for (const wrong of ["", "AB:CD", `${FINGERPRINT},AB`, FINGERPRINT.replaceAll(":", "")]) {
    expect(androidLinks(wrong), wrong).toBeNull();
  }
  for (const wrong of ["", "abc", "ABCDE1234", "ABCDE12345,FGHIJ67890"]) {
    expect(appleLinks(wrong), wrong).toBeNull();
  }
});

it("lists every key the app is signed with", () => {
  const other = FINGERPRINT.replaceAll("AB", "CD");
  expect(androidLinks(`${FINGERPRINT.toLowerCase()}, ${other}`)).toEqual([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: APP_ID,
        sha256_cert_fingerprints: [FINGERPRINT, other],
      },
    },
  ]);
});

it("has the texts of the phone from public/locales", () => {
  for (const [file, text] of Object.entries(nativeTexts())) {
    expect(read(file), `${file}: run npm run i18n:native`).toBe(text);
  }
});

it("asks for no more than it needs", () => {
  const asked = [...manifest.matchAll(/<uses-permission[^>]*android:name="android\.permission\.(\w+)"/g)].map(([, name]) => name);
  expect(asked.sort()).toEqual(["ACCESS_COARSE_LOCATION", "ACCESS_FINE_LOCATION", "INTERNET"]);
});

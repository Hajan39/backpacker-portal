/**
 * Two files with which the website says that the apps are ours, so that the phone
 * opens links to it in them. They name the key an app is signed with and the team
 * at Apple. Without those values nothing is written: a wrong file is worse than
 * none. Both values are public. See docs/mobile-app.md.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import { APP_ID, APP_PATHS } from "../../src/settings/app-addresses";

const FINGERPRINT = /^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/;
const TEAM = /^[A-Z0-9]{10}$/;
const COMMA = /\s*,\s*/;

export function androidLinks(fingerprints: string): object[] | null {
  const list = fingerprints.trim().toUpperCase().split(COMMA);
  return list.every((one) => FINGERPRINT.test(one))
    ? [
        {
          relation: ["delegate_permission/common.handle_all_urls"],
          target: {
            namespace: "android_app",
            package_name: APP_ID,
            sha256_cert_fingerprints: list,
          },
        },
      ]
    : null;
}

export function appleLinks(team: string): object | null {
  return TEAM.test(team.trim())
    ? {
        applinks: {
          details: [
            {
              appIDs: [`${team.trim()}.${APP_ID}`],
              components: APP_PATHS.map((path) => ({ "/": `${path}*` })),
            },
          ],
        },
      }
    : null;
}

export function appLinks(): Plugin {
  return {
    name: "app-links",
    apply: "build",
    writeBundle({ dir = "dist" }) {
      const { ANDROID_CERT_SHA256 = "", APPLE_TEAM_ID = "" } = process.env;
      const files: [name: string, value: string, content: object | null][] = [
        [
          "assetlinks.json",
          ANDROID_CERT_SHA256,
          androidLinks(ANDROID_CERT_SHA256),
        ],
        [
          "apple-app-site-association",
          APPLE_TEAM_ID,
          appleLinks(APPLE_TEAM_ID),
        ],
      ];
      for (const [name, value, content] of files) {
        if (content) {
          mkdirSync(join(dir, ".well-known"), { recursive: true });
          writeFileSync(
            join(dir, ".well-known", name),
            JSON.stringify(content, null, 2)
          );
        } else if (value) {
          this.warn(`${name} was not written: its value has another shape`);
        }
      }
    },
  };
}

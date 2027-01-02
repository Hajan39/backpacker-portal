import { defineConfig } from "@playwright/test";
import app from "./playwright.app.config";

/** `npm run app:screens`: pictures of the app for both stores, in store/. */
export default defineConfig({ ...app, testMatch: "store-screens.ts" });

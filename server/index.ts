/**
 * The whole site as one Node server, for a host other than Vercel.
 * See docs/hosting.md. Vercel does not use this folder.
 */
import { resolve } from "node:path";
import { SITE } from "../api/_site.js";
import { filesIn } from "./files.js";
import { originOf, serve } from "./http.js";
import { site } from "./site.js";

const { SITE_URL, PORT = "3000", PROXIES = "1" } = process.env;
const origin = originOf(SITE_URL?.trim() || SITE);
const files = filesIn(resolve(import.meta.dirname, "..", "dist"));

// The functions load the pages they fill in from the site itself. Here these
// are files on the disk, so no request has to leave the server.
const outside = globalThis.fetch;
globalThis.fetch = (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  const file = url.origin === origin ? files(url.pathname) : null;
  return file ? Promise.resolve(file) : outside(input, init);
};

const server = serve(site(files), {
  origin,
  proxies: Number(PROXIES),
  listed: origin === SITE,
  // Some hosts give the path of a socket instead of a number.
}).listen(Number(PORT) || PORT, () =>
  console.log(`Serving ${origin} on ${PORT}`)
);

process.on("SIGTERM", () => server.close(() => process.exit(0)));

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { extname, join, sep } from "node:path";

const TYPES: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

export type Files = (path: string) => Response | null;

/**
 * The built site. Only what was there at the start is ever sent, by its exact
 * name, so an address cannot reach any other file of the server.
 */
export function filesIn(dir: string): Files {
  const known = new Map(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => {
        const file = join(entry.parentPath, entry.name);
        return [file.slice(dir.length).split(sep).join("/"), file];
      })
  );
  const read = new Map<string, { body: Buffer; etag: string }>();
  return (path) => {
    const file = known.get(path === "/" ? "/index.html" : path);
    if (!file) {
      return null;
    }
    let content = read.get(file);
    if (!content) {
      const body = readFileSync(file);
      const hash = createHash("sha256").update(body).digest("base64url");
      content = { body, etag: `"${hash.slice(0, 22)}"` };
      read.set(file, content);
    }
    return new Response(new Uint8Array(content.body), {
      headers: {
        "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
        ETag: content.etag,
      },
    });
  };
}

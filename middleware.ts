/**
 * Vercel middleware, only for the home page: assistants that ask for Markdown
 * get Markdown. It has to be here because "/" is a static file, which Vercel
 * serves before it looks at the rewrites in vercel.json.
 */
import { homeMarkdown, prefersMarkdown } from "./api/_site.js";

export const config = { matcher: ["/", "/index.md"] };

/** No answer means: go on and serve the page as usual. */
export default function middleware(req: Request): Response | undefined {
  if (new URL(req.url).pathname !== "/index.md" && !prefersMarkdown(req)) {
    return;
  }
  return new Response(homeMarkdown(), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
      Link: '<https://www.backpackerportal.com/>; rel="canonical"',
      Vary: "Accept",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

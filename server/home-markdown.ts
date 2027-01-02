import { homeMarkdown, prefersMarkdown } from "../api/_site.js";

/**
 * Assistants that ask for Markdown get the home page in Markdown. This comes
 * before the files, because "/" is one. No answer means: go on as usual.
 */
export function homeAsMarkdown(req: Request): Response | undefined {
  const { pathname } = new URL(req.url);
  if (pathname !== "/index.md" && !(pathname === "/" && prefersMarkdown(req))) {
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

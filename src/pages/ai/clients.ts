/** Where assistants connect; the same address as in api/mcp.ts. */
export const SERVER = "https://www.backpackerportal.com/mcp";

/**
 * The day somebody really connected this client to the live server and got
 * current adverts back. Try again and change it when the server changes; a
 * client that was not tried belongs among the others on the page.
 */
export const TESTED_ON = "2026-12-25";
export const COMMAND = `claude mcp add --transport http backpacker-portal ${SERVER}`;

/** Official help, for terms that change without us knowing. */
export const OTHERS = [
  {
    key: "claude",
    help: "https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp",
  },
  {
    key: "gemini",
    help: "https://support.google.com/gemini/answer/17209137",
  },
] as const;

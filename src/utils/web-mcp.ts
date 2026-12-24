/**
 * WebMCP: offers the tools of our MCP server (api/mcp.ts) to an assistant built
 * into the browser. They are public and read-only, and both their description
 * and their work come from the server, so there is one definition of each.
 *
 * The draft moved the entry point from `navigator.modelContext` to
 * `document.modelContext` and then, in another shape, to `window.toolManager`.
 * Browsers have different ones. Without any, nothing is even loaded.
 */
const CARD = "/.well-known/mcp/server-card.json";
const ENDPOINT = "/mcp";
const TIMEOUT_MS = 15_000;

type ServerTool = {
  name: string;
  title: string;
  description: string;
  inputSchema: object;
  annotations: { readOnlyHint: boolean };
};
type Execute = (
  input?: object,
  options?: { signal?: AbortSignal }
) => Promise<object>;
type Registry = {
  registerTool: (tool: object) => unknown;
  waitForToolsUntil?: (ready: Promise<unknown>) => void;
};
type Holder = { modelContext?: Registry; toolManager?: Registry };

const caller =
  (name: string): Execute =>
  async (input, options) => {
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    const signal = options?.signal;
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: input ?? {} },
      }),
      signal:
        signal instanceof AbortSignal
          ? AbortSignal.any([signal, timeout])
          : timeout,
    });
    const { result, error } = (await response.json()) as {
      result?: object;
      error?: { message?: string } | string;
    };
    if (!result) {
      throw new Error(
        (typeof error === "string" ? error : error?.message) ?? "No answer"
      );
    }
    return result;
  };

/** The shape of `modelContext`. */
const earlier = (tool: ServerTool) => ({
  name: tool.name,
  title: tool.title,
  description: tool.description,
  inputSchema: tool.inputSchema,
  // Adverts are written by strangers.
  annotations: { ...tool.annotations, untrustedContentHint: true },
  execute: caller(tool.name),
});

/** The shape of `toolManager`. */
const current = (tool: ServerTool) => ({
  name: tool.name,
  naturalLanguageProperties: {
    title: tool.title,
    description: tool.description,
    inputSchema: tool.inputSchema,
    outputSchema: {
      type: "object",
      properties: {
        content: { type: "array", description: "The answer as Markdown" },
        structuredContent: { type: "object", description: "The same as data" },
        isError: { type: "boolean" },
      },
    },
    annotations: {
      effectHint: tool.annotations.readOnlyHint ? "none" : "unknown",
      outputTrustHint: "untrusted",
      audienceHint: "user",
    },
  },
  execute: caller(tool.name),
});

async function register(
  registry: Registry,
  shape: (tool: ServerTool) => object,
  loading: Promise<ServerTool[]>
): Promise<void> {
  for (const tool of await loading) {
    try {
      await registry.registerTool(shape(tool));
    } catch {
      // Two entry points may share one list, where each name fits once.
    }
  }
}

export async function installWebMcp(): Promise<void> {
  const { toolManager } = window as Holder;
  const contexts = new Set(
    [(document as Holder).modelContext, (navigator as Holder).modelContext]
      .filter((context) => context !== undefined)
      .filter((context) => typeof context.registerTool === "function")
  );
  if (!toolManager && contexts.size === 0) {
    return;
  }
  const loading = fetch(CARD, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    .then((response) => response.json())
    .then(({ tools }: { tools: ServerTool[] }) => tools);
  const done = (async () => {
    if (toolManager) {
      await register(toolManager, current, loading);
    }
    for (const context of contexts) {
      await register(context, earlier, loading);
    }
  })().catch((error: unknown) => {
    // An extra for assistants; the site works without it.
    console.warn("WebMCP tools are not available:", error);
  });
  toolManager?.waitForToolsUntil?.(done);
  await done;
}

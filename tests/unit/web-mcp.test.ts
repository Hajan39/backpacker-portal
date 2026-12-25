import { afterEach, beforeEach, expect, it, vi } from "vitest";
import mcp from "../../api/mcp";
import { installWebMcp } from "../../src/utils/web-mcp";

/* Against the real server code, so the two cannot drift apart. */

type Tool = {
  name: string;
  description?: string;
  inputSchema?: { type: string };
  naturalLanguageProperties?: {
    description: string;
    inputSchema: { type: string };
    outputSchema: { type: string };
    annotations: { effectHint: string };
  };
  execute: (input?: object, options?: object) => Promise<{
    isError?: boolean;
    content: { text: string }[];
  }>;
};

const NAMES = ["search_jobs", "get_job", "job_overview", "search_listings", "travel_work_guides"];
const fetched = vi.fn();

/** Like a browser: a name fits once, and refusals come as a rejection. */
function registry() {
  const tools = new Map<string, Tool>();
  return {
    tools,
    registerTool: (tool: Tool) => {
      if (tools.has(tool.name)) {
        return Promise.reject(new DOMException("taken", "InvalidStateError"));
      }
      tools.set(tool.name, tool);
      return Promise.resolve();
    },
  };
}
const offer = (where: object, name: string, value: unknown) =>
  Object.defineProperty(where, name, { value, configurable: true });

beforeEach(() => {
  fetched.mockImplementation((path: string, init?: RequestInit) =>
    mcp(
      new Request(
        path === "/mcp" ? "https://site.test/api/mcp" : "https://site.test/api/mcp?card",
        { method: init?.method, headers: init?.headers, body: init?.body }
      )
    )
  );
  vi.stubGlobal("fetch", fetched);
});
afterEach(() => {
  fetched.mockReset();
  vi.unstubAllGlobals();
  for (const [where, name] of [
    [navigator, "modelContext"],
    [document, "modelContext"],
    [window, "toolManager"],
  ] as const) {
    Reflect.deleteProperty(where, name);
  }
});

it("loads nothing in a browser without WebMCP", async () => {
  await installWebMcp();
  expect(fetched).not.toHaveBeenCalled();
});

it("registers every tool with navigator.modelContext", async () => {
  const context = registry();
  offer(navigator, "modelContext", context);
  await installWebMcp();
  expect([...context.tools.keys()]).toEqual(NAMES);
  for (const tool of context.tools.values()) {
    expect(tool.description).toBeTruthy();
    expect(tool.inputSchema?.type).toBe("object");
    expect(tool.execute).toBeTypeOf("function");
  }
});

it("registers every tool with window.toolManager", async () => {
  const waitForToolsUntil = vi.fn();
  const manager = { ...registry(), waitForToolsUntil };
  offer(window, "toolManager", manager);
  await installWebMcp();
  expect(waitForToolsUntil).toHaveBeenCalledOnce();
  expect([...manager.tools.keys()]).toEqual(NAMES);
  for (const { naturalLanguageProperties: about } of manager.tools.values()) {
    expect(about?.description).toBeTruthy();
    expect(about?.inputSchema.type).toBe("object");
    expect(about?.outputSchema.type).toBe("object");
    expect(about?.annotations.effectHint).toBe("none");
  }
});

it("copes with two entry points to the same list", async () => {
  const context = registry();
  offer(navigator, "modelContext", context);
  offer(document, "modelContext", { ...context });
  await installWebMcp();
  expect([...context.tools.keys()]).toEqual(NAMES);
});

it("answers through the server, mistakes included", async () => {
  const context = registry();
  offer(navigator, "modelContext", context);
  await installWebMcp();
  const guides = context.tools.get("travel_work_guides") as Tool;
  expect((await guides.execute()).content[0].text).toContain("/guides/");
  const wrong = await guides.execute({ slug: "nowhere" });
  expect(wrong.isError).toBe(true);
  const stop = new AbortController();
  stop.abort();
  fetched.mockImplementation((_: string, init: RequestInit) =>
    init.signal?.aborted ? Promise.reject(init.signal.reason) : null
  );
  await expect(guides.execute({}, { signal: stop.signal })).rejects.toThrow();
});

it("does not disturb the page when the server is down", async () => {
  offer(navigator, "modelContext", registry());
  fetched.mockRejectedValue(new Error("offline"));
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  await installWebMcp();
  expect(warn).toHaveBeenCalledOnce();
});

import { expect, test } from "@playwright/test";
import mcp from "../../api/mcp";

/* What an assistant in the browser finds, answered by the real server code. */

type Seen = { tools: { name: string; execute: (input: object) => unknown }[] };

test("offers tools to an assistant in the browser", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const tools: object[] = [];
    Object.assign(window, { seen: { tools } });
    Object.defineProperty(navigator, "modelContext", {
      value: { registerTool: (tool: object) => void tools.push(tool) },
    });
  });
  for (const [path, query] of [
    ["**/.well-known/mcp/server-card.json", "?card"],
    ["**/mcp", ""],
  ]) {
    await page.route(path, async (route) => {
      const answer = await mcp(
        new Request(`http://site.test/api/mcp${query}`, {
          method: route.request().method(),
          body: route.request().postData(),
        })
      );
      await route.fulfill({
        status: answer.status,
        contentType: "application/json",
        body: await answer.text(),
      });
    });
  }
  await page.goto("/");
  await page.waitForFunction(
    () => (window as unknown as { seen: Seen }).seen.tools.length === 4
  );
  const answer = await page.evaluate(() =>
    (window as unknown as { seen: Seen }).seen.tools
      .find(({ name }) => name === "travel_work_guides")
      ?.execute({})
  );
  expect(JSON.stringify(answer)).toContain("/guides/");
  expect(errors).toEqual([]);
});

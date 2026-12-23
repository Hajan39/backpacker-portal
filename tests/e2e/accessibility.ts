import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

/** WCAG 2.2 level AA, as far as a machine can tell, in both colour modes. */
export async function problems(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return violations.flatMap((v) =>
    v.nodes.map((n) => {
      const data = n.any[0]?.data as
        | { fgColor?: string; bgColor?: string; contrastRatio?: number }
        | undefined;
      const contrast = data?.fgColor
        ? ` ${data.fgColor} on ${data.bgColor} = ${data.contrastRatio}`
        : "";
      return `${v.id}${contrast}: ${n.html.slice(0, 200)}`;
    })
  );
}

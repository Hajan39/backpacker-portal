import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** docs/legal-rules.md, the rules marked with (T). */
const read = (file: string) => readFileSync(file, "utf8");
const texts = (language: string) =>
  JSON.parse(read(`public/locales/${language}/translation.json`));

describe("forms", () => {
  it.each([
    "src/components/forms/auth/register-form.tsx",
    "src/components/forms/auth/login-form.tsx",
    "src/components/forms/jobs/apply-job-form.tsx",
    "src/components/jobs/job-alert-form.tsx",
    "src/components/common/newsletter-signup.tsx",
    "src/pages/info/contact-page.tsx",
  ])("%s says what the data are for", (file) => {
    expect(read(file)).toContain("<DataNote");
  });
});

describe("the privacy policy", () => {
  it.each(["en", "cs", "es"])("has every required part in %s", (language) => {
    const { privacy } = texts(language);
    const { controller, basis, keeping, transfers, sharing, rights } = privacy;
    expect(controller.text).toMatch(/\{\{name\}\}.*\{\{id\}\}.*\{\{address\}\}/);
    expect(Object.keys(basis)).toEqual(
      expect.arrayContaining(["contract", "consent", "interest", "law", "required"])
    );
    expect(Object.keys(keeping).length).toBeGreaterThan(3);
    expect(transfers.text).toBeTruthy();
    expect(Object.keys(sharing)).toEqual(
      expect.arrayContaining(["serviceProviders", "email", "errors", "analytics", "maps", "members"])
    );
    expect(Object.keys(rights)).toEqual(
      expect.arrayContaining([
        "access",
        "correction",
        "deletion",
        "restriction",
        "portability",
        "objection",
        "withdraw",
        "complaint",
      ])
    );
    expect(rights.complaint.description).toContain("uoou.gov.cz");
  });
});

describe("the terms", () => {
  it.each(["en", "cs"])("name the operator, reports and disputes in %s", (language) => {
    const { sections } = texts(language).terms;
    expect(sections.operator.who).toMatch(/\{\{name\}\}.*\{\{id\}\}/);
    expect(sections.moderation.appeal).toBeTruthy();
    expect(sections.consumers.withdrawal).toContain("14");
    expect(sections.consumers.adr).toContain("adr.coi.gov.cz");
    expect(JSON.stringify(sections)).not.toContain("ec.europa.eu/consumers/odr");
  });
});

it("shows an advert of a partner only with its label and its price", () => {
  const card = read("src/components/ads/ad-card.tsx");
  expect(card).toContain('t("ads.label")');
  expect(card).toContain("{advertiser}");
  expect(card).toContain("t(`ads.${kind}`)");
  expect(card).toContain('rel="sponsored');
});

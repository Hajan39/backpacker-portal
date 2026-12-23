import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import i18n from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { type Contract, EMPTY_CONTRACT } from "./contract";
import { ContractSheet } from "./contract-sheet";
import { RegionSteps } from "./region-steps";

vi.unmock("react-i18next");

const load = (lng: string) =>
  JSON.parse(readFileSync(`public/locales/${lng}/carsale.json`, "utf8"));
const instance = i18n.createInstance();

beforeAll(async () => {
  await instance.use(initReactI18next).init({
    lng: "cs",
    fallbackLng: "en",
    resources: { cs: { carsale: load("cs") }, en: { carsale: load("en") } },
    interpolation: { escapeValue: false },
  });
});

const show = (node: React.ReactNode) =>
  render(<I18nextProvider i18n={instance}>{node}</I18nextProvider>);

const FULL: Contract = {
  sellerName: "Seller Example",
  sellerAddress: "1 Sale Street",
  sellerContact: "seller@example.com",
  buyerName: "Buyer Example",
  buyerAddress: "2 Buy Road",
  buyerContact: "buyer@example.com",
  make: "Toyota",
  model: "Hiace",
  year: "2008",
  vin: "TESTVIN123",
  registration: "ABC123",
  odometer: "250000",
  unit: "km",
  price: "4500",
  currency: "AUD",
  date: "2026-12-23",
  time: "14:30",
  defects: "Cracked mirror",
  included: "Spare wheel",
};

const fields = (container: HTMLElement) =>
  [...container.querySelectorAll("[data-field]")].map((el) => [
    el.getAttribute("data-field"),
    el.textContent,
  ]);

describe("ContractSheet", () => {
  it("leaves every empty field as a line to fill in", () => {
    const { container } = show(
      <ContractSheet bilingual={false} contract={EMPTY_CONTRACT} />
    );
    const all = fields(container);
    // Every field except the unit and the currency has its own line.
    expect(all).toHaveLength(Object.keys(EMPTY_CONTRACT).length - 2);
    expect(all.every(([, text]) => text === "")).toBe(true);
    expect(container.textContent).toContain(load("cs").sheet.notice);
    expect(container.textContent).not.toContain(load("en").sheet.notice);
  });

  it("prints everything that was typed, in both languages", () => {
    const { container } = show(<ContractSheet bilingual contract={FULL} />);
    const values = Object.fromEntries(fields(container));
    expect(values.odometer).toBe("250000 km");
    expect(values.price).toBe("4500 AUD");
    expect(values.defects).toBe("Cracked mirror");
    expect(values.sellerName).toBe("Seller Example");
    expect(Object.values(values).every(Boolean)).toBe(true);
    expect(container.textContent).toContain(load("cs").sheet.notice);
    expect(container.textContent).toContain(load("en").sheet.notice);
  });
});

describe("RegionSteps", () => {
  it("shows the source and the check date beside a fact", () => {
    const source = "https://www.gov.uk/example";
    show(
      <RegionSteps
        region={{
          id: "test",
          country: "GB",
          authorities: [],
          // Made up for the test.
          facts: [
            {
              side: "seller",
              key: "proofToBuyer",
              answers: "papers",
              source,
              checked: "2026-12-23",
            },
          ],
        }}
      />
    );
    expect(screen.getByRole("link", { name: source })).toHaveAttribute(
      "href",
      source
    );
    expect(screen.getByText(/23\. 12\. 2026/)).toBeInTheDocument();
    // The answered question goes; the others stay listed as open.
    const { steps } = load("cs");
    expect(screen.queryByText(steps.seller.papers)).not.toBeInTheDocument();
    expect(screen.getByText(steps.seller.report)).toBeInTheDocument();
  });
});

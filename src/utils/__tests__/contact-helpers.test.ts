import { describe, expect, it } from "vitest";
import {
  getGeneralEmail,
  getLocalizedContactInfo,
  getPrivacyEmail,
  getSupportEmail,
} from "../contact-helpers";

describe("getLocalizedContactInfo", () => {
  it("has an address for every language of the site", () => {
    for (const language of ["de", "ja", "zh"]) {
      expect(getLocalizedContactInfo(language).address.full).toBe(
        getLocalizedContactInfo("en").address.full
      );
    }
  });

  it("returns English contact info by default", () => {
    const info = getLocalizedContactInfo();
    expect(info.email.general).toContain("@");
    expect(info.email.support).toContain("@");
    expect(info.phone.main).toBeTruthy();
    expect(info.address.street).toBeTruthy();
    expect(info.address.city).toBe("Povrly");
    expect(info.address.full).toContain("Povrly");
    expect(info.company.name).toBe("BackpackerPortal");
  });

  it("returns Czech contact info", () => {
    const info = getLocalizedContactInfo("cs");
    expect(info.address.city).toBe("Povrly");
    expect(info.address.country).toBe("Česká republika");
  });

  it("returns Spanish contact info", () => {
    const info = getLocalizedContactInfo("es");
    expect(info.address.city).toBe("Povrly");
    expect(info.address.country).toBe("República Checa");
  });

  it("includes all email types", () => {
    const info = getLocalizedContactInfo();
    expect(info.email.general).toBeTruthy();
    expect(info.email.support).toBeTruthy();
    expect(info.email.business).toBeTruthy();
    expect(info.email.feedback).toBeTruthy();
    expect(info.email.privacy).toBeTruthy();
    expect(info.email.legal).toBeTruthy();
  });

  it("includes business hours", () => {
    const info = getLocalizedContactInfo();
    expect(info.businessHours.weekdays).toContain("Mon-Fri");
    expect(info.businessHours.timezone).toBe("CET");
  });
});

describe("getPrivacyEmail", () => {
  it("returns privacy email address", () => {
    const email = getPrivacyEmail();
    expect(email).toContain("privacy");
    expect(email).toContain("@");
  });
});

describe("getSupportEmail", () => {
  it("returns support email address", () => {
    const email = getSupportEmail();
    expect(email).toContain("support");
    expect(email).toContain("@");
  });
});

describe("getGeneralEmail", () => {
  it("returns general email address", () => {
    const email = getGeneralEmail();
    expect(email).toContain("@");
  });
});

import { describe, expect, it } from "vitest";
import { detectCategory, isOutOfSeason, isTravelJob } from "./relevance.ts";

type Case = [string, boolean, Partial<Parameters<typeof isTravelJob>[0]>?];

const cases: Case[] = [
  [
    "Athletic Trainer",
    false,
    { description: "Occasional weekend work and travel required throughout the year." },
  ],
  ["Athletic Trainer", true, { description: "Join our Work and Travel program." }],
  [
    "Athletic Trainer",
    true,
    { description: "Summer camp role. Weekend work and travel required." },
  ],
  ["Fruit Pickers Wanted", true],
  ["Seasonal Farm Hand", true],
  ["Ski Resort Lift Operator", true],
  ["Backpacker Hostel Receptionist", true],
  ["Au Pair for family of four", true],
  ["Summer Camp Counselor", true],
  ["Tour Guide - South Island", true],
  ["WWOOF host: organic garden", true],
  ["Harvest Workers", true],
  ["Bartender", true],
  ["Kitchen Hand", true],
  ["Vineyard Labourer", true],
  ["Deckhand", true],
  ["Housekeeper at alpine lodge", true],
  ["Hostel Manager", true],
  // An aged-care home that is called a hostel, and a year of an engineering degree.
  ["Registered Nurse - Oolong Hostel", false],
  ["Industry Placement - Structures", false, { description: "Our summer camp" }],
  ["Industry Placement, Ski Resort", true],
  ["Seasonal Lift Technician", true],
  ["Farm Manager", true, { description: "Working holiday visas welcome" }],
  ["Sales Assistant", false, { description: "Seasonal position over summer" }],
  ["Sales Assistant, Ski Resort", true],
  ["Seasonal Driver Helper", false],
  ["Seasonal Surgical Technologist", false],
  ["Team Member - State Farm Agent", false],
  ["Manager", false, { description: "You are open to working holidays" }],
  ["Chef", true, { description: "Join us for the ski season" }],
  ["Restoration Technician at Aerotek", false],
  [
    "Restoration Technician",
    false,
    { description: "Seasonal peaks, strong skills, outdoor work" },
  ],
  ["Software Developer", false, { description: "Our ski resort clients" }],
  ["Senior Accountant", false],
  ["Nurse Practitioner", false, { description: "Career in care" }],
  ["Mechanical Engineer", false],
  ["Marketing Manager", false, { description: "Hotel group" }],
  ["Director of Operations", false],
  ["Data Analyst", false, { tags: ["adventure"] }],
  ["Career Advisor", false, { description: "Great communication skills" }],
  ["Skills Trainer", false],
  ["Barrister", false],
  ["Campaign Coordinator", false],
  ["Office Administrator", false],
  ["Cook", false, { contractType: "permanent" }],
  ["Cook", true, { contractType: "permanent", salaryFrequency: "hourly" }],
  [
    "Payroll Clerk",
    false,
    { description: "Seasonal work", contractType: "permanent" },
  ],
];

describe("isTravelJob", () => {
  it.each(cases)("%s → %s", (title, expected, extra) => {
    expect(isTravelJob({ title, ...extra })).toBe(expected);
  });
});

describe("isOutOfSeason", () => {
  it.each([
    ["Christmas Set Photographer - Stroud Mall", "2027-01-01", true],
    ["Xmas Casual", "2026-08-31", true],
    ["Christmas Set Photographer - Stroud Mall", "2026-09-01", false],
    ["Christmas Casual", "2026-12-31", false],
    ["Chef, Christmas Island", "2027-01-01", false],
    ["Fruit Picker", "2027-01-01", false],
  ])("%s on %s → %s", (title, day, expected) => {
    expect(isOutOfSeason(title, new Date(day))).toBe(expected);
  });
});

describe("detectCategory", () => {
  it.each([
    ["Career Coach", "Improve your skills", "other"],
    ["Fruit Picking Team", "", "agriculture"],
    ["Instructor", "Free staff cafe near a hostel", "education"],
    ["Ski Patrol", "Meals at the cafe", "tourism"],
    ["Barista", "Near a farm", "hospitality"],
    ["Aged Care Worker", "", "healthcare"],
    ["Waiters and waitresses", "", "hospitality"],
  ])("%s → %s", (title, description, expected) => {
    expect(detectCategory(title, description)).toBe(expected);
  });
});

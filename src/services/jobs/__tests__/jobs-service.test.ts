import { beforeEach, describe, expect, it, vi } from "vitest";

// Build the mock Supabase chain before importing the service
const mockSingle = vi.fn();
const mockRange = vi.fn((): any => ({ data: [], error: null }));
const mockIlike = vi.fn((): any => ({
  ilike: (): any => mockIlike(),
  eq: (): any => mockEq(),
  or: (): any => ({ range: mockRange, data: [], error: null }),
  range: mockRange,
  order: (): any => mockOrder(),
}));
const mockOr = vi.fn((): any => ({ range: mockRange }));
const mockEq = vi.fn((): any => ({
  single: mockSingle,
  eq: (): any => mockEq(),
  order: (): any => mockOrder(),
  range: mockRange,
  select: vi.fn(() => ({ single: mockSingle })),
  not: (): any => ({ not: (): any => ({ order: (): any => mockOrder() }) }),
}));
const mockNot = vi.fn((): any => ({
  not: (): any => ({ order: (): any => mockOrder() }),
}));
const mockOrder = vi.fn((): any => ({
  eq: (): any => mockEq(),
  ilike: (): any => mockIlike(),
  or: mockOr,
  range: mockRange,
  data: [],
  error: null,
}));
const mockSelect = vi.fn((): any => ({
  eq: (): any => mockEq(),
  order: (): any => mockOrder(),
  single: mockSingle,
  not: mockNot,
}));
const mockInsert = vi.fn(() => ({
  select: vi.fn(() => ({ single: mockSingle })),
}));
const mockUpdate = vi.fn(() => ({
  eq: vi.fn(() => ({
    select: vi.fn(() => ({ single: mockSingle })),
    eq: vi.fn(() => ({ select: vi.fn(() => ({ single: mockSingle })) })),
  })),
}));
const mockDelete = vi.fn(() => ({
  eq: (): any => mockEq(),
}));
const mockFrom = vi.fn(() => ({
  select: mockSelect,
  insert: mockInsert,
  update: mockUpdate,
  delete: mockDelete,
}));

vi.mock("@/settings/supabase", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...(args as [])),
    rpc: vi.fn().mockResolvedValue({ data: [], error: null }),
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
    },
  },
}));

// Mock geocoding so createJob tests don't need network
vi.mock("@/services/geocoding/geocoding-service", () => ({
  geocodeLocation: vi.fn().mockResolvedValue(null),
}));

import { geocodeLocation } from "@/services/geocoding/geocoding-service";
import { JobsService } from "../jobs-service";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const mockUser = {
  id: "user-123",
  email: "user@example.com",
  app_metadata: {},
  user_metadata: {},
  aud: "authenticated",
  created_at: new Date().toISOString(),
} as any;

const mockJob = {
  id: "job-1",
  author_id: "user-123",
  title: "Farm Worker",
  location: "Byron Bay, NSW",
  company: "Green Farm Co",
  salary: "25/hr",
  description: "Picking fruit on a sunny farm.",
  category: "agriculture",
  duration: "3 months",
  accommodation: true,
  tags: ["fruit-picking"],
  latitude: null,
  longitude: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

beforeEach(() => {
  vi.clearAllMocks();
  mockSingle.mockReset();
});

// =====================================================
// getAllJobs
// =====================================================

/** A query builder that records every call and resolves to `result`. */
function recorder(result: Record<string, unknown>) {
  const calls: unknown[][] = [];
  const builder: any = new Proxy(
    {},
    {
      get(_target, name: string) {
        if (name === "then") {
          return (resolve: (value: unknown) => void) => resolve(result);
        }
        return (...args: unknown[]) => {
          calls.push([name, ...args]);
          return builder;
        };
      },
    }
  );
  return { builder, calls };
}

describe("JobsService.getAllJobs", () => {
  it("fetches all jobs without filters", async () => {
    const { builder, calls } = recorder({ data: [mockJob], error: null });
    mockOrder.mockReturnValueOnce(builder);

    const result = await JobsService.getAllJobs();

    expect(mockFrom).toHaveBeenCalledWith("jobs");
    expect(result).toEqual([mockJob]);
    expect(calls).toEqual([
      ["eq", "listed", true],
      ["or", expect.stringMatching(/^valid_until\.is\.null,valid_until\.gte\.\d{4}-/)],
    ]);
  });

  it("applies category filter via ilike", async () => {
    const { builder, calls } = recorder({ data: [mockJob], error: null });
    mockOrder.mockReturnValueOnce(builder);

    await JobsService.getAllJobs({
      category: "agriculture",
      limit: 10,
      offset: 0,
    });

    expect(calls).toContainEqual(["ilike", "category", "%agriculture%"]);
    expect(calls).toContainEqual(["range", 0, 9]);
  });

  it("filters by country and requires every perk", async () => {
    const { builder, calls } = recorder({ data: [], error: null });
    mockOrder.mockReturnValueOnce(builder);

    await JobsService.getAllJobs({
      country: "AU",
      perks: ["accommodation", "ski"],
    });

    expect(calls).toContainEqual(["eq", "listed", true]);
    expect(calls).toContainEqual(["eq", "country", "AU"]);
    expect(calls).toContainEqual([
      "contains",
      "perks",
      ["accommodation", "ski"],
    ]);
  });

  it("throws on supabase error", async () => {
    const { builder } = recorder({
      data: null,
      error: { message: "DB connection lost" },
    });
    mockOrder.mockReturnValueOnce(builder);

    await expect(JobsService.getAllJobs()).rejects.toThrow(
      "Failed to fetch jobs: DB connection lost"
    );
  });
});

describe("JobsService public queries only return listed jobs", () => {
  it("counts listed jobs with the same filters", async () => {
    const { builder, calls } = recorder({ count: 7, error: null });
    mockSelect.mockReturnValueOnce(builder);

    expect(await JobsService.countJobs({ country: "NZ" })).toBe(7);
    expect(calls).toContainEqual(["eq", "listed", true]);
    expect(calls).toContainEqual(["eq", "country", "NZ"]);
  });

  it("maps only listed jobs", async () => {
    const { builder, calls } = recorder({ data: [], error: null });
    mockSelect.mockReturnValueOnce(builder);

    await JobsService.getJobsForMap({ perks: ["summer"] });

    expect(calls).toContainEqual(["eq", "listed", true]);
    expect(calls).toContainEqual(["contains", "perks", ["summer"]]);
  });

  it("looks saved jobs up among listed jobs", async () => {
    const { builder, calls } = recorder({ data: [mockJob], error: null });
    mockSelect.mockReturnValueOnce(builder);

    await JobsService.getJobsByIds(["job-1"]);

    expect(calls).toContainEqual(["in", "id", ["job-1"]]);
    expect(calls).toContainEqual(["eq", "listed", true]);
  });

  it("shows the owner all of their jobs", async () => {
    const { builder, calls } = recorder({ data: [], error: null });
    mockSelect.mockReturnValueOnce(builder);

    await JobsService.getMyJobs(mockUser);

    expect(calls.map((call) => call[1])).not.toContain("listed");
  });
});

// =====================================================
// getJobById
// =====================================================

describe("JobsService.getJobById", () => {
  it("returns job when found", async () => {
    mockSingle.mockResolvedValueOnce({ data: mockJob, error: null });

    const result = await JobsService.getJobById("job-1");

    expect(mockFrom).toHaveBeenCalledWith("jobs");
    expect(result).toEqual(mockJob);
  });

  it("returns null when job is not found (PGRST116)", async () => {
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST116", message: "Not found" },
    });

    const result = await JobsService.getJobById("nonexistent-id");

    expect(result).toBeNull();
  });

  it("throws on other supabase errors", async () => {
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST500", message: "Internal server error" },
    });

    await expect(JobsService.getJobById("job-1")).rejects.toThrow(
      "Failed to fetch jobs: Internal server error"
    );
  });
});

// =====================================================
// createJob
// =====================================================

describe("JobsService.createJob", () => {
  const newJobData = {
    title: "Farm Worker",
    location: "Byron Bay, NSW",
    company: "Green Farm Co",
    author_id: "user-123",
    salary: 25,
    description: "Picking fruit.",
    category: "agriculture",
    duration: "3 months",
    accommodation: true,
    tags: ["fruit-picking"],
  };

  it("throws when user is not authenticated", async () => {
    await expect(
      JobsService.createJob(newJobData, null, null)
    ).rejects.toThrow();
  });

  it("creates a job successfully", async () => {
    mockSingle.mockResolvedValueOnce({ data: mockJob, error: null });

    const result = await JobsService.createJob(newJobData, mockUser, null);

    expect(mockFrom).toHaveBeenCalledWith("jobs");
    expect(result).toEqual(mockJob);
  });

  it("throws on supabase insert error", async () => {
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { message: "Insert failed" },
    });

    await expect(
      JobsService.createJob(newJobData, mockUser, null)
    ).rejects.toThrow("Failed to create job: Insert failed");
  });

  it("includes author_id from current user", async () => {
    mockSingle.mockResolvedValueOnce({ data: mockJob, error: null });

    await JobsService.createJob(newJobData, mockUser, null);

    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({ author_id: "user-123" })
    );
  });
});

describe("JobsService.createJob field pass-through", () => {
  it("stores salary details, employment type and a default expiry", async () => {
    mockSingle.mockResolvedValueOnce({ data: mockJob, error: null });

    await JobsService.createJob(
      {
        title: "Cook",
        location: "Cairns",
        company: "Reef Cafe",
        author_id: "user-123",
        salary: 30,
        salary_amount: 30,
        salary_currency: "AUD",
        salary_frequency: "hourly",
        employment_type: "PART_TIME",
        description: "Cooking.",
        category: "hospitality",
        duration: "seasonal",
      },
      mockUser,
      null
    );

    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        salary_amount: 30,
        salary_currency: "AUD",
        salary_frequency: "hourly",
        employment_type: "PART_TIME",
        valid_until: expect.stringMatching(ISO_DATE),
      })
    );
  });
});

describe("JobsService.updateJob coordinates", () => {
  it("does not geocode or clear coordinates for an unchanged location", async () => {
    mockSingle
      .mockResolvedValueOnce({ data: mockJob, error: null })
      .mockResolvedValueOnce({ data: mockJob, error: null });

    await JobsService.updateJob(
      "job-1",
      { title: "New title", location: mockJob.location },
      mockUser,
      null
    );

    expect(geocodeLocation).not.toHaveBeenCalled();
    expect(mockUpdate).toHaveBeenCalledWith({
      title: "New title",
      location: mockJob.location,
    });
  });

  it("keeps old coordinates when geocoding the new location fails", async () => {
    mockSingle
      .mockResolvedValueOnce({ data: mockJob, error: null })
      .mockResolvedValueOnce({ data: mockJob, error: null });

    await JobsService.updateJob(
      "job-1",
      { location: "Nowhere" },
      mockUser,
      null
    );

    expect(mockUpdate).toHaveBeenCalledWith({ location: "Nowhere" });
  });
});

describe("JobsService.applyForJob after withdrawing", () => {
  it("revives the withdrawn application instead of inserting", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    mockSingle
      .mockResolvedValueOnce({ data: mockJob, error: null })
      .mockResolvedValueOnce({
        data: { id: "app-1", status: "WITHDRAWN" },
        error: null,
      })
      .mockResolvedValueOnce({ data: { id: "app-1" }, error: null });

    await JobsService.applyForJob(
      "job-1",
      { job_id: "job-1", applicant_id: "user-123", cover_letter: "Again" },
      mockUser
    );

    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: "PENDING", cover_letter: "Again" })
    );
    expect(mockInsert).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

// =====================================================
// getMyJobs
// =====================================================

describe("JobsService.getMyJobs", () => {
  it("throws when user is not authenticated", async () => {
    await expect(JobsService.getMyJobs(null)).rejects.toThrow();
  });

  it("returns jobs for the authenticated user", async () => {
    const mockEqResult = {
      order: vi.fn().mockResolvedValue({ data: [mockJob], error: null }),
    };
    const mockIs = vi.fn(() => ({
      eq: vi.fn().mockReturnValue(mockEqResult),
    }));
    mockSelect.mockReturnValueOnce({ is: mockIs });

    const result = await JobsService.getMyJobs(mockUser);

    expect(mockFrom).toHaveBeenCalledWith("jobs");
    expect(mockIs).toHaveBeenCalledWith("closed_at", null);
    expect(result).toEqual([mockJob]);
  });

  it("throws on supabase error", async () => {
    const mockEqResult = {
      order: vi
        .fn()
        .mockResolvedValue({ data: null, error: { message: "Fetch failed" } }),
    };
    const mockIs = vi.fn(() => ({
      eq: vi.fn().mockReturnValue(mockEqResult),
    }));
    mockSelect.mockReturnValueOnce({ is: mockIs });

    await expect(JobsService.getMyJobs(mockUser)).rejects.toThrow(
      "Failed to fetch jobs: Fetch failed"
    );
  });
});

// =====================================================
// deleteJob
// =====================================================

describe("JobsService.deleteJob", () => {
  it("throws when user is not authenticated", async () => {
    await expect(JobsService.deleteJob("job-1", null, null)).rejects.toThrow();
  });

  it("throws when job is not found", async () => {
    // getJobById will return null (PGRST116)
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST116", message: "Not found" },
    });

    await expect(
      JobsService.deleteJob("nonexistent", mockUser, null)
    ).rejects.toThrow("Job not found");
  });

  it("throws when user does not own the job", async () => {
    // getJobById returns a job owned by someone else
    mockSingle.mockResolvedValueOnce({
      data: { ...mockJob, author_id: "other-user-456" },
      error: null,
    });

    await expect(
      JobsService.deleteJob("job-1", mockUser, null)
    ).rejects.toThrow();
  });
});

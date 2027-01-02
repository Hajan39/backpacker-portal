import type { User } from "@supabase/supabase-js";
import { geocodeLocation } from "@/services/geocoding/geocoding-service";
import { deliverNotifications } from "@/services/notifications/notifications-service";
import { supabase } from "@/settings/supabase";
import type { TablesUpdate } from "@/types/database.types";
import type {
  Application,
  ApplicationWithDetails,
  CreateApplicationData,
  CreateJobData,
  Job,
  JobFacets,
  JobFilters,
  JobsServiceError,
  UpdateJobData,
} from "@/types/jobs";
import type { UserProfile } from "@/types/user";
import {
  AuthorizationError,
  assertOwnership,
  requireAuthentication,
} from "@/utils/auth-utils";
import { pickVaried } from "@/utils/job-picks";
import { cleanSearchTerm } from "@/utils/postgrest";
import {
  fetchOne,
  handleNetworkError,
  pickDefined,
} from "@/utils/supabase-helpers";

/**
 * Jobs Service with authentication-based access control and Supabase integration
 * - Read operations (getAllJobs, getJobById) - available to all users
 * - Write operations (createJob, updateJob, deleteJob) - requires authentication
 */
// How long a posting stays valid when the poster gives no expiry date.
export const DEFAULT_VALIDITY_DAYS = 60;
// Everything a job card shows; descriptions would only slow the home page down.
const CARD_COLUMNS =
  "id,title,company,location,country,category,duration,perks,salary,salary_amount,salary_currency,salary_frequency,source,apply_url,created_at,valid_until";
const PICK_PERKS = ["accommodation", "working_holiday", "no_experience", "ski"];
const PICK_POOL = 150;
const PROMOTED_PLACES = 2;
const MAP_COLUMNS = "id,title,company,location,latitude,longitude";

/** `valid_until` is a `date` column, so send YYYY-MM-DD. */
function defaultValidUntil(): string {
  const date = new Date();
  date.setDate(date.getDate() + DEFAULT_VALIDITY_DAYS);
  return date.toISOString().slice(0, 10);
}

/** Expired ads stay with their author but leave every public list. */
const stillValid = () =>
  `valid_until.is.null,valid_until.gte.${new Date().toISOString().slice(0, 10)}`;

type JobFilterQuery<Q> = {
  ilike(column: string, pattern: string): Q;
  eq(column: string, value: string | boolean): Q;
  or(filters: string): Q;
  contains(column: string, value: string[]): Q;
};

/** Shared filter logic for the list query and the count query. */
function applyJobFilters<Q extends JobFilterQuery<Q>>(
  base: Q,
  filters?: JobFilters
): Q {
  // Every public list, count and map query goes through here.
  let query = base.eq("listed", true).or(stillValid());
  if (filters?.country) {
    query = query.eq("country", filters.country);
  }
  if (filters?.perks?.length) {
    query = query.contains("perks", filters.perks);
  }
  if (filters?.category) {
    query = query.ilike("category", `%${filters.category}%`);
  }
  const location = filters?.location ? cleanSearchTerm(filters.location) : "";
  if (location) {
    query = query.ilike("location", `%${location}%`);
  }
  if (filters?.accommodation !== undefined) {
    query = query.eq("accommodation", filters.accommodation as boolean);
  }
  if (filters?.duration) {
    query = query.eq("duration", filters.duration);
  }
  if (filters?.employment_type) {
    query = query.eq("employment_type", filters.employment_type);
  }
  const term = filters?.title
    ? cleanSearchTerm(filters.title.toLowerCase())
    : "";
  if (term) {
    query = query.or(
      `title.ilike.%${term}%,location.ilike.%${term}%,company.ilike.%${term}%,description.ilike.%${term}%`
    );
  }
  return query;
}

export const JobsService = {
  /**
   * Get jobs authored by the current user (requires auth)
   */
  async getMyJobs(currentUser: User | null): Promise<Job[]> {
    try {
      requireAuthentication(currentUser);
      if (!currentUser) {
        throw new AuthorizationError("Authentication required");
      }

      const { data, error } = await supabase
        .from("jobs")
        .select("*")
        .is("closed_at", null)
        .eq("author_id", currentUser.id)
        .order("created_at", { ascending: false });

      if (error) {
        throw new Error(`Failed to fetch jobs: ${error.message}`);
      }

      return data as Job[];
    } catch (error) {
      console.error("Error fetching my jobs:", error);
      throw error;
    }
  },

  /**
   * Get all jobs with optional filters and pagination (PUBLIC ACCESS)
   */
  async getAllJobs(
    filters?: JobFilters & { offset?: number; limit?: number }
  ): Promise<Job[]> {
    try {
      let query = applyJobFilters(
        supabase
          .from("jobs")
          .select(CARD_COLUMNS)
          .order("created_at", { ascending: false }),
        filters
      );

      // Apply pagination
      if (filters?.limit !== undefined) {
        const offset = filters.offset || 0;
        const limit = filters.limit;
        // An import gives a whole batch the same time.
        query = query.order("id").range(offset, offset + limit - 1);
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to fetch jobs: ${error.message}`);
      }

      return data as Job[];
    } catch (error) {
      console.error("Error fetching jobs:", error);
      handleNetworkError("Failed to fetch jobs", error);
    }
  },

  /**
   * A varied handful of recent jobs that suit travellers, for the home page.
   */
  async getTravellerPicks(count: number): Promise<Job[]> {
    const { data, error } = await supabase
      .from("jobs")
      .select(CARD_COLUMNS)
      .eq("listed", true)
      .or(stillValid())
      .overlaps("perks", PICK_PERKS)
      .order("created_at", { ascending: false })
      .limit(PICK_POOL);
    if (error) {
      throw new Error(`Failed to fetch jobs: ${error.message}`);
    }
    return pickVaried(data as unknown as Job[], count);
  },

  /**
   * Jobs an employer pays for that match the filters, in random turns when
   * there are more of them than places.
   */
  async getPromotedJobs(filters?: JobFilters): Promise<Job[]> {
    const today = new Date().toISOString().slice(0, 10);
    const { data, error } = await applyJobFilters(
      supabase
        .from("jobs")
        .select(`${CARD_COLUMNS},job_promotions!inner(ends_on)`)
        // Authors see also the promotions of their jobs that are over or to come.
        .lte("job_promotions.starts_on", today)
        .gte("job_promotions.ends_on", today),
      filters
    );
    if (error) {
      throw new Error(`Failed to fetch promoted jobs: ${error.message}`);
    }
    return (data as unknown as Job[])
      .map((job) => ({ job, turn: Math.random() }))
      .sort((a, b) => a.turn - b.turn)
      .slice(0, PROMOTED_PLACES)
      .map(({ job }) => job);
  },

  /** The last day the job is highlighted, for its author. */
  async getPromotionEnd(id: string): Promise<string | null> {
    const { data, error } = await supabase
      .from("job_promotions")
      .select("ends_on")
      .eq("job_id", id)
      .gte("ends_on", new Date().toISOString().slice(0, 10))
      .order("ends_on", { ascending: false })
      .limit(1);
    if (error) {
      throw error;
    }
    return data[0]?.ends_on ?? null;
  },

  /**
   * Count jobs matching the filters (PUBLIC ACCESS). Head request, no rows.
   */
  async countJobs(filters?: JobFilters): Promise<number> {
    const { count, error } = await applyJobFilters(
      supabase.from("jobs").select("id", { count: "exact", head: true }),
      filters
    );
    if (error) {
      throw new Error(`Failed to count jobs: ${error.message}`);
    }
    return count ?? 0;
  },

  /**
   * Listed jobs per country, category and perk (PUBLIC ACCESS).
   */
  async getFacets(): Promise<JobFacets> {
    const { data, error } = await supabase.rpc("job_facets");
    if (error) {
      throw new Error(`Failed to fetch job facets: ${error.message}`);
    }
    const facets: JobFacets = { country: {}, category: {}, perk: {} };
    for (const row of data ?? []) {
      if (row.facet in facets) {
        facets[row.facet as keyof JobFacets][row.value] = Number(row.jobs);
      }
    }
    return facets;
  },

  /**
   * Listed jobs with the given ids (PUBLIC ACCESS). Ids that are gone or no
   * longer listed are simply missing from the result.
   */
  async getJobsByIds(ids: string[]): Promise<Job[]> {
    if (ids.length === 0) {
      return [];
    }
    const { data, error } = await supabase
      .from("jobs")
      .select("*")
      .in("id", ids)
      .eq("listed", true)
      .or(stillValid());
    if (error) {
      throw new Error(`Failed to fetch jobs: ${error.message}`);
    }
    return data as Job[];
  },

  /**
   * Get single job by ID (PUBLIC ACCESS)
   */
  async getJobById(id: string): Promise<Job | null> {
    try {
      return await fetchOne<Job>("jobs", id);
    } catch (error) {
      console.error("Error fetching job:", error);
      handleNetworkError("Failed to fetch job", error);
    }
  },

  /**
   * Search jobs by query (PUBLIC ACCESS)
   */
  async searchJobs(queryString: string, filters?: JobFilters): Promise<Job[]> {
    try {
      // Use getAllJobs with search filter
      const searchFilters: JobFilters = {
        title: queryString,
        ...filters,
      };

      return await this.getAllJobs(searchFilters);
    } catch (error) {
      console.error("Error searching jobs:", error);
      throw error;
    }
  },

  /**
   * Create new job (REQUIRES AUTHENTICATION)
   */
  async createJob(
    jobData: CreateJobData,
    currentUser: User | null,
    _userProfile: UserProfile | null
  ): Promise<Job> {
    try {
      // Check authentication
      requireAuthentication(currentUser);

      if (!currentUser) {
        throw new AuthorizationError("Authentication required");
      }

      const { data, error } = await supabase
        .from("jobs")
        .insert({
          title: jobData.title,
          location: jobData.location,
          company: jobData.company,
          salary: jobData.salary,
          salary_amount: jobData.salary_amount ?? null,
          salary_currency: jobData.salary_currency ?? null,
          salary_frequency: jobData.salary_frequency ?? null,
          valid_until: jobData.valid_until ?? defaultValidUntil(),
          description: jobData.description,
          category: jobData.category,
          duration: jobData.duration,
          employment_type: jobData.employment_type ?? null,
          accommodation: jobData.accommodation,
          tags: jobData.tags || [],
          author_id: currentUser.id,
        })
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to create job: ${error.message}`);
      }

      // Geocode location in background — failure is non-fatal
      const coords = await geocodeLocation(jobData.location).catch(() => null);
      if (coords) {
        await supabase
          .from("jobs")
          .update({ latitude: coords.lat, longitude: coords.lng })
          .eq("id", data.id);
        data.latitude = coords.lat;
        data.longitude = coords.lng;
      }

      return data as Job;
    } catch (error) {
      console.error("Error creating job:", error);
      throw error;
    }
  },

  /**
   * Update existing job (REQUIRES AUTHENTICATION + OWNERSHIP)
   */
  async updateJob(
    jobId: string,
    updateData: UpdateJobData,
    currentUser: User | null,
    userProfile: UserProfile | null
  ): Promise<Job> {
    try {
      // Check authentication
      requireAuthentication(currentUser);

      if (!currentUser) {
        throw new AuthorizationError("Authentication required");
      }

      // Get existing job
      const existingJob = await this.getJobById(jobId);
      if (!existingJob) {
        const error = new Error("Job not found") as JobsServiceError;
        error.code = "NOT_FOUND";
        throw error;
      }

      // Check ownership (unless user is ADMIN)
      assertOwnership(
        existingJob.author_id,
        currentUser.id,
        userProfile?.role ?? undefined,
        "job"
      );

      // Build update object - geocode location separately, then merge with other fields
      const supabaseUpdateData: Record<string, unknown> = pickDefined(
        updateData as Record<string, unknown>
      );
      // Re-geocode only when the location really changed, and keep the old
      // coordinates if geocoding fails.
      if (
        updateData.location !== undefined &&
        updateData.location !== existingJob.location
      ) {
        const coords = await geocodeLocation(updateData.location).catch(
          () => null
        );
        if (coords) {
          supabaseUpdateData.latitude = coords.lat;
          supabaseUpdateData.longitude = coords.lng;
        }
      }

      const { data, error } = await supabase
        .from("jobs")
        .update(supabaseUpdateData as TablesUpdate<"jobs">)
        .eq("id", jobId)
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to update job: ${error.message}`);
      }

      return data as Job;
    } catch (error) {
      console.error("Error updating job:", error);
      throw error;
    }
  },

  /** Shows the author's ad for another full period, starting today. */
  async extendJob(jobId: string): Promise<void> {
    const { data, error } = await supabase
      .from("jobs")
      .update({ valid_until: defaultValidUntil() })
      .eq("id", jobId)
      .select("id");
    if (error || data.length === 0) {
      throw new Error("Failed to extend the job", { cause: error });
    }
  },

  /**
   * Delete job (REQUIRES AUTHENTICATION + OWNERSHIP)
   */
  async deleteJob(
    jobId: string,
    currentUser: User | null,
    userProfile: UserProfile | null
  ): Promise<void> {
    try {
      // Check authentication
      requireAuthentication(currentUser);

      if (!currentUser) {
        throw new AuthorizationError("Authentication required");
      }

      // Get existing job
      const existingJob = await this.getJobById(jobId);
      if (!existingJob) {
        const error = new Error("Job not found") as JobsServiceError;
        error.code = "NOT_FOUND";
        throw error;
      }

      // Check ownership (unless user is ADMIN)
      assertOwnership(
        existingJob.author_id,
        currentUser.id,
        userProfile?.role ?? undefined,
        "job"
      );

      // An ad somebody applied for is closed instead, and they are told.
      const { error } = await supabase.rpc("remove_job", { p_job_id: jobId });

      if (error) {
        throw new Error(`Failed to delete job: ${error.message}`);
      }
      deliverNotifications();
    } catch (error) {
      console.error("Error deleting job:", error);
      throw error;
    }
  },

  async getJobsForMap(filters?: JobFilters): Promise<Job[]> {
    // Mirror the list view's filters so the map reflects the same results.
    // Only the columns the markers need are fetched.
    const { data, error } = await applyJobFilters(
      supabase
        .from("jobs")
        .select(MAP_COLUMNS)
        .not("latitude", "is", null)
        .not("longitude", "is", null)
        .order("created_at", { ascending: false })
        .limit(1000),
      filters
    );
    if (error) {
      throw new Error(`Failed to fetch jobs for map: ${error.message}`);
    }
    return data as unknown as Job[];
  },

  // =====================================================
  // JOB APPLICATIONS
  // =====================================================

  /**
   * Apply for a job (REQUIRES AUTHENTICATION)
   */
  async applyForJob(
    jobId: string,
    applicationData: CreateApplicationData,
    currentUser: User | null
  ): Promise<Application> {
    try {
      requireAuthentication(currentUser);

      if (!currentUser) {
        throw new AuthorizationError("Authentication required");
      }

      // Check if job exists
      const job = await this.getJobById(jobId);
      if (!job) {
        const error = new Error("Job not found") as JobsServiceError;
        error.code = "NOT_FOUND";
        throw error;
      }

      // Check if already applied. A withdrawn application can be revived.
      const existingApplication = await this.getApplicationByJobAndApplicant(
        jobId,
        currentUser.id
      );
      if (existingApplication && existingApplication.status !== "WITHDRAWN") {
        throw new Error("You have already applied for this job");
      }

      const content = {
        cover_letter: applicationData.cover_letter,
        resume_url: applicationData.resume_url,
      };
      const write = existingApplication
        ? supabase
            .from("applications")
            .update({ ...content, status: "PENDING" })
            .eq("id", existingApplication.id)
        : supabase.from("applications").insert({
            ...content,
            job_id: jobId,
            applicant_id: currentUser.id,
            status: applicationData.status || "PENDING",
          });
      const { data, error } = await write.select().single();

      if (error) {
        throw new Error(`Failed to apply for job: ${error.message}`);
      }

      deliverNotifications();
      return data as Application;
    } catch (error) {
      console.error("Error applying for job:", error);
      throw error;
    }
  },

  /**
   * Get applications for a specific job (JOB OWNER ONLY)
   */
  async getJobApplications(
    jobId: string,
    currentUser: User | null
  ): Promise<ApplicationWithDetails[]> {
    try {
      requireAuthentication(currentUser);

      if (!currentUser) {
        throw new AuthorizationError("Authentication required");
      }

      // Check if user owns the job
      const job = await this.getJobById(jobId);
      if (!job) {
        const error = new Error("Job not found") as JobsServiceError;
        error.code = "NOT_FOUND";
        throw error;
      }

      assertOwnership(job.author_id, currentUser.id, undefined, "job");

      const { data, error } = await supabase
        .from("applications")
        .select(
          `
          *,
          job:job_id (
            id,
            title,
            company,
            location
          ),
          applicant:applicant_id (
            id,
            name,
            profile_picture
          )
        `
        )
        .eq("job_id", jobId)
        .order("created_at", { ascending: false });

      if (error) {
        throw new Error(`Failed to fetch job applications: ${error.message}`);
      }

      const applications = (data as ApplicationWithDetails[]) || [];

      // Applicants' email addresses are not readable from the users table.
      // The employer gets them for their own job through this function.
      const { data: contacts } = await supabase.rpc("get_applicant_contacts", {
        p_job_id: jobId,
      });
      const emailByApplicant = new Map(
        (contacts ?? []).map((contact) => [contact.applicant_id, contact.email])
      );

      return applications.map((application) =>
        application.applicant
          ? {
              ...application,
              applicant: {
                ...application.applicant,
                email:
                  emailByApplicant.get(application.applicant_id) ??
                  application.applicant.email,
              },
            }
          : application
      );
    } catch (error) {
      console.error("Error fetching job applications:", error);
      throw error;
    }
  },

  /**
   * Get user's own applications (REQUIRES AUTHENTICATION)
   */
  async getMyApplications(
    currentUser: User | null
  ): Promise<ApplicationWithDetails[]> {
    try {
      requireAuthentication(currentUser);

      if (!currentUser) {
        throw new AuthorizationError("Authentication required");
      }

      const { data, error } = await supabase
        .from("applications")
        .select(
          `
          *,
          job:job_id (
            id,
            title,
            company,
            location,
            closed_at
          )
        `
        )
        .eq("applicant_id", currentUser.id)
        .order("created_at", { ascending: false });

      if (error) {
        throw new Error(`Failed to fetch applications: ${error.message}`);
      }

      return (data as ApplicationWithDetails[]) || [];
    } catch (error) {
      console.error("Error fetching my applications:", error);
      throw error;
    }
  },

  /**
   * Get application by job and applicant
   */
  async getApplicationByJobAndApplicant(
    jobId: string,
    applicantId: string
  ): Promise<Application | null> {
    try {
      const { data, error } = await supabase
        .from("applications")
        .select("*")
        .eq("job_id", jobId)
        .eq("applicant_id", applicantId)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          return null;
        }
        throw new Error(`Failed to fetch application: ${error.message}`);
      }

      return data as Application;
    } catch (error) {
      console.error("Error fetching application:", error);
      throw error;
    }
  },

  /**
   * Update application status (JOB OWNER ONLY)
   */
  async updateApplicationStatus(
    applicationId: string,
    status: "PENDING" | "ACCEPTED" | "REJECTED" | "WITHDRAWN",
    currentUser: User | null
  ): Promise<Application> {
    try {
      requireAuthentication(currentUser);

      if (!currentUser) {
        throw new AuthorizationError("Authentication required");
      }

      // Get application
      const { data: application, error: appError } = await supabase
        .from("applications")
        .select("*, job:job_id(author_id)")
        .eq("id", applicationId)
        .single();

      if (appError || !application) {
        const error = new Error("Application not found") as JobsServiceError;
        error.code = "NOT_FOUND";
        throw error;
      }

      // Check if user owns the job (only job owner can change status to ACCEPTED/REJECTED)
      const jobAuthorId = (application.job as { author_id: string })?.author_id;
      if (
        (status === "ACCEPTED" || status === "REJECTED") &&
        jobAuthorId !== currentUser.id
      ) {
        throw new AuthorizationError(
          "Only job owner can accept or reject applications"
        );
      }

      // Applicant can only withdraw their own application
      if (
        status === "WITHDRAWN" &&
        application.applicant_id !== currentUser.id
      ) {
        throw new AuthorizationError(
          "You can only withdraw your own application"
        );
      }

      const { data, error } = await supabase
        .from("applications")
        .update({ status })
        .eq("id", applicationId)
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to update application: ${error.message}`);
      }

      deliverNotifications();
      return data as Application;
    } catch (error) {
      console.error("Error updating application status:", error);
      throw error;
    }
  },

  /**
   * Withdraw application (APPLICANT ONLY)
   */
  withdrawApplication(
    applicationId: string,
    currentUser: User | null
  ): Promise<Application> {
    return this.updateApplicationStatus(
      applicationId,
      "WITHDRAWN",
      currentUser
    );
  },
};

import type { User } from "@supabase/supabase-js";
import { geocodeLocation } from "@/services/geocoding/geocoding-service";
import { supabase } from "@/settings/supabase";
import type {
  Application,
  ApplicationWithDetails,
  CreateApplicationData,
  CreateJobData,
  Job,
  JobFilters,
  JobsServiceError,
  UpdateJobData,
} from "@/types/jobs";
import type { UserProfile } from "@/types/user";
import { AuthorizationError, requireAuthentication } from "@/utils/auth-utils";

/**
 * Jobs Service with authentication-based access control and Supabase integration
 * - Read operations (getAllJobs, getJobById) - available to all users
 * - Write operations (createJob, updateJob, deleteJob) - requires authentication
 */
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
      let query = supabase
        .from("jobs")
        .select("*")
        .order("created_at", { ascending: false });

      // Apply filters
      if (filters?.category) {
        query = query.ilike("category", `%${filters.category}%`);
      }
      if (filters?.location) {
        query = query.ilike("location", `%${filters.location}%`);
      }
      if (filters?.accommodation !== undefined) {
        query = query.eq("accommodation", filters.accommodation as boolean);
      }
      if (filters?.duration) {
        query = query.eq("duration", filters.duration);
      }
      if (filters?.title) {
        // Full-text search across multiple fields
        const searchTerm = filters.title.toLowerCase();
        query = query.or(
          `title.ilike.%${searchTerm}%,location.ilike.%${searchTerm}%,company.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`
        );
      }

      // Apply pagination
      if (filters?.limit !== undefined) {
        const offset = filters.offset || 0;
        const limit = filters.limit;
        query = query.range(offset, offset + limit - 1);
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to fetch jobs: ${error.message}`);
      }

      return data as Job[];
    } catch (error) {
      console.error("Error fetching jobs:", error);
      // If it's a network error, provide more context
      if (
        error instanceof TypeError &&
        error.message.includes("Failed to fetch")
      ) {
        throw new Error(
          "Failed to fetch jobs: Network error. Please check your internet connection and Supabase configuration."
        );
      }
      throw error;
    }
  },

  /**
   * Get single job by ID (PUBLIC ACCESS)
   */
  async getJobById(id: string): Promise<Job | null> {
    try {
      const { data, error } = await supabase
        .from("jobs")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          return null;
        }
        throw new Error(`Failed to fetch job: ${error.message}`);
      }

      return data as Job;
    } catch (error) {
      console.error("Error fetching job:", error);
      // If it's a network error, provide more context
      if (
        error instanceof TypeError &&
        error.message.includes("Failed to fetch")
      ) {
        throw new Error(
          "Failed to fetch job: Network error. Please check your internet connection and Supabase configuration."
        );
      }
      throw error;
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
          description: jobData.description,
          category: jobData.category,
          duration: jobData.duration,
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
      if (
        userProfile?.role !== "ADMIN" &&
        existingJob.author_id !== currentUser.id
      ) {
        throw new AuthorizationError("You can only edit jobs you created");
      }

      // Build update object with snake_case keys
      const supabaseUpdateData: Record<string, unknown> = {};
      if (updateData.title !== undefined) {
        supabaseUpdateData.title = updateData.title;
      }
      if (updateData.location !== undefined) {
        supabaseUpdateData.location = updateData.location;
        const coords = await geocodeLocation(updateData.location).catch(
          () => null
        );
        supabaseUpdateData.latitude = coords?.lat ?? null;
        supabaseUpdateData.longitude = coords?.lng ?? null;
      }
      if (updateData.company !== undefined) {
        supabaseUpdateData.company = updateData.company;
      }
      if (updateData.salary !== undefined) {
        supabaseUpdateData.salary = updateData.salary;
      }
      if (updateData.description !== undefined) {
        supabaseUpdateData.description = updateData.description;
      }
      if (updateData.category !== undefined) {
        supabaseUpdateData.category = updateData.category;
      }
      if (updateData.duration !== undefined) {
        supabaseUpdateData.duration = updateData.duration;
      }
      if (updateData.accommodation !== undefined) {
        supabaseUpdateData.accommodation = updateData.accommodation;
      }
      if (updateData.tags !== undefined) {
        supabaseUpdateData.tags = updateData.tags;
      }

      const { data, error } = await supabase
        .from("jobs")
        .update(supabaseUpdateData)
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
      if (
        userProfile?.role !== "ADMIN" &&
        existingJob.author_id !== currentUser.id
      ) {
        throw new AuthorizationError("You can only delete jobs you created");
      }

      const { error } = await supabase.from("jobs").delete().eq("id", jobId);

      if (error) {
        throw new Error(`Failed to delete job: ${error.message}`);
      }
    } catch (error) {
      console.error("Error deleting job:", error);
      throw error;
    }
  },

  async getJobsForMap(): Promise<Job[]> {
    const { data, error } = await supabase
      .from("jobs")
      .select("*")
      .not("latitude", "is", null)
      .not("longitude", "is", null)
      .order("created_at", { ascending: false });
    if (error) {
      throw new Error(`Failed to fetch jobs for map: ${error.message}`);
    }
    return data as Job[];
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

      // Check if already applied
      const existingApplication = await this.getApplicationByJobAndApplicant(
        jobId,
        currentUser.id
      );
      if (existingApplication) {
        throw new Error("You have already applied for this job");
      }

      const { data, error } = await supabase
        .from("applications")
        .insert({
          job_id: jobId,
          applicant_id: currentUser.id,
          status: applicationData.status || "PENDING",
          cover_letter: applicationData.cover_letter,
          resume_url: applicationData.resume_url,
        })
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to apply for job: ${error.message}`);
      }

      // Fire-and-forget email notification to job author (non-fatal).
      // A 429 response from the server-side rate limiter is handled silently here —
      // the job application already succeeded in Supabase, so the email
      // notification failure is non-fatal from the user's perspective.
      void fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "job_application",
          jobId: job.id,
          jobTitle: job.title,
          company: job.company,
          authorId: job.author_id,
          applicantName: currentUser.email ?? "Applicant",
          applicantEmail: currentUser.email ?? "",
          coverLetter: applicationData.cover_letter ?? undefined,
        }),
      }).catch((err: unknown) => {
        console.warn("Job application email notification failed:", err);
      });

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

      if (job.author_id !== currentUser.id) {
        throw new AuthorizationError(
          "You can only view applications for your own jobs"
        );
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
            location
          ),
          applicant:applicant_id (
            id,
            name,
            profile_picture,
            email
          )
        `
        )
        .eq("job_id", jobId)
        .order("created_at", { ascending: false });

      if (error) {
        throw new Error(`Failed to fetch job applications: ${error.message}`);
      }

      return (data as ApplicationWithDetails[]) || [];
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
            location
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

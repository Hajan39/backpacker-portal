import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  type DocumentData,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  type QueryDocumentSnapshot,
  query,
  serverTimestamp,
  type UpdateData,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../../settings/firebase';
import type {
  CreateJobData,
  Job,
  JobFilters,
  JobsServiceError,
  UpdateJobData,
} from '../../types/jobs';
import type { UserProfile } from '../../types/user';
import {
  AuthorizationError,
  requireAuthentication,
  requireRole,
} from '../../utils/auth-utils';

/**
 * Firestore collection names
 */
const COLLECTIONS = {
  JOBS: 'jobs',
  USERS: 'users',
} as const;

/**
 * Convert Firestore document to Job object
 */
const firestoreToJob = (
  doc: QueryDocumentSnapshot<DocumentData, DocumentData>
): Job => {
  return {
    id: doc.id,
    ...(doc.data() as Omit<Job, 'id'>),
  };
};

/**
 * Jobs Service with role-based access control and Firestore integration
 * - Read operations (getAllJobs, getJobById) - available to all users
 * - Write operations (createJob, updateJob, deleteJob) - requires JOB_POSTER role
 */
export const JobsService = {
  /**
   * Get jobs authored by the current user (requires auth)
   */
  async getMyJobs(currentUser: User | null): Promise<Job[]> {
    try {
      requireAuthentication(currentUser);
      if (!currentUser) {
        throw new AuthorizationError('Authentication required');
      }
      const jobsCollection = collection(db, COLLECTIONS.JOBS);
      const jobsQuery = query(
        jobsCollection,
        where('authorId', '==', currentUser.uid)
      );
      const snapshot = await getDocs(jobsQuery);
      const jobs: Job[] = snapshot.docs.map(firestoreToJob);
      // sort by createdAt desc if present
      return jobs.sort((a, b) => {
        const aTime =
          (
            a.createdAt as unknown as { toMillis?: () => number }
          )?.toMillis?.() ?? 0;
        const bTime =
          (
            b.createdAt as unknown as { toMillis?: () => number }
          )?.toMillis?.() ?? 0;
        return bTime - aTime;
      });
    } catch (error) {
      console.error('Error fetching my jobs from Firestore:', error);
      throw error;
    }
  },
  /**
   * Get all jobs with optional filters (PUBLIC ACCESS)
   */
  async getAllJobs(filters?: JobFilters): Promise<Job[]> {
    try {
      console.log('Getting jobs from Firestore with filters:', filters);

      const jobsCollection = collection(db, COLLECTIONS.JOBS);
      let jobsQuery = query(jobsCollection, orderBy('createdAt', 'desc'));

      // Apply filters
      if (filters?.category) {
        jobsQuery = query(jobsQuery, where('category', '==', filters.category));
      }
      if (filters?.location) {
        jobsQuery = query(jobsQuery, where('location', '>=', filters.location));
      }
      if (filters?.accommodation !== undefined) {
        jobsQuery = query(
          jobsQuery,
          where('accommodation', '==', filters.accommodation)
        );
      }

      const querySnapshot = await getDocs(jobsQuery);
      const jobs: Job[] = querySnapshot.docs.map(firestoreToJob);

      // Client-side filtering for complex queries
      let filteredJobs = jobs;

      if (filters?.search) {
        const searchTerm = filters.search.toLowerCase();
        filteredJobs = jobs.filter(
          (job) =>
            job.title.toLowerCase().includes(searchTerm) ||
            job.location.toLowerCase().includes(searchTerm) ||
            job.company.toLowerCase().includes(searchTerm) ||
            job.description.toLowerCase().includes(searchTerm)
        );
      }

      if (filters?.duration) {
        filteredJobs = filteredJobs.filter(
          (job) => filters.duration && job.duration.includes(filters.duration)
        );
      }

      return filteredJobs;
    } catch (error) {
      console.error('Error fetching jobs from Firestore:', error);
      throw error;
    }
  },

  /**
   * Get single job by ID (PUBLIC ACCESS)
   */
  async getJobById(id: string): Promise<Job | null> {
    try {
      console.log('Getting job by ID from Firestore:', id);

      const jobDoc = doc(db, COLLECTIONS.JOBS, id);
      const docSnapshot = await getDoc(jobDoc);

      if (!docSnapshot.exists()) {
        return null;
      }

      return firestoreToJob(docSnapshot);
    } catch (error) {
      console.error('Error fetching job from Firestore:', error);
      throw error;
    }
  },

  /**
   * Search jobs by query (PUBLIC ACCESS)
   */
  async searchJobs(queryString: string, filters?: JobFilters): Promise<Job[]> {
    try {
      console.log(
        'Searching jobs in Firestore:',
        queryString,
        'with filters:',
        filters
      );

      // Use getAllJobs with search filter
      const searchFilters: JobFilters = {
        ...filters,
        search: queryString,
      };

      return await this.getAllJobs(searchFilters);
    } catch (error) {
      console.error('Error searching jobs in Firestore:', error);
      throw error;
    }
  },

  /**
   * Create new job (REQUIRES JOB_POSTER ROLE)
   */
  async createJob(
    jobData: CreateJobData,
    currentUser: User | null,
    userProfile: UserProfile | null
  ): Promise<Job> {
    try {
      // Check authentication
      requireAuthentication(currentUser);

      // Check authorization
      requireRole(userProfile, 'JOB_POSTER');

      console.log('Creating job in Firestore:', jobData);

      const jobsCollection = collection(db, COLLECTIONS.JOBS);

      // Prepare data for Firestore
      const firestoreData = {
        title: jobData.title,
        location: jobData.location,
        company: jobData.company,
        salary: jobData.salary,
        description: jobData.description,
        category: jobData.category,
        duration: jobData.duration,
        accommodation: jobData.accommodation,
        tags: jobData.tags || [],
        authorId: currentUser?.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      // Add document to Firestore
      const docRef = await addDoc(jobsCollection, firestoreData);

      // Get the created document to return it
      const createdDoc = await getDoc(docRef);

      if (!createdDoc.exists()) {
        throw new Error('Failed to create job');
      }

      return firestoreToJob(createdDoc);
    } catch (error) {
      console.error('Error creating job in Firestore:', error);
      throw error;
    }
  },

  /**
   * Update existing job (REQUIRES JOB_POSTER ROLE + OWNERSHIP)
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

      // Check authorization
      requireRole(userProfile, 'JOB_POSTER');

      // Get existing job
      const existingJob = await this.getJobById(jobId);
      if (!existingJob) {
        const error = new Error('Job not found') as JobsServiceError;
        error.code = 'NOT_FOUND';
        throw error;
      }

      // Check ownership (unless user is ADMIN)
      if (
        userProfile?.role !== 'ADMIN' &&
        existingJob.authorId !== currentUser?.uid
      ) {
        throw new AuthorizationError('You can only edit jobs you created');
      }

      console.log(
        'Updating job in Firestore:',
        jobId,
        'with data:',
        updateData
      );

      const jobDoc = doc(db, COLLECTIONS.JOBS, jobId);

      // Prepare update data for Firestore
      const firestoreUpdateData: UpdateData<Job> = {
        updatedAt: serverTimestamp(),
      };

      // Only include fields that are being updated
      if (updateData.title !== undefined) {
        firestoreUpdateData.title = updateData.title;
      }
      if (updateData.location !== undefined) {
        firestoreUpdateData.location = updateData.location;
      }
      if (updateData.company !== undefined) {
        firestoreUpdateData.company = updateData.company;
      }
      if (updateData.salary !== undefined) {
        firestoreUpdateData.salary = updateData.salary;
      }
      if (updateData.description !== undefined) {
        firestoreUpdateData.description = updateData.description;
      }
      if (updateData.category !== undefined) {
        firestoreUpdateData.category = updateData.category;
      }
      if (updateData.duration !== undefined) {
        firestoreUpdateData.duration = updateData.duration;
      }
      if (updateData.accommodation !== undefined) {
        firestoreUpdateData.accommodation = updateData.accommodation;
      }
      if (updateData.tags !== undefined) {
        firestoreUpdateData.tags = updateData.tags;
      }

      // Update document in Firestore
      await updateDoc(jobDoc, firestoreUpdateData);

      // Get updated document
      const updatedDoc = await getDoc(jobDoc);

      if (!updatedDoc.exists()) {
        throw new Error('Failed to update job');
      }

      return firestoreToJob(updatedDoc);
    } catch (error) {
      console.error('Error updating job in Firestore:', error);
      throw error;
    }
  },

  /**
   * Delete job (REQUIRES JOB_POSTER ROLE + OWNERSHIP)
   */
  async deleteJob(
    jobId: string,
    currentUser: User | null,
    userProfile: UserProfile | null
  ): Promise<void> {
    try {
      // Check authentication
      requireAuthentication(currentUser);

      // Check authorization
      requireRole(userProfile, 'JOB_POSTER');

      // Get existing job
      const existingJob = await this.getJobById(jobId);
      if (!existingJob) {
        const error = new Error('Job not found') as JobsServiceError;
        error.code = 'NOT_FOUND';
        throw error;
      }

      // Check ownership (unless user is ADMIN)
      if (
        userProfile?.role !== 'ADMIN' &&
        existingJob.authorId !== currentUser?.uid
      ) {
        throw new AuthorizationError('You can only delete jobs you created');
      }

      console.log('Deleting job from Firestore:', jobId);

      const jobDoc = doc(db, COLLECTIONS.JOBS, jobId);
      await deleteDoc(jobDoc);

      console.log('Job deleted successfully from Firestore');
    } catch (error) {
      console.error('Error deleting job from Firestore:', error);
      throw error;
    }
  },
};

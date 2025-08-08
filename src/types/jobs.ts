import type { Timestamp } from "firebase/firestore";

export interface Job {
  id: string;
  title: string;
  location: string;
  company: string;
  salary: string;
  description: string;
  category: string;
  duration: string;
  accommodation: boolean;
  tags: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
  authorId: string; // ID of user who created the job
}

export interface JobFilters {
  location?: string;
  category?: string;
  duration?: string;
  accommodation?: boolean;
  search?: string;
}

export interface JobSearchParams extends JobFilters {
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'salary' | 'title';
  sortOrder?: 'asc' | 'desc';
}

export interface CreateJobData
  extends Omit<Job, 'id' | 'createdAt' | 'updatedAt' | 'authorId'> { }

export interface UpdateJobData
  extends Partial<Omit<Job, 'id' | 'createdAt' | 'updatedAt' | 'authorId'>> { }

export interface JobsServiceError extends Error {
  code: 'UNAUTHORIZED' | 'NOT_FOUND' | 'VALIDATION_ERROR' | 'UNKNOWN';
}

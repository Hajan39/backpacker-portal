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
  createdAt: Date;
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

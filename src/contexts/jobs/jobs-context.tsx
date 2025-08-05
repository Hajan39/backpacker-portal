import { createContext, type ReactNode, useContext, useState } from 'react';

interface Job {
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

interface JobsContextType {
  jobs: Job[];
  loading: boolean;
  searchJobs: (query: string) => void;
  filterJobs: (filters: JobFilters) => void;
}

interface JobFilters {
  location?: string;
  category?: string;
  duration?: string;
  accommodation?: boolean;
}

interface JobsProviderProps {
  children: ReactNode;
}

const JobsContext = createContext<JobsContextType | undefined>(undefined);

export const useJobs = (): JobsContextType => {
  const context = useContext(JobsContext);
  if (context === undefined) {
    throw new Error('useJobs must be used within a JobsProvider');
  }
  return context;
};

export const JobsProvider: React.FC<JobsProviderProps> = ({ children }) => {
  const [jobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);

  const searchJobs = (query: string) => {
    setLoading(true);
    // TODO: Implement job search
    console.log('Searching for:', query);
    setLoading(false);
  };

  const filterJobs = (filters: JobFilters) => {
    setLoading(true);
    // TODO: Implement job filtering
    console.log('Filtering with:', filters);
    setLoading(false);
  };

  const value: JobsContextType = {
    jobs,
    loading,
    searchJobs,
    filterJobs,
  };

  return <JobsContext.Provider value={value}>{children}</JobsContext.Provider>;
};

import type { Job, JobFilters } from '../../types/jobs';

export const JobsService = {
  async searchJobs(query: string): Promise<Job[]> {
    // TODO: Implement actual API call
    console.log('Searching jobs:', query);
    return await Promise.resolve([]);
  },

  async getJobs(filters?: JobFilters): Promise<Job[]> {
    // TODO: Implement actual API call
    console.log('Getting jobs with filters:', filters);

    // Mock data for now
    return await Promise.resolve([
      {
        id: '1',
        title: 'Hotel Receptionist - Prague',
        location: 'Prague, Czech Republic',
        company: 'Hotel Paradise',
        salary: '€1,200/month',
        description:
          'Looking for enthusiastic individuals to join our hotel team in beautiful Prague.',
        category: 'hospitality',
        duration: '6 months',
        accommodation: true,
        tags: ['Hospitality', 'English required'],
        createdAt: new Date(),
      },
      {
        id: '2',
        title: 'Fruit Picker - Tasmania',
        location: 'Tasmania, Australia',
        company: 'Fresh Farms Ltd',
        salary: 'AUD $25/hour',
        description: 'Seasonal fruit picking position in beautiful Tasmania.',
        category: 'agriculture',
        duration: '3 months',
        accommodation: true,
        tags: ['Agriculture', 'No experience needed'],
        createdAt: new Date(),
      },
    ]);
  },

  async getJobById(id: string): Promise<Job | null> {
    // TODO: Implement actual API call
    console.log('Getting job by ID:', id);
    return await Promise.resolve(null);
  },

  async createJob(job: Omit<Job, 'id' | 'createdAt'>): Promise<Job> {
    // TODO: Implement actual API call
    console.log('Creating job:', job);
    return await Promise.resolve({
      ...job,
      id: Math.random().toString(36),
      createdAt: new Date(),
    });
  },
};

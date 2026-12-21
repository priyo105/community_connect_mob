import { apiClient } from './api';
import { JOBS_BASE_URL } from './apiUrls';

export interface JobQueryParams {
  ukCity?: string;
  isStudentFriendly?: boolean;
  noExperienceRequired?: boolean;
  category?: string;
  page?: number;
  limit?: number;
}

export interface JobCategory {
  _id: string;
  name: string;
  slug?: string;
}

export interface JobItem {
  _id: string;
  posterId?: string;
  title: string;
  companyName?: string;
  category?: string | JobCategory | null;
  feedType?: 'standard' | 'quick-gig' | string;
  description?: string;
  ukCity?: string;
  isStudentFriendly?: boolean;
  noExperienceRequired?: boolean;
  salaryRange?: string;
  deadline?: string;
  isPaid?: boolean;
  isActive?: boolean;
  isExpired?: boolean;
  applicantCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface JobsResponse {
  success?: boolean;
  count?: number;
  jobs: JobItem[];
  pagination?: {
    total: number;
    page: number;
    pages: number;
  };
}

export interface MyJobsResponse {
  success?: boolean;
  count?: number;
  jobs: JobItem[];
}

export interface JobApplicationItem {
  _id: string;
  jobId: string;
  applicantId: string;
  applicantName: string;
  applicantEmail: string;
  coverNote?: string;
  resumeUrl?: string;
  expectedSalary?: string;
  applicantContact?: string;
  relevantExperience?: string;
  status?: 'pending' | 'shortlisted' | 'rejected' | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface JobApplicationsResponse {
  success?: boolean;
  jobTitle?: string;
  count?: number;
  applications: JobApplicationItem[];
}

export interface CreateJobPayload {
  title: string;
  companyName: string;
  category: string;
  feedType: 'standard' | 'quick-gig' | string;
  description: string;
  ukCity: string;
  isStudentFriendly: boolean;
  noExperienceRequired: boolean;
  salaryRange: string;
  deadline: string; // ISO string e.g. "2026-12-10T23:59:59.000Z"
}

export interface CreateJobResponse {
  message?: string;
  job?: JobItem;
  remainingFreePosts?: number;
  [key: string]: any;
}

export const jobsService = {
  // GET /api/jobs/standard
  getStandardJobs: async (params?: JobQueryParams): Promise<JobsResponse> => {
    try {
      const response = await apiClient.get<JobsResponse>('/api/jobs/standard', {
        baseURL: JOBS_BASE_URL,
        params,
      });
      return response.data;
    } catch (error: any) {
      console.error('[jobsService] GET /api/jobs/standard FAILED:', {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
        params: error?.config?.params,
      });
      throw error;
    }
  },

  // GET /api/jobs/quick-gigs
  getQuickGigs: async (params?: JobQueryParams): Promise<JobsResponse> => {
    try {
      const response = await apiClient.get<JobsResponse>('/api/jobs/quick-gigs', {
        baseURL: JOBS_BASE_URL,
        params,
      });
      return response.data;
    } catch (error: any) {
      console.error('[jobsService] GET /api/jobs/quick-gigs FAILED:', {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
        params: error?.config?.params,
      });
      throw error;
    }
  },

  // GET /api/jobs/my-jobs
  getMyJobs: async (): Promise<MyJobsResponse> => {
    try {
      const response = await apiClient.get<MyJobsResponse>('/api/jobs/my-jobs', {
        baseURL: JOBS_BASE_URL,
      });
      return response.data;
    } catch (error: any) {
      console.error('[jobsService] GET /api/jobs/my-jobs FAILED:', {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
      });
      throw error;
    }
  },

  // GET /api/applications/job/:jobId
  getJobApplications: async (jobId: string): Promise<JobApplicationsResponse> => {
    try {
      const response = await apiClient.get<JobApplicationsResponse>(
        `/api/applications/job/${jobId}`,
        {
          baseURL: JOBS_BASE_URL,
        }
      );
      return response.data;
    } catch (error: any) {
      console.error(`[jobsService] GET /api/applications/job/${jobId} FAILED:`, {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
      });
      throw error;
    }
  },

  // POST /api/jobs
  createJob: async (payload: CreateJobPayload): Promise<CreateJobResponse> => {
    try {
      const response = await apiClient.post<CreateJobResponse>('/api/jobs', payload, {
        baseURL: JOBS_BASE_URL,
      });
      return response.data;
    } catch (error: any) {
      console.error('[jobsService] POST /api/jobs FAILED:', {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
        payload,
      });
      throw error;
    }
  },
};
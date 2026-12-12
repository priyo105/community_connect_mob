import { apiClient } from './api';
import { JOBS_BASE_URL } from './apiUrls';

export type ApplicationStatus = 'pending' | 'reviewed' | 'accepted' | 'rejected';

export interface ApplyJobPayload {
  applicantName: string;
  applicantEmail: string;
  phoneNumber?: string;
  applicantContact?: string;
  relevantExperience?: string;
  expectedSalary?: string;
  coverNote?: string;
  resumeUrl?: string;
  portfolioUrl?: string;
}

export interface PopulatedJobSummary {
  _id: string;
  title: string;
  companyName?: string;
  feedType?: 'standard' | 'quick_gig' | 'quick-gig' | string;
  ukCity?: string;
  salaryRange?: string;
  description?: string;
  deadline?: string;
  gigShiftDate?: string;
  isStudentFriendly?: boolean;
  noExperienceRequired?: boolean;
  isActive?: boolean;
  isExpired?: boolean;
}

export interface JobApplicationItem {
  _id: string;
  jobId: string | PopulatedJobSummary;
  applicantId: string;
  applicantName: string;
  applicantEmail: string;
  applicantContact?: string;
  phoneNumber?: string;
  coverNote?: string;
  resumeUrl?: string;
  portfolioUrl?: string;
  relevantExperience?: string;
  expectedSalary?: string;
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ApplyJobResponse {
  message: string;
  application: JobApplicationItem;
}

export interface ApplicationsListResponse {
  success: boolean;
  count: number;
  applications: JobApplicationItem[];
  jobTitle?: string;
}

export interface UpdateApplicationStatusResponse {
  message: string;
  application: JobApplicationItem;
}

export const applicationService = {
  // POST /api/applications/:jobId
  applyToJob: async (
    jobId: string,
    payload: ApplyJobPayload
  ): Promise<ApplyJobResponse> => {
    try {
      const response = await apiClient.post<ApplyJobResponse>(
        `/api/applications/${jobId}`,
        payload,
        {
          baseURL: JOBS_BASE_URL,
        }
      );
      return response.data;
    } catch (error: any) {
      console.error(`[applicationService] POST /api/applications/${jobId} FAILED:`, {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
        payload,
      });
      throw error;
    }
  },

  // GET /api/applications/my-applications
  getMyApplications: async (): Promise<ApplicationsListResponse> => {
    try {
      const response = await apiClient.get<ApplicationsListResponse>(
        '/api/applications/my-applications',
        {
          baseURL: JOBS_BASE_URL,
        }
      );
      return response.data;
    } catch (error: any) {
      console.error('[applicationService] GET /api/applications/my-applications FAILED:', {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
      });
      throw error;
    }
  },

  // GET /api/applications/job/:jobId
  getApplicationsForJob: async (jobId: string): Promise<ApplicationsListResponse> => {
    try {
      const response = await apiClient.get<ApplicationsListResponse>(
        `/api/applications/job/${jobId}`,
        {
          baseURL: JOBS_BASE_URL,
        }
      );
      return response.data;
    } catch (error: any) {
      console.error(`[applicationService] GET /api/applications/job/${jobId} FAILED:`, {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
      });
      throw error;
    }
  },

  // PATCH /api/applications/:applicationId/status
  updateApplicationStatus: async (
    applicationId: string,
    status: ApplicationStatus
  ): Promise<UpdateApplicationStatusResponse> => {
    try {
      const response = await apiClient.patch<UpdateApplicationStatusResponse>(
        `/api/applications/${applicationId}/status`,
        { status },
        {
          baseURL: JOBS_BASE_URL,
        }
      );
      return response.data;
    } catch (error: any) {
      console.error(
        `[applicationService] PATCH /api/applications/${applicationId}/status FAILED:`,
        {
          message: error?.message,
          status: error?.response?.status,
          data: error?.response?.data,
          url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
          statusBody: status,
        }
      );
      throw error;
    }
  },
};
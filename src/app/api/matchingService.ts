import { apiClient } from './api';
import { MARRIAGE_BASE_URL } from './apiUrls'; // Update if named differently in your apiUrls.ts

export interface MatrimonyPhoto {
  url: string;
  isPrimary?: boolean;
  isBlurred?: boolean;
}

export interface MatrimonyProfile {
  _id: string;
  fullName: string;
  gender: 'male' | 'female';
  dateOfBirth?: string;
  homeDistrict?: string;
  familyLocation?: string;
  prayerHabit?: string;
  educationLevel?: number;
  educationTitle?: string;
  profession?: string;
  bio?: string;
  interests?: string[];
  photos?: (string | MatrimonyPhoto)[];
  isVerified?: boolean;
  managedBy?: string;
}

export interface MatchFeedItem {
  profile: MatrimonyProfile;
  matchScore: number;
  matchHighlights: string[];
  insidePreferences: boolean;
}

export interface GetMatchesResponse {
  mode: 'strict' | 'recommended_outside';
  lowMatches: boolean;
  promptOutsidePreferences: boolean;
  page: number;
  limit: number;
  total: number;
  matches: MatchFeedItem[];
}

export interface LikeMatchResponse {
  liked: boolean;
  isMutualMatch: boolean;
  canMessageFree: boolean;
}

export interface PassMatchResponse {
  passed: boolean;
  targetProfileId: string;
}

export interface MutualMatchesResponse {
  count: number;
  matches: MatrimonyProfile[];
}

export interface SentInterestsResponse {
  count: number;
  sent: MatrimonyProfile[];
}

export interface NikahMessageItem {
  _id: string;
  senderId: string;
  recipientId: string;
  body: string;
  deliveryType: 'matched' | 'direct_paid';
  createdAt: string;
}

export interface SendMessageResponse {
  message: NikahMessageItem;
  deliveryType: 'matched' | 'direct_paid';
  isMutualMatch: boolean;
}

export interface ThreadResponse {
  otherProfileId: string;
  page: number;
  limit: number;
  total: number;
  messages: NikahMessageItem[];
}

export interface InboxConversationItem {
  profile: Partial<MatrimonyProfile> & { _id: string };
  lastMessage: NikahMessageItem;
  messageCount: number;
}

export interface InboxResponse {
  count: number;
  conversations: InboxConversationItem[];
}

export interface BlockUserResponse {
  blocked: boolean;
  targetProfileId: string;
}

export interface ReportUserResponse {
  reported: boolean;
  reportId: string;
}

const buildConfig = (profileId: string, params?: Record<string, any>) => ({
  baseURL: MARRIAGE_BASE_URL,
  headers: {
    'x-profile-id': profileId,
  },
  params,
});

export const nikahService = {
  // GET /api/matches?includeOutside=false&page=1&limit=20
  getMatches: async (
    profileId: string,
    options?: { includeOutside?: boolean; page?: number; limit?: number }
  ): Promise<GetMatchesResponse> => {
    const params = {
      includeOutside: options?.includeOutside ?? false,
      page: options?.page ?? 1,
      limit: options?.limit ?? 20,
    };
    try {
      const response = await apiClient.get<GetMatchesResponse>(
        '/api/matches',
        buildConfig(profileId, params)
      );
      return response.data;
    } catch (error: any) {
      console.error('[nikahService] GET /api/matches FAILED:', {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
        params,
      });
      throw error;
    }
  },

  // GET /api/matches/mutual
  getMutualMatches: async (profileId: string): Promise<MutualMatchesResponse> => {
    try {
      const response = await apiClient.get<MutualMatchesResponse>(
        '/api/matches/mutual',
        buildConfig(profileId)
      );
      return response.data;
    } catch (error: any) {
      console.error('[nikahService] GET /api/matches/mutual FAILED:', {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
      });
      throw error;
    }
  },

  // GET /api/matches/sent
  getSentInterests: async (profileId: string): Promise<SentInterestsResponse> => {
    try {
      const response = await apiClient.get<SentInterestsResponse>(
        '/api/matches/sent',
        buildConfig(profileId)
      );
      return response.data;
    } catch (error: any) {
      console.error('[nikahService] GET /api/matches/sent FAILED:', {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
      });
      throw error;
    }
  },

  // POST /api/matches/like
  sendLike: async (
    profileId: string,
    targetProfileId: string
  ): Promise<LikeMatchResponse> => {
    const payload = { targetProfileId };
    try {
      const response = await apiClient.post<LikeMatchResponse>(
        '/api/matches/like',
        payload,
        buildConfig(profileId)
      );
      return response.data;
    } catch (error: any) {
      console.error('[nikahService] POST /api/matches/like FAILED:', {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
        payload,
      });
      throw error;
    }
  },

  // POST /api/matches/pass
  passMatch: async (
    profileId: string,
    targetProfileId: string
  ): Promise<PassMatchResponse> => {
    const payload = { targetProfileId };
    try {
      const response = await apiClient.post<PassMatchResponse>(
        '/api/matches/pass',
        payload,
        buildConfig(profileId)
      );
      return response.data;
    } catch (error: any) {
      console.error('[nikahService] POST /api/matches/pass FAILED:', {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
        payload,
      });
      throw error;
    }
  },

  // POST /api/messages/send
  sendMessage: async (
    profileId: string,
    recipientProfileId: string,
    body: string
  ): Promise<SendMessageResponse> => {
    const payload = { recipientProfileId, body };
    try {
      const response = await apiClient.post<SendMessageResponse>(
        '/api/messages/send',
        payload,
        buildConfig(profileId)
      );
      return response.data;
    } catch (error: any) {
      console.error('[nikahService] POST /api/messages/send FAILED:', {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
        recipientProfileId,
      });
      throw error;
    }
  },

  // GET /api/messages/inbox
  getInbox: async (profileId: string): Promise<InboxResponse> => {
    try {
      const response = await apiClient.get<InboxResponse>(
        '/api/messages/inbox',
        buildConfig(profileId)
      );
      return response.data;
    } catch (error: any) {
      console.error('[nikahService] GET /api/messages/inbox FAILED:', {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
      });
      throw error;
    }
  },

  // GET /api/messages/thread/:otherProfileId
  getThread: async (
    profileId: string,
    otherProfileId: string,
    options?: { page?: number; limit?: number }
  ): Promise<ThreadResponse> => {
    const params = {
      page: options?.page ?? 1,
      limit: options?.limit ?? 50,
    };
    try {
      const response = await apiClient.get<ThreadResponse>(
        `/api/messages/thread/${otherProfileId}`,
        buildConfig(profileId, params)
      );
      return response.data;
    } catch (error: any) {
      console.error(`[nikahService] GET /api/messages/thread/${otherProfileId} FAILED:`, {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
        params,
      });
      throw error;
    }
  },

  // POST /api/safety/block
  blockUser: async (
    profileId: string,
    targetProfileId: string
  ): Promise<BlockUserResponse> => {
    const payload = { targetProfileId };
    try {
      const response = await apiClient.post<BlockUserResponse>(
        '/api/safety/block',
        payload,
        buildConfig(profileId)
      );
      return response.data;
    } catch (error: any) {
      console.error('[nikahService] POST /api/safety/block FAILED:', {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
        payload,
      });
      throw error;
    }
  },

  // POST /api/safety/report
  reportUser: async (
    profileId: string,
    targetProfileId: string,
    reason: string,
    details?: string
  ): Promise<ReportUserResponse> => {
    const payload = { targetProfileId, reason, details };
    try {
      const response = await apiClient.post<ReportUserResponse>(
        '/api/safety/report',
        payload,
        buildConfig(profileId)
      );
      return response.data;
    } catch (error: any) {
      console.error('[nikahService] POST /api/safety/report FAILED:', {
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
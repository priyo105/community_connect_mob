import * as FileSystem from 'expo-file-system/legacy';
import { apiClient } from './api';
import { MARRIAGE_BASE_URL } from './apiUrls';

export type Gender = 'male' | 'female';
export type ManagedBy = 'self' | 'parent' | 'sibling' | 'relative';
export type MaritalStatus = 'never_married' | 'divorced' | 'widowed' | 'annulled';
export type PrayerHabit = 'always' | 'usually' | 'sometimes' | 'rarely';

export interface ProfilePhoto {
  url: string;
  key?: string;
  isPrimary: boolean;
  isBlurred: boolean;
}

export interface PartnerPreferences {
  ageMin?: number;
  ageMax?: number;
  heightMinCm?: number;
  heightMaxCm?: number;
  preferredDistricts?: string[];
  preferredCountries?: string[];
  maritalStatuses?: MaritalStatus[];
  [key: string]: any;
}

export interface MatrimonyProfile {
  _id: string;
  ownerUserId?: string;
  gender: Gender;
  managedBy: ManagedBy;
  guardianName?: string;
  guardianRelation?: string;
  fullName?: string;
  dateOfBirth?: string;
  age?: number;
  heightFeet?: number;
  heightInches?: number;
  heightCm?: number;
  maritalStatus?: MaritalStatus;
  currentCity?: string;
  currentCountry?: string;
  homeDistrict?: string;
  educationTitle?: string;
  educationLevel?: number;
  profession?: string;
  prayerHabit?: PrayerHabit;
  sect?: string;
  familyLocation?: string;
  aboutMe?: string;
  familyBackground?: string;
  interests?: string[];
  preferences?: PartnerPreferences;
  photos?: ProfilePhoto[];
  onboardingStep?: number;
  isComplete?: boolean;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// --- Payloads & Responses ---

export interface CreateProfilePayload {
  gender: Gender;
  managedBy: ManagedBy;
  guardianName?: string;
  guardianRelation?: string;
}

export interface UpdateStepPayload {
  step: 2 | 3 | 4 | 5;
  data: Record<string, any>;
}

export interface PhotoUploadUrlPayload {
  mimeType?: string;
  fileName?: string;
}

export interface PhotoUploadUrlResponse {
  success?: boolean;
  uploadUrl: string;
  key: string;
  publicUrl: string;
}

export interface SavePhotosPayload {
  photos: ProfilePhoto[];
}

export interface MyProfilesResponse {
  success?: boolean;
  count?: number;
  profiles: MatrimonyProfile[];
}

export interface ProfileResponse {
  success?: boolean;
  message?: string;
  profile: MatrimonyProfile;
}

export interface DeleteProfileResponse {
  success?: boolean;
  message?: string;
  [key: string]: any;
}

function normalizeUploadMimeType(mimeType?: string): string {
  const clean = (mimeType || 'image/jpeg').trim().toLowerCase();
  if (clean === 'image/jpg') return 'image/jpeg';
  if (['image/jpeg', 'image/png', 'image/webp'].includes(clean)) return clean;
  return 'image/jpeg';
}

export const marriageService = {
  // GET /api/v1/profiles/me
  getMyProfiles: async (): Promise<MyProfilesResponse> => {
    try {
      const response = await apiClient.get<MyProfilesResponse>('/api/v1/profiles/me', {
        baseURL: MARRIAGE_BASE_URL,
      });
      return response.data;
    } catch (error: any) {
      console.error('[marriageService] GET /api/v1/profiles/me FAILED:', {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
      });
      throw error;
    }
  },

  // POST /api/v1/profiles (Step 1)
  createProfile: async (payload: CreateProfilePayload): Promise<ProfileResponse> => {
    try {
      const response = await apiClient.post<ProfileResponse>('/api/v1/profiles', payload, {
        baseURL: MARRIAGE_BASE_URL,
      });
      return response.data;
    } catch (error: any) {
      console.error('[marriageService] POST /api/v1/profiles FAILED:', {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
        payload,
      });
      throw error;
    }
  },

  // PATCH /api/v1/profiles/:profileId/step (Steps 2–5)
  updateProfileStep: async (
    profileId: string,
    payload: UpdateStepPayload
  ): Promise<ProfileResponse> => {
    try {
      const response = await apiClient.patch<ProfileResponse>(
        `/api/v1/profiles/${profileId}/step`,
        payload,
        {
          baseURL: MARRIAGE_BASE_URL,
        }
      );
      return response.data;
    } catch (error: any) {
      console.error(
        `[marriageService] PATCH /api/v1/profiles/${profileId}/step FAILED:`,
        {
          message: error?.message,
          status: error?.response?.status,
          data: error?.response?.data,
          url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
          payload,
        }
      );
      throw error;
    }
  },

  // POST /api/v1/profiles/:profileId/photos/upload-url
  getPhotoUploadUrl: async (
    profileId: string,
    payload: PhotoUploadUrlPayload = { mimeType: 'image/jpeg' }
  ): Promise<PhotoUploadUrlResponse> => {
    const normalizedPayload: PhotoUploadUrlPayload = {
      ...payload,
      mimeType: normalizeUploadMimeType(payload.mimeType),
    };
    try {
      const response = await apiClient.post<PhotoUploadUrlResponse>(
        `/api/v1/profiles/${profileId}/photos/upload-url`,
        normalizedPayload,
        {
          baseURL: MARRIAGE_BASE_URL,
        }
      );
      return response.data;
    } catch (error: any) {
      console.error(
        `[marriageService] POST /api/v1/profiles/${profileId}/photos/upload-url FAILED:`,
        {
          message: error?.message,
          status: error?.response?.status,
          data: error?.response?.data,
          url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
          payload: normalizedPayload,
        }
      );
      throw error;
    }
  },

  // Direct PUT to Cloudflare R2 presigned URL via native binary upload (no auth header)
  uploadPhotoToR2: async (
    uploadUrl: string,
    fileUri: string,
    mimeType = 'image/jpeg'
  ): Promise<void> => {
    const contentType = normalizeUploadMimeType(mimeType);
    try {
      const fileInfo = await FileSystem.getInfoAsync(fileUri);
      console.log('[marriageService] Local file info:', fileInfo);

      if (!fileInfo.exists) {
        throw new Error('Local photo is missing');
      }

      if ((fileInfo.size ?? 0) < 1024) {
        throw new Error(
          `Local photo too small (${fileInfo.size ?? 0} bytes)`
        );
      }

      const result = await FileSystem.uploadAsync(uploadUrl, fileUri, {
        httpMethod: 'PUT',
        uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
        headers: {
          'Content-Type': contentType,
        },
      });

      if (result.status < 200 || result.status >= 300) {
        throw new Error(
          `R2 upload failed with status ${result.status}: ${result.body}`
        );
      }
    } catch (error: any) {
      console.error('[marriageService] PUT R2 presigned URL FAILED:', {
        message: error?.message,
        uploadUrl,
        mimeType: contentType,
      });
      throw error;
    }
  },

  // PATCH /api/v1/profiles/:profileId/photos
  savePhotos: async (
    profileId: string,
    payload: SavePhotosPayload
  ): Promise<ProfileResponse> => {
    try {
      const response = await apiClient.patch<ProfileResponse>(
        `/api/v1/profiles/${profileId}/photos`,
        payload,
        {
          baseURL: MARRIAGE_BASE_URL,
        }
      );
      return response.data;
    } catch (error: any) {
      console.error(
        `[marriageService] PATCH /api/v1/profiles/${profileId}/photos FAILED:`,
        {
          message: error?.message,
          status: error?.response?.status,
          data: error?.response?.data,
          url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
          payload,
        }
      );
      throw error;
    }
  },

  // GET /api/v1/profiles/:profileId
  getProfileById: async (profileId: string): Promise<ProfileResponse> => {
    try {
      const response = await apiClient.get<ProfileResponse>(
        `/api/v1/profiles/${profileId}`,
        {
          baseURL: MARRIAGE_BASE_URL,
        }
      );
      return response.data;
    } catch (error: any) {
      console.error(
        `[marriageService] GET /api/v1/profiles/${profileId} FAILED:`,
        {
          message: error?.message,
          status: error?.response?.status,
          data: error?.response?.data,
          url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
        }
      );
      throw error;
    }
  },

  // DELETE /api/v1/profiles/:profileId
  deactivateProfile: async (profileId: string): Promise<DeleteProfileResponse> => {
    try {
      const response = await apiClient.delete<DeleteProfileResponse>(
        `/api/v1/profiles/${profileId}`,
        {
          baseURL: MARRIAGE_BASE_URL,
        }
      );
      return response.data;
    } catch (error: any) {
      console.error(
        `[marriageService] DELETE /api/v1/profiles/${profileId} FAILED:`,
        {
          message: error?.message,
          status: error?.response?.status,
          data: error?.response?.data,
          url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
        }
      );
      throw error;
    }
  },
};
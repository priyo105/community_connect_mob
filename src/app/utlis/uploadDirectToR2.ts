import { apiClient } from '../api/api';
import { JOBS_BASE_URL, R2_BASE_URL } from '../api/apiUrls';

export interface PickedResumeFile {
  uri: string;
  name: string;
  size?: number;
  mimeType?: string;
}

export const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateResumeFile(file: PickedResumeFile): string | null {
  if (file.size && file.size > MAX_RESUME_SIZE_BYTES) {
    return 'Please choose a resume smaller than 5 MB.';
  }

  const lowerName = file.name.toLowerCase();
  const validExt =
    lowerName.endsWith('.pdf') ||
    lowerName.endsWith('.doc') ||
    lowerName.endsWith('.docx');

  const validMime =
    file.mimeType === 'application/pdf' ||
    file.mimeType === 'application/msword' ||
    file.mimeType ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  if (!validExt && !validMime) {
    return 'Only PDF, DOC, and DOCX files are supported.';
  }

  return null;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Ready to upload';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function resolveR2Url(urlOrKey?: string | null): string | undefined {
  if (!urlOrKey) return undefined;
  const trimmed = urlOrKey.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `${R2_BASE_URL.replace(/\/+$/, '')}/${trimmed.replace(/^\/+/, '')}`;
}

export async function uploadResumeToBackend(file: PickedResumeFile): Promise<string> {
  const formData = new FormData();
  formData.append('file', {
    uri: file.uri,
    name: file.name,
    type: file.mimeType || 'application/pdf',
  } as any);

  const response = await apiClient.post<{
    resumeUrl?: string;
    url?: string;
    key?: string;
  }>('/api/upload/resume', formData, {
    baseURL: JOBS_BASE_URL,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  const resolved = resolveR2Url(
    response.data.resumeUrl || response.data.url || response.data.key
  );

  if (!resolved) {
    throw new Error('Upload succeeded but no resume URL was returned');
  }

  return resolved;
}
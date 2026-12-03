import { R2_BASE_URL } from '../api/apiUrls';

export interface PickedResumeFile {
  uri: string;
  name: string;
  size?: number;
  mimeType?: string;
}

export const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_RESUME_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];


export function resolveR2Url(urlOrKey?: string | null): string | undefined {
  if (!urlOrKey) return undefined;
  const trimmed = urlOrKey.trim();
  if (!trimmed) return undefined;

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  const base = R2_BASE_URL.replace(/\/+$/, '');
  const key = trimmed.replace(/^\/+/, '');
  return `${base}/${key}`;
}

/**
 * Validates resume file size and extension/MIME type.
 * Returns an error message string if invalid, or null if valid.
 */
export function validateResumeFile(file: PickedResumeFile): string | null {
  if (file.size && file.size > MAX_RESUME_SIZE_BYTES) {
    return 'Please select a resume smaller than 5 MB.';
  }

  const lowerName = file.name.toLowerCase();
  const hasValidExtension =
    lowerName.endsWith('.pdf') ||
    lowerName.endsWith('.doc') ||
    lowerName.endsWith('.docx');

  const hasValidMime = file.mimeType
    ? ALLOWED_RESUME_MIME_TYPES.includes(file.mimeType)
    : false;

  if (!hasValidExtension && !hasValidMime) {
    return 'Only PDF, DOC, and DOCX files are supported.';
  }

  return null;
}

/**
 * Formats bytes into a human-readable file size string (e.g. "420 KB" or "1.4 MB").
 */
export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Ready to upload';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Builds a React Native FormData payload for multipart file uploads.
 */
export function buildResumeFormData(
  file: PickedResumeFile,
  fieldName = 'file'
): FormData {
  const formData = new FormData();
  formData.append(fieldName, {
    uri: file.uri,
    name: file.name,
    type: file.mimeType || 'application/pdf',
  } as any);
  return formData;
}
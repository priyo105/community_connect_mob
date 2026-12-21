import { ApplyJobPayload } from '../api/applicationService';

export interface ApplyFormDraft {
  applicantName: string;
  applicantEmail: string;
  phoneNumber?: string;
  relevantExperience?: string;
  expectedSalary?: string;
  coverNote?: string;
  portfolioUrl?: string;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function normalizeUrl(url?: string): string | undefined {
  const trimmed = url?.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function validateContactStep(
  name: string,
  email: string
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!name.trim()) {
    errors.applicantName = 'Full name is required';
  }

  if (!email.trim()) {
    errors.applicantEmail = 'Email address is required';
  } else if (!isValidEmail(email)) {
    errors.applicantEmail = 'Enter a valid email address';
  }

  return errors;
}

export function buildApplyJobPayload(
  draft: ApplyFormDraft,
  resumeUrl?: string
): ApplyJobPayload {
  return {
    applicantName: draft.applicantName.trim(),
    applicantEmail: draft.applicantEmail.trim(),
    applicantContact: draft.phoneNumber?.trim() || undefined,
    relevantExperience: draft.relevantExperience?.trim() || undefined,
    expectedSalary: draft.expectedSalary?.trim() || undefined,
    coverNote: draft.coverNote?.trim() || undefined,
    portfolioUrl: normalizeUrl(draft.portfolioUrl),
    resumeUrl: resumeUrl?.trim() || undefined,
  };
}
import type { StudentRegistrationPayload, Volunteer } from '../types/portal';

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  const email = normalizeEmail(raw);
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

/**
 * Strips spaces, dashes, and optional +91/0 prefix, returning 10 digits when valid.
 */
export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidIndianMobile(raw: string): boolean {
  const normalized = normalizeIndianPhone(raw);
  return /^[6-9]\d{9}$/.test(normalized);
}

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

export function generateNextVolunteerId(existing: Pick<Volunteer, 'volunteerId'>[]): string {
  let maxNum = 0;
  for (const item of existing) {
    const match = /^PM-(\d+)$/.exec(item.volunteerId);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return `PM-${String(maxNum + 1).padStart(4, '0')}`;
}

export function mergeCustomSkill(current: string[], rawSkill: string): string[] {
  const cleaned = rawSkill.trim().replace(/\s+/g, ' ');
  if (!cleaned) return current;
  const exists = current.some((item) => item.toLowerCase() === cleaned.toLowerCase());
  if (exists) return current;
  return [...current, cleaned];
}

export type RegistrationFieldErrors = Partial<
  Record<
    | 'fullName'
    | 'email'
    | 'gender'
    | 'phone'
    | 'emergencyContactName'
    | 'emergencyContactPhone'
    | 'cityArea'
    | 'college'
    | 'collegeRollNumber'
    | 'courseYear'
    | 'skillsInterests'
    | 'pin'
    | 'confirmPin'
    | 'proposalTitle'
    | 'proposalDescription',
    string
  >
>;

export function validateRegistrationPayload(
  payload: StudentRegistrationPayload,
): RegistrationFieldErrors {
  const errors: RegistrationFieldErrors = {};

  if (payload.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }

  if (!payload.email.trim()) {
    errors.email = 'Email ID is required as your permanent login ID.';
  } else if (!isValidEmail(payload.email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!payload.gender) {
    errors.gender = 'Please select your gender.';
  }

  if (!payload.phone.trim()) {
    errors.phone = '10-digit mobile number is required.';
  } else if (!isValidIndianMobile(payload.phone)) {
    errors.phone = 'Enter a valid 10-digit Indian mobile number (starting with 6–9).';
  }

  if (payload.emergencyContactName.trim().length < 2) {
    errors.emergencyContactName = 'Please enter an emergency contact name.';
  }

  if (!payload.emergencyContactPhone.trim()) {
    errors.emergencyContactPhone = 'Emergency contact number is required.';
  } else if (!isValidIndianMobile(payload.emergencyContactPhone)) {
    errors.emergencyContactPhone = 'Enter a valid 10-digit Indian mobile number.';
  } else if (
    isValidIndianMobile(payload.phone) &&
    normalizeIndianPhone(payload.phone) === normalizeIndianPhone(payload.emergencyContactPhone)
  ) {
    errors.emergencyContactPhone = 'Use a different number from your own mobile.';
  }

  if (payload.cityArea.trim().length < 2) {
    errors.cityArea = 'Please enter your city or Ahmedabad area.';
  }

  if (payload.college.trim().length < 2) {
    errors.college = 'Please enter your college or institution name.';
  }

  if (payload.collegeRollNumber.trim().length < 1) {
    errors.collegeRollNumber = 'College roll number is required.';
  }

  if (payload.courseYear.trim().length < 2) {
    errors.courseYear = 'Please enter your course and current year (e.g., B.Sc Env. Science, 2nd Year).';
  }

  if (!payload.skillsInterests || payload.skillsInterests.length === 0) {
    errors.skillsInterests = 'Select at least one skill or environmental interest.';
  }

  if (!isValidPin(payload.pin)) {
    errors.pin = 'Enter a 4-digit numeric PIN.';
  }

  if (!isValidPin(payload.confirmPin)) {
    errors.confirmPin = 'Confirm your 4-digit PIN.';
  } else if (payload.pin !== payload.confirmPin) {
    errors.confirmPin = 'PINs do not match.';
  }

  const pTitle = payload.proposalTitle?.trim() ?? '';
  const pDesc = payload.proposalDescription?.trim() ?? '';
  if ((pTitle && !pDesc) || (!pTitle && pDesc)) {
    if (!pTitle) errors.proposalTitle = 'Add a short title for your optional proposal.';
    if (!pDesc) errors.proposalDescription = 'Add a brief description for your optional proposal.';
  }

  return errors;
}

export function validateStudentLogin(email: string, pin: string): { email?: string; pin?: string } {
  const errors: { email?: string; pin?: string } = {};
  if (!email.trim()) {
    errors.email = 'Please enter your registered email ID.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!isValidPin(pin)) {
    errors.pin = 'Enter your 4-digit PIN.';
  }
  return errors;
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** i;
  return `${value.toFixed(i >= 2 ? 1 : 0)} ${units[i]}`;
}

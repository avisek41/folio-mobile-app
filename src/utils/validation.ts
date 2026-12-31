const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | null {
  if (!email.trim()) return 'Email is required';
  if (!EMAIL_PATTERN.test(email.trim())) return 'Enter a valid email address';
  return null;
}

export function validatePassword(password: string, label = 'Password'): string | null {
  if (!password) return `${label} is required`;
  if (password.length < 6) return `${label} must be at least 6 characters`;
  return null;
}

export function validateSignup(input: {
  email: string;
  password: string;
  confirmPassword: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const emailError = validateEmail(input.email);
  const passwordError = validatePassword(input.password);
  const confirmError = validatePassword(input.confirmPassword, 'Confirm password');
  if (emailError) errors.email = emailError;
  if (passwordError) errors.password = passwordError;
  if (confirmError) errors.confirmPassword = confirmError;
  if (!errors.password && !errors.confirmPassword && input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }
  return errors;
}

export function validateLogin(input: { email: string; password: string }): Record<string, string> {
  const errors: Record<string, string> = {};
  const emailError = validateEmail(input.email);
  if (emailError) errors.email = emailError;
  if (!input.password) errors.password = 'Password is required';
  return errors;
}

export function validateChangePassword(input: {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.currentPassword) errors.currentPassword = 'Current password is required';
  const newError = validatePassword(input.newPassword, 'New password');
  const confirmError = validatePassword(input.confirmNewPassword, 'Confirm password');
  if (newError) errors.newPassword = newError;
  if (confirmError) errors.confirmNewPassword = confirmError;
  if (!errors.newPassword && !errors.confirmNewPassword && input.newPassword !== input.confirmNewPassword) {
    errors.confirmNewPassword = 'Passwords do not match';
  }
  if (
    !errors.currentPassword &&
    !errors.newPassword &&
    input.currentPassword === input.newPassword
  ) {
    errors.newPassword = 'New password must be different from current password';
  }
  return errors;
}

export function validatePost(input: {
  title: string;
  subtitle: string;
  content: string;
  tags: string[];
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.title.trim().length < 5) {
    errors.title = 'Title must be at least 5 characters';
  }
  if (!input.subtitle.trim()) {
    errors.subtitle = 'Subtitle is required';
  }
  if (input.content.trim().length < 10) {
    errors.content = 'Content must be at least 10 characters';
  }
  if (input.tags.length > 10) {
    errors.tags = 'You can add up to 10 tags';
  }
  if (input.tags.some((tag) => !tag.trim())) {
    errors.tags = 'Tags cannot be empty';
  }
  return errors;
}

export function validateComment(content: string): string | null {
  if (!content.trim()) return 'Comment cannot be empty';
  if (content.trim().length > 2000) return 'Comment must be 2000 characters or fewer';
  return null;
}

export const MAX_COVER_BYTES = 3 * 1024 * 1024;
export const ALLOWED_COVER_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function validateCoverAsset(input: {
  mimeType?: string | null;
  fileSize?: number | null;
  fileName?: string | null;
}): string | null {
  const mime = normalizeMime(input.mimeType, input.fileName);
  if (!mime || !ALLOWED_COVER_MIME.has(mime)) {
    return 'Cover image must be a JPEG, PNG, or WebP file';
  }
  if (typeof input.fileSize === 'number' && input.fileSize > MAX_COVER_BYTES) {
    return 'Cover image must be 3MB or smaller';
  }
  return null;
}

export function normalizeMime(mimeType?: string | null, fileName?: string | null): string | null {
  if (mimeType && ALLOWED_COVER_MIME.has(mimeType)) return mimeType;
  const name = fileName?.toLowerCase() ?? '';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  return mimeType ?? null;
}

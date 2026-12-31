import { apiRequest } from './client';
import type {
  ChangePasswordResult,
  LogoutAllResult,
  MessageResult,
  SessionInfo,
  TokenPair,
} from './types';

export function login(email: string, password: string) {
  return apiRequest<TokenPair>('/auth/login', {
    method: 'POST',
    body: { email, password },
    skipRefresh: true,
  });
}

export function logout(refreshToken?: string | null) {
  return apiRequest<MessageResult>('/auth/logout', {
    method: 'POST',
    auth: true,
    body: refreshToken ? { refreshToken } : {},
  });
}

export function listSessions() {
  return apiRequest<SessionInfo[]>('/auth/sessions', { auth: true });
}

export function revokeSession(familyId: string) {
  return apiRequest<MessageResult>(`/auth/sessions/${encodeURIComponent(familyId)}`, {
    method: 'DELETE',
    auth: true,
  });
}

export function logoutAll() {
  return apiRequest<LogoutAllResult>('/auth/logout-all', {
    method: 'POST',
    auth: true,
  });
}

export function changePassword(input: {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}) {
  return apiRequest<ChangePasswordResult>('/auth/change-password', {
    method: 'POST',
    auth: true,
    body: input,
  });
}

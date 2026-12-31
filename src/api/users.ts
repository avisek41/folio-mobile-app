import { apiRequest } from './client';
import type {
  AuthorDirectoryItem,
  Paginated,
  SignupResult,
  UserProfile,
} from './types';

export function signup(email: string, password: string, confirmPassword: string) {
  return apiRequest<SignupResult>('/users', {
    method: 'POST',
    body: { email, password, confirmPassword },
    skipRefresh: true,
  });
}

export function listUsers(page = 1, limit = 10) {
  return apiRequest<Paginated<AuthorDirectoryItem>>('/users', {
    query: { page, limit },
  });
}

export function getMe() {
  return apiRequest<UserProfile>('/users/me', { auth: true });
}

export async function findAuthorById(authorId: number): Promise<AuthorDirectoryItem | null> {
  let page = 1;
  let totalPages = 1;
  do {
    const result = await listUsers(page, 50);
    const match = result.data.find((author) => author.id === authorId);
    if (match) return match;
    totalPages = Math.max(result.meta.totalPages, 1);
    page += 1;
  } while (page <= totalPages);
  return null;
}

export async function listAllAuthorsMap(): Promise<Record<number, string>> {
  const map: Record<number, string> = {};
  let page = 1;
  let totalPages = 1;
  do {
    const result = await listUsers(page, 50);
    for (const author of result.data) {
      map[author.id] = author.email;
    }
    totalPages = Math.max(result.meta.totalPages, 1);
    page += 1;
  } while (page <= totalPages);
  return map;
}

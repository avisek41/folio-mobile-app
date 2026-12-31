import { apiRequest } from './client';
import type { TagDirectoryItem } from './types';

export function listTags() {
  return apiRequest<TagDirectoryItem[]>('/tags');
}

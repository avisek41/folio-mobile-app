import { apiRequest } from './client';
import type { Comment, Paginated } from './types';

export function listComments(postId: number, page = 1, limit = 10) {
  return apiRequest<Paginated<Comment>>(`/posts/${postId}/comments`, {
    auth: 'optional',
    query: { page, limit },
  });
}

export function createComment(postId: number, content: string) {
  return apiRequest<Comment>(`/posts/${postId}/comments`, {
    method: 'POST',
    auth: true,
    body: { content },
  });
}

export function updateComment(id: number, content: string) {
  return apiRequest<Comment>(`/comments/${id}`, {
    method: 'PATCH',
    auth: true,
    body: { content },
  });
}

export function deleteComment(id: number) {
  return apiRequest<Comment>(`/comments/${id}`, {
    method: 'DELETE',
    auth: true,
  });
}

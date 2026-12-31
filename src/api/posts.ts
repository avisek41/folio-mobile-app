import { Platform } from 'react-native';

import { apiRequest } from './client';
import type {
  BookmarkResult,
  CoverAsset,
  CreatePostInput,
  LikeResult,
  ListPostsQuery,
  Paginated,
  PostDetail,
  PostListItem,
  UpdatePostInput,
} from './types';

export function listPosts(query: ListPostsQuery = {}) {
  return apiRequest<Paginated<PostListItem>>('/posts', {
    auth: 'optional',
    query: {
      page: query.page,
      limit: query.limit,
      published: query.published,
      tag: query.tag,
      search: query.search,
      sortBy: query.sortBy,
      order: query.order,
    },
  });
}

export function listBookmarks(page = 1, limit = 10) {
  return apiRequest<Paginated<PostListItem>>('/posts/bookmarks', {
    auth: true,
    query: { page, limit },
  });
}

export function getPostById(id: number) {
  return apiRequest<PostDetail>(`/posts/${id}`, { auth: 'optional' });
}

export function createPost(input: CreatePostInput) {
  return apiRequest<PostDetail>('/posts', {
    method: 'POST',
    auth: true,
    body: input,
  });
}

export function updatePost(id: number, input: UpdatePostInput) {
  return apiRequest<PostDetail>(`/posts/${id}`, {
    method: 'PATCH',
    auth: true,
    body: input,
  });
}

export function deletePost(id: number) {
  return apiRequest<PostListItem>(`/posts/${id}`, {
    method: 'DELETE',
    auth: true,
  });
}

export function toggleLike(id: number) {
  return apiRequest<LikeResult>(`/posts/${id}/like`, {
    method: 'POST',
    auth: true,
  });
}

export function toggleBookmark(id: number) {
  return apiRequest<BookmarkResult>(`/posts/${id}/bookmark`, {
    method: 'POST',
    auth: true,
  });
}

export async function uploadCover(id: number, asset: CoverAsset) {
  const formData = new FormData();
  const fileName = asset.fileName?.trim() || guessFileName(asset.mimeType);
  const mimeType = asset.mimeType || 'image/jpeg';

  if (Platform.OS === 'web') {
    const response = await fetch(asset.uri);
    const blob = await response.blob();
    formData.append('file', blob, fileName);
  } else {
    formData.append('file', {
      uri: asset.uri,
      name: fileName,
      type: mimeType,
    } as unknown as Blob);
  }

  return apiRequest<PostListItem>(`/posts/${id}/cover`, {
    method: 'POST',
    auth: true,
    formData,
  });
}

export function deleteCover(id: number) {
  return apiRequest<PostListItem>(`/posts/${id}/cover`, {
    method: 'DELETE',
    auth: true,
  });
}

function guessFileName(mimeType?: string | null): string {
  if (mimeType === 'image/png') return 'cover.png';
  if (mimeType === 'image/webp') return 'cover.webp';
  return 'cover.jpg';
}

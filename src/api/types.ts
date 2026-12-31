export type TokenPair = {
  accessToken: string;
  refreshToken: string;
};

export type PaginationMeta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type Paginated<T> = {
  data: T[];
  meta: PaginationMeta;
};

export type HealthStatus = {
  status: 'ok' | 'error';
  database: 'up' | 'down';
};

export type UserProfile = {
  id: number;
  email: string;
  createdAt: string;
};

export type TagSummary = {
  id: number;
  name: string;
};

export type TagDirectoryItem = TagSummary & {
  createdAt: string;
  _count: { posts: number };
};

export type PostListItem = {
  id: number;
  title: string;
  subtitle: string;
  content: string;
  published: boolean;
  coverImageUrl: string | null;
  coverImagePath: string | null;
  createdAt: string;
  updatedAt: string;
  authorId: number;
  tags: TagSummary[];
};

export type PostDetail = PostListItem & {
  _count: { comments: number; likes: number };
  likedByMe: boolean;
  bookmarkedByMe: boolean;
};

export type AuthorPost = {
  id: number;
  title: string;
  subtitle: string;
  content: string;
  published: boolean;
  coverImageUrl: string | null;
  createdAt: string;
  updatedAt: string;
  authorId: number;
};

export type AuthorDirectoryItem = UserProfile & {
  posts: AuthorPost[];
};

export type CommentAuthor = {
  id: number;
  email: string;
};

export type Comment = {
  id: number;
  content: string;
  postId: number;
  authorId: number;
  createdAt: string;
  updatedAt: string;
  author: CommentAuthor;
};

export type SessionInfo = {
  id: string;
  familyId: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
};

export type LikeResult = {
  postId: number;
  liked: boolean;
  likeCount: number;
};

export type BookmarkResult = {
  postId: number;
  bookmarked: boolean;
};

export type MessageResult = {
  message: string;
};

export type SignupResult = TokenPair & {
  message: string;
};

export type LogoutAllResult = MessageResult & {
  revokedSessions: number;
};

export type ChangePasswordResult = MessageResult & {
  revokedSessions: number;
};

export type PostSortBy = 'createdAt' | 'updatedAt';
export type SortOrder = 'asc' | 'desc';

export type ListPostsQuery = {
  page?: number;
  limit?: number;
  published?: boolean;
  tag?: string;
  search?: string;
  sortBy?: PostSortBy;
  order?: SortOrder;
};

export type CreatePostInput = {
  title: string;
  subtitle: string;
  content: string;
  published?: boolean;
  tags?: string[];
};

export type UpdatePostInput = Partial<CreatePostInput>;

export type CoverAsset = {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  fileSize?: number | null;
};

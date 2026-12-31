import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { getErrorMessage, isBackendUnavailableError } from '@/api/errors';
import * as postsApi from '@/api/posts';
import type { PostDetail } from '@/api/types';
import * as usersApi from '@/api/users';
import { useAuth } from '@/auth/AuthProvider';
import { BackendUnavailableView } from '@/components/BackendUnavailableView';
import { CommentsSection } from '@/components/CommentsSection';
import { MarkdownBody } from '@/components/MarkdownBody';
import { Badge, Button, Chip, EmptyState, LoadingBlock, Screen } from '@/components/ui';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { confirmAction, notify } from '@/utils/confirm';
import { formatDate, pluralize } from '@/utils/format';

export function PostDetailView({ postId }: { postId: number }) {
  const theme = useTheme();
  const { user, isAuthenticated } = useAuth();
  const [post, setPost] = useState<PostDetail | null>(null);
  const [authorEmail, setAuthorEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backendUnavailable, setBackendUnavailable] = useState(false);
  const [acting, setActing] = useState(false);

  const load = useCallback(async () => {
    try {
      const detail = await postsApi.getPostById(postId);
      setPost(detail);
      setError(null);
      setBackendUnavailable(false);
      void usersApi
        .findAuthorById(detail.authorId)
        .then((author) => setAuthorEmail(author?.email ?? null))
        .catch(() => setAuthorEmail(null));
    } catch (err) {
      setPost(null);
      setAuthorEmail(null);
      setError(getErrorMessage(err, 'Post not found'));
      setBackendUnavailable(isBackendUnavailableError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [postId]);

  useEffect(() => {
    let cancelled = false;
    const request = postsApi.getPostById(postId);
    void request
      .then((detail) => {
        if (!cancelled) {
          setPost(detail);
          setError(null);
          setBackendUnavailable(false);
          void usersApi
            .findAuthorById(detail.authorId)
            .then((author) => {
              if (!cancelled) setAuthorEmail(author?.email ?? null);
            })
            .catch(() => {
              if (!cancelled) setAuthorEmail(null);
            });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setPost(null);
          setAuthorEmail(null);
          setError(getErrorMessage(err, 'Post not found'));
          setBackendUnavailable(isBackendUnavailableError(err));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [postId]);

  const requireAuth = () => {
    if (isAuthenticated) return true;
    router.push('/login');
    return false;
  };

  const onLike = async () => {
    if (!post || !requireAuth()) return;
    setActing(true);
    try {
      const result = await postsApi.toggleLike(post.id);
      setPost({
        ...post,
        likedByMe: result.liked,
        _count: { ...post._count, likes: result.likeCount },
      });
    } catch (err) {
      notify('Could not update like', getErrorMessage(err));
    } finally {
      setActing(false);
    }
  };

  const onBookmark = async () => {
    if (!post || !requireAuth()) return;
    setActing(true);
    try {
      const result = await postsApi.toggleBookmark(post.id);
      setPost({ ...post, bookmarkedByMe: result.bookmarked });
    } catch (err) {
      notify('Could not update bookmark', getErrorMessage(err));
    } finally {
      setActing(false);
    }
  };

  const onPublish = async () => {
    if (!post) return;
    const confirmed = await confirmAction(
      'Publish this story?',
      'It will appear publicly in the Feed and readers can like and comment.',
      'Publish',
    );
    if (!confirmed) return;
    setActing(true);
    try {
      await postsApi.updatePost(post.id, { published: true });
      await load();
      notify('Story published', 'Your story is now live in the Feed.');
    } catch (err) {
      notify('Could not publish story', getErrorMessage(err));
    } finally {
      setActing(false);
    }
  };

  const onDelete = async () => {
    if (!post) return;
    const confirmed = await confirmAction(
      'Delete this post?',
      'The post, comments, likes, and cover image will be removed.',
      'Delete',
    );
    if (!confirmed) return;
    try {
      await postsApi.deletePost(post.id);
      router.replace('/');
    } catch (err) {
      notify('Could not delete post', getErrorMessage(err));
    }
  };

  const onRemoveCover = async () => {
    if (!post) return;
    const confirmed = await confirmAction(
      'Remove cover image?',
      'Readers will see this post without a cover.',
      'Remove',
    );
    if (!confirmed) return;
    try {
      await postsApi.deleteCover(post.id);
      await load();
    } catch (err) {
      notify('Could not remove cover', getErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <Screen>
        <LoadingBlock />
      </Screen>
    );
  }

  if (!post) {
    if (backendUnavailable) {
      return (
        <Screen>
          <ScrollView
            contentContainerStyle={{ flexGrow: 1 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  void load();
                }}
              />
            }>
            <BackendUnavailableView
              technicalDetails={error}
              retrying={refreshing}
              onRetry={() => {
                setRefreshing(true);
                void load();
              }}
            />
          </ScrollView>
        </Screen>
      );
    }

    return (
      <Screen>
        <EmptyState
          title="Post unavailable"
          message={error ?? 'This story could not be loaded.'}
          actionLabel="Back to feed"
          onAction={() => router.replace('/')}
        />
      </Screen>
    );
  }

  const isAuthor = user?.id === post.authorId;
  const displayAuthor = authorEmail ?? (isAuthor ? user?.email : null);
  const authorInitial = displayAuthor ? displayAuthor.charAt(0).toUpperCase() : '?';

  return (
    <Screen>
      <ScrollView
        testID="post-detail"
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
          />
        }>
        {post.coverImageUrl ? (
          <Image source={{ uri: post.coverImageUrl }} style={styles.cover} contentFit="cover" />
        ) : null}
        <View style={styles.header}>
          <View style={styles.row}>
            <Badge label={post.published ? 'Published' : 'Draft'} tone={post.published ? 'success' : 'warning'} />
            <Text style={{ color: theme.textSecondary }}>{formatDate(post.createdAt)}</Text>
          </View>
          <Text style={[styles.title, { color: theme.text, fontFamily: Fonts?.serif }]}>{post.title}</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{post.subtitle}</Text>
          {displayAuthor ? (
            <View style={styles.authorRow} testID="post-author">
              <View style={[styles.avatar, { backgroundColor: theme.accentSoft, borderColor: theme.border }]}>
                <Text style={[styles.avatarText, { color: theme.accent }]}>{authorInitial}</Text>
              </View>
              <View style={styles.authorMeta}>
                <Text style={[styles.authorLabel, { color: theme.textSecondary }]}>Written by</Text>
                <View style={styles.authorNameRow}>
                  <Text style={[styles.authorName, { color: theme.text }]}>{displayAuthor}</Text>
                  {isAuthor ? <Badge label="You" tone="neutral" /> : null}
                </View>
              </View>
            </View>
          ) : null}
          <View style={styles.tags}>
            {post.tags.map((tag) => (
              <Chip
                key={tag.id}
                label={tag.name}
                onPress={() => router.push({ pathname: '/', params: { tag: tag.name } })}
              />
            ))}
          </View>
        </View>

        <View style={styles.actions}>
          <Button
            label={`${post.likedByMe ? 'Liked' : 'Like'} · ${post._count.likes}`}
            variant={post.likedByMe ? 'primary' : 'secondary'}
            onPress={() => void onLike()}
            disabled={acting}
            testID="like-button"
          />
          <Button
            label={post.bookmarkedByMe ? 'Bookmarked' : 'Bookmark'}
            variant={post.bookmarkedByMe ? 'primary' : 'secondary'}
            onPress={() => void onBookmark()}
            disabled={acting}
            testID="bookmark-button"
          />
        </View>
        <Text style={{ color: theme.textSecondary }}>
          {post.published
            ? `${pluralize(post._count.comments, 'comment')} · ${pluralize(post._count.likes, 'like')}`
            : 'Draft — only you can see this story until you publish it.'}
        </Text>

        {isAuthor ? (
          <View style={styles.authorActions}>
            {!post.published ? (
              <Button
                label="Publish story"
                onPress={() => void onPublish()}
                disabled={acting}
                loading={acting}
                testID="publish-post"
              />
            ) : null}
            <Button
              label="Edit"
              variant="secondary"
              onPress={() => router.push(`/editor/${post.id}`)}
              testID="edit-post"
            />
            <Button
              label="Manage cover"
              variant="secondary"
              onPress={() => router.push(`/editor/${post.id}`)}
              testID="manage-cover"
            />
            {post.coverImageUrl ? (
              <Button label="Remove cover" variant="danger" onPress={() => void onRemoveCover()} />
            ) : null}
            <Button label="Delete" variant="danger" onPress={() => void onDelete()} testID="delete-post" />
          </View>
        ) : null}

        <MarkdownBody content={post.content} />
        {post.published ? <CommentsSection postId={post.id} /> : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    paddingBottom: Spacing.six,
  },
  cover: {
    width: '100%',
    height: 220,
    borderRadius: 16,
  },
  header: { gap: Spacing.two },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 32, lineHeight: 38, fontWeight: '700' },
  subtitle: { fontSize: 18, lineHeight: 26 },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.one,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '700',
  },
  authorMeta: {
    flex: 1,
    gap: 1,
  },
  authorLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  authorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  authorName: {
    fontSize: 14,
    fontWeight: '700',
  },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  actions: { flexDirection: 'row', gap: Spacing.two },
  authorActions: { gap: Spacing.two },
});

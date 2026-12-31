import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { getErrorMessage, isBackendUnavailableError } from '@/api/errors';
import * as postsApi from '@/api/posts';
import type { AuthorPost, PostListItem } from '@/api/types';
import * as usersApi from '@/api/users';
import { useAuth } from '@/auth/AuthProvider';
import { AuthGate } from '@/components/AuthGate';
import { BackendUnavailableView } from '@/components/BackendUnavailableView';
import { PostCard } from '@/components/PostCard';
import { EmptyState, PaginationBar, Screen, SegmentedControl, Skeleton } from '@/components/ui';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type LibraryTab = 'drafts' | 'published' | 'bookmarks';

async function loadPublishedForAuthor(authorId: number): Promise<AuthorPost[]> {
  let page = 1;
  let totalPages = 1;
  do {
    const result = await usersApi.listUsers(page, 50);
    const match = result.data.find((author) => author.id === authorId);
    if (match) return match.posts;
    totalPages = Math.max(result.meta.totalPages, 1);
    page += 1;
  } while (page <= totalPages);
  return [];
}

export default function LibraryScreen() {
  return (
    <AuthGate
      title="Your library is private"
      message="Sign in to manage drafts, published stories, and bookmarks.">
      <LibraryContent />
    </AuthGate>
  );
}

function LibraryContent() {
  const theme = useTheme();
  const { user } = useAuth();
  const [tab, setTab] = useState<LibraryTab>('drafts');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [posts, setPosts] = useState<(PostListItem | AuthorPost)[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backendUnavailable, setBackendUnavailable] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      if (tab === 'drafts') {
        const result = await postsApi.listPosts({ page, limit: 10, published: false });
        setPosts(result.data);
        setTotalPages(Math.max(result.meta.totalPages, 1));
      } else if (tab === 'bookmarks') {
        const result = await postsApi.listBookmarks(page, 10);
        setPosts(result.data);
        setTotalPages(Math.max(result.meta.totalPages, 1));
      } else {
        const published = await loadPublishedForAuthor(user.id);
        setPosts(published);
        setTotalPages(1);
      }
      setError(null);
      setBackendUnavailable(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your library'));
      setBackendUnavailable(isBackendUnavailableError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, tab, user]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const request =
      tab === 'drafts'
        ? postsApi.listPosts({ page, limit: 10, published: false }).then((result) => ({
            posts: result.data as (PostListItem | AuthorPost)[],
            totalPages: Math.max(result.meta.totalPages, 1),
          }))
        : tab === 'bookmarks'
          ? postsApi.listBookmarks(page, 10).then((result) => ({
              posts: result.data as (PostListItem | AuthorPost)[],
              totalPages: Math.max(result.meta.totalPages, 1),
            }))
          : loadPublishedForAuthor(user.id).then((published) => ({
              posts: published as (PostListItem | AuthorPost)[],
              totalPages: 1,
            }));

    void request
      .then((result) => {
        if (!cancelled) {
          setPosts(result.posts);
          setTotalPages(result.totalPages);
          setError(null);
          setBackendUnavailable(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Could not load your library'));
          setBackendUnavailable(isBackendUnavailableError(err));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, tab, user]);

  if (!loading && backendUnavailable && posts.length === 0) {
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
      <FlatList
        testID="library-list"
        data={loading ? [] : posts}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text, fontFamily: Fonts?.serif }]}>Library</Text>
            <SegmentedControl
              options={[
                { value: 'drafts', label: 'Drafts' },
                { value: 'published', label: 'Published' },
                { value: 'bookmarks', label: 'Saved' },
              ]}
              value={tab}
              onChange={(value) => {
                setTab(value);
                setPage(1);
              }}
            />
            {error ? <Text style={{ color: theme.danger }}>{error}</Text> : null}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <Skeleton height={160} />
          ) : (
            <EmptyState
              title={
                tab === 'drafts'
                  ? 'No drafts'
                  : tab === 'bookmarks'
                    ? 'No bookmarks yet'
                    : 'No published stories'
              }
              message={
                tab === 'drafts'
                  ? 'Save a story as a draft to keep working on it privately.'
                  : tab === 'bookmarks'
                    ? 'Bookmark a story from its detail page.'
                    : 'Publish a draft to see it here.'
              }
            />
          )
        }
        ListFooterComponent={
          tab === 'published' ? undefined : (
            <PaginationBar
              page={page}
              totalPages={totalPages}
              onPrev={() => setPage((current) => Math.max(1, current - 1))}
              onNext={() => setPage((current) => current + 1)}
            />
          )
        }
        renderItem={({ item }) => (
          <PostCard post={item} />
        )}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.three }} />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.three, paddingBottom: Spacing.six },
  header: { gap: Spacing.three, marginBottom: Spacing.three },
  title: { fontSize: 32, fontWeight: '700' },
});

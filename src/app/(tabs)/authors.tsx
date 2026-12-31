import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { getErrorMessage, isBackendUnavailableError } from '@/api/errors';
import * as usersApi from '@/api/users';
import type { AuthorDirectoryItem, AuthorPost } from '@/api/types';
import { BackendUnavailableView } from '@/components/BackendUnavailableView';
import { EmptyState, PaginationBar, Screen, Skeleton } from '@/components/ui';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDateTime } from '@/utils/format';

type AuthorStoryRow = {
  post: AuthorPost;
  authorEmail: string;
};

export default function AuthorsScreen() {
  const theme = useTheme();
  const [authors, setAuthors] = useState<AuthorDirectoryItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backendUnavailable, setBackendUnavailable] = useState(false);

  const stories = useMemo<AuthorStoryRow[]>(() => {
    const rows: AuthorStoryRow[] = [];
    for (const author of authors) {
      for (const post of author.posts) {
        rows.push({ post, authorEmail: author.email });
      }
    }
    return rows.sort(
      (a, b) => new Date(b.post.createdAt).getTime() - new Date(a.post.createdAt).getTime(),
    );
  }, [authors]);

  const load = useCallback(async () => {
    try {
      const result = await usersApi.listUsers(page, 10);
      setAuthors(result.data);
      setTotalPages(Math.max(result.meta.totalPages, 1));
      setError(null);
      setBackendUnavailable(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load authors'));
      setBackendUnavailable(isBackendUnavailableError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page]);

  useEffect(() => {
    let cancelled = false;
    void usersApi
      .listUsers(page, 10)
      .then((result) => {
        if (!cancelled) {
          setAuthors(result.data);
          setTotalPages(Math.max(result.meta.totalPages, 1));
          setError(null);
          setBackendUnavailable(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Could not load authors'));
          setBackendUnavailable(isBackendUnavailableError(err));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  if (!loading && backendUnavailable && authors.length === 0) {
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
        testID="authors-list"
        data={loading ? [] : stories}
        keyExtractor={(item) => String(item.post.id)}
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
            <Text style={[styles.title, { color: theme.text, fontFamily: Fonts?.serif }]}>Authors</Text>
            <Text style={{ color: theme.textSecondary }}>
              Published stories from all writers.
            </Text>
            {error ? <Text style={{ color: theme.danger }}>{error}</Text> : null}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={{ gap: Spacing.two }}>
              <Skeleton height={110} />
              <Skeleton height={110} />
            </View>
          ) : (
            <EmptyState
              title="No published stories yet"
              message="Published stories from writers will appear here."
            />
          )
        }
        ListFooterComponent={
          <PaginationBar
            page={page}
            totalPages={totalPages}
            onPrev={() => setPage((current) => Math.max(1, current - 1))}
            onNext={() => setPage((current) => current + 1)}
          />
        }
        renderItem={({ item }) => {
          const href = `/post/${item.post.id}` as const;
          return (
            <Link href={href} asChild>
              <Pressable
                testID={`author-story-${item.post.id}`}
                style={StyleSheet.flatten([
                  styles.rowCard,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ])}>
                {item.post.coverImageUrl ? (
                  <Image
                    source={{ uri: item.post.coverImageUrl }}
                    style={styles.thumb}
                    contentFit="cover"
                  />
                ) : (
                  <View
                    style={[
                      styles.thumb,
                      styles.thumbFallback,
                      { backgroundColor: theme.backgroundElement },
                    ]}>
                    <Text
                      style={{
                        color: theme.accent,
                        fontFamily: Fonts?.serif,
                        fontSize: 16,
                        fontWeight: '700',
                      }}>
                      Folio
                    </Text>
                  </View>
                )}

                <View style={styles.rowBody}>
                  <Text
                    style={[styles.storyTitle, { color: theme.text, fontFamily: Fonts?.serif }]}
                    numberOfLines={2}>
                    {item.post.title}
                  </Text>
                  <Text
                    style={[styles.storySubtitle, { color: theme.textSecondary }]}
                    numberOfLines={2}>
                    {item.post.subtitle}
                  </Text>
                  <View style={styles.metaRow}>
                    <Text
                      style={[styles.authorName, { color: theme.text }]}
                      numberOfLines={1}>
                      {item.authorEmail}
                    </Text>
                    <Text style={[styles.timestamp, { color: theme.textSecondary }]}>
                      {formatDateTime(item.post.createdAt)}
                    </Text>
                  </View>
                </View>
              </Pressable>
            </Link>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.two + 2 }} />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.three, paddingBottom: Spacing.six },
  header: { gap: Spacing.one, marginBottom: Spacing.three },
  title: { fontSize: 32, fontWeight: '700' },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.two + 2,
  },
  thumb: {
    width: 92,
    height: 92,
    borderRadius: Radius.md,
    flexShrink: 0,
  },
  thumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    gap: 4,
    justifyContent: 'center',
  },
  storyTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
  },
  storySubtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  metaRow: {
    marginTop: 2,
    flexDirection: 'column',
    gap: 1,
  },
  authorName: {
    fontSize: 12,
    fontWeight: '700',
  },
  timestamp: {
    fontSize: 11,
  },
});

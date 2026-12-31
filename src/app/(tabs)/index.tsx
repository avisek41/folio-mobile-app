import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getErrorMessage, isBackendUnavailableError } from '@/api/errors';
import * as postsApi from '@/api/posts';
import * as tagsApi from '@/api/tags';
import * as usersApi from '@/api/users';
import type { PostListItem, TagDirectoryItem } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { BackendUnavailableView } from '@/components/BackendUnavailableView';
import { HealthBadge } from '@/components/HealthBadge';
import { PostCard } from '@/components/PostCard';
import {
  Button,
  Chip,
  EmptyState,
  Field,
  PaginationBar,
  Screen,
  Skeleton,
} from '@/components/ui';
import { Fonts, Spacing } from '@/constants/theme';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useTheme } from '@/hooks/use-theme';

export default function FeedScreen() {
  const theme = useTheme();
  const { isAuthenticated } = useAuth();
  const params = useLocalSearchParams<{ tag?: string }>();
  const tag = typeof params.tag === 'string' ? params.tag : '';
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 400);
  const [page, setPage] = useState(1);
  const [posts, setPosts] = useState<PostListItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [tags, setTags] = useState<TagDirectoryItem[]>([]);
  const [authorsById, setAuthorsById] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backendUnavailable, setBackendUnavailable] = useState(false);

  const load = useCallback(async () => {
    try {
      const [postResult, tagResult, authorMap] = await Promise.all([
        postsApi.listPosts({
          page,
          limit: 10,
          search: debouncedSearch.trim() || undefined,
          tag: tag || undefined,
          sortBy: 'createdAt',
          order: 'desc',
        }),
        tagsApi.listTags(),
        usersApi.listAllAuthorsMap().catch(() => ({})),
      ]);
      setPosts(postResult.data);
      setTotalPages(Math.max(postResult.meta.totalPages, 1));
      setTags(tagResult);
      setAuthorsById(authorMap);
      setError(null);
      setBackendUnavailable(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load the feed'));
      setBackendUnavailable(isBackendUnavailableError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [debouncedSearch, page, tag]);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      postsApi.listPosts({
        page,
        limit: 10,
        search: debouncedSearch.trim() || undefined,
        tag: tag || undefined,
        sortBy: 'createdAt',
        order: 'desc',
      }),
      tagsApi.listTags(),
      usersApi.listAllAuthorsMap().catch(() => ({})),
    ])
      .then(([postResult, tagResult, authorMap]) => {
        if (!cancelled) {
          setPosts(postResult.data);
          setTotalPages(Math.max(postResult.meta.totalPages, 1));
          setTags(tagResult);
          setAuthorsById(authorMap);
          setError(null);
          setBackendUnavailable(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Could not load the feed'));
          setBackendUnavailable(isBackendUnavailableError(err));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, page, tag]);

  const header = useMemo(
    () => (
      <View style={styles.header}>
        <Text style={[styles.hero, { color: theme.text, fontFamily: Fonts?.serif }]}>Folio</Text>
        <Text style={{ color: theme.textSecondary, lineHeight: 22 }}>
          Published stories, tags, and authors from the NestJS publishing API.
        </Text>
        <HealthBadge />
        <Field
          label="Search"
          value={search}
          onChangeText={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search titles, subtitles, and content"
          testID="feed-search"
        />
        {tags.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            <Chip
              label="All tags"
              selected={!tag}
              onPress={() => {
                router.setParams({ tag: '' });
                setPage(1);
              }}
            />
            {tags.map((item) => (
              <Chip
                key={item.id}
                label={item.name}
                selected={tag === item.name}
                onPress={() => {
                  router.setParams({ tag: item.name });
                  setPage(1);
                }}
              />
            ))}
          </ScrollView>
        ) : null}
        {isAuthenticated ? (
          <Button label="Write a story" onPress={() => router.push('/editor/new')} testID="write-story" />
        ) : (
          <Button
            label="Sign in to write"
            variant="secondary"
            onPress={() => router.push('/login')}
          />
        )}
        {error ? <Text style={{ color: theme.danger }}>{error}</Text> : null}
      </View>
    ),
    [error, isAuthenticated, search, tag, tags, theme],
  );

  if (!loading && backendUnavailable && posts.length === 0) {
    return (
      <Screen>
        <ScrollView
          contentContainerStyle={styles.offlineContainer}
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
        testID="feed-list"
        data={loading ? [] : posts}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <PostCard post={item} authorEmail={authorsById[item.authorId]} />
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={
          loading ? (
            <View style={styles.skeletons}>
              <Skeleton height={168} />
              <Skeleton height={22} width="70%" />
              <Skeleton height={16} />
            </View>
          ) : (
            <EmptyState
              title="No stories found"
              message="Try another search, tag, or sort order."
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
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.three }} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
          />
        }
      />
      {isAuthenticated ? (
        <Pressable
          testID="fab-write"
          onPress={() => router.push('/editor/new')}
          style={[styles.fab, { backgroundColor: theme.accent }]}>
          <Text style={{ color: theme.white, fontWeight: '800', fontSize: 22 }}>+</Text>
        </Pressable>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    padding: Spacing.three,
    paddingBottom: 96,
    gap: Spacing.three,
  },
  header: {
    gap: Spacing.three,
    marginBottom: Spacing.three,
  },
  hero: {
    fontSize: 40,
    fontWeight: '700',
  },
  chips: {
    gap: Spacing.two,
    paddingVertical: Spacing.one,
  },
  skeletons: {
    gap: Spacing.two,
  },
  offlineContainer: {
    flexGrow: 1,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

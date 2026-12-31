import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { AuthorPost, PostListItem, TagSummary } from '@/api/types';
import { Badge, Chip } from '@/components/ui';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDate } from '@/utils/format';

type CardPost = Pick<
  PostListItem,
  'id' | 'title' | 'subtitle' | 'coverImageUrl' | 'createdAt' | 'published'
> & {
  tags?: TagSummary[];
};

export function PostCard({
  post,
  authorEmail,
}: {
  post: CardPost | AuthorPost;
  authorEmail?: string;
}) {
  const theme = useTheme();
  const href = `/post/${post.id}` as const;
  const tags = 'tags' in post ? post.tags : undefined;

  return (
    <Link href={href} asChild>
      <Pressable
        testID={`post-card-${post.id}`}
        style={StyleSheet.flatten([
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ])}>
        {post.coverImageUrl ? (
          <Image source={{ uri: post.coverImageUrl }} style={styles.cover} contentFit="cover" />
        ) : (
          <View style={[styles.cover, styles.coverFallback, { backgroundColor: theme.backgroundElement }]}>
            <Text style={{ color: theme.accent, fontFamily: Fonts?.serif, fontSize: 22 }}>Folio</Text>
          </View>
        )}
        <View style={styles.body}>
          <View style={styles.metaRow}>
            <Text style={{ color: theme.textSecondary, fontSize: 12 }}>{formatDate(post.createdAt)}</Text>
            {!post.published ? <Badge label="Draft" tone="warning" /> : null}
          </View>
          <Text style={[styles.title, { color: theme.text, fontFamily: Fonts?.serif }]}>{post.title}</Text>
          <Text style={{ color: theme.textSecondary, lineHeight: 20 }} numberOfLines={2}>
            {post.subtitle}
          </Text>
          {authorEmail ? (
            <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: '600' }}>
              By {authorEmail}
            </Text>
          ) : null}
          {tags && tags.length > 0 ? (
            <View style={styles.tags}>
              {tags.map((tag) => (
                <Chip key={tag.id} label={tag.name} />
              ))}
            </View>
          ) : null}
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  cover: {
    width: '100%',
    height: 168,
  },
  coverFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: Spacing.three,
    gap: Spacing.two,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
});

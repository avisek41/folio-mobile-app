import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import * as commentsApi from '@/api/comments';
import { getErrorMessage } from '@/api/errors';
import type { Comment } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { Button, EmptyState, Field, LoadingBlock, PaginationBar } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { confirmAction } from '@/utils/confirm';
import { formatDateTime } from '@/utils/format';
import { validateComment } from '@/utils/validation';
import { router } from 'expo-router';

export function CommentsSection({ postId }: { postId: number }) {
  const theme = useTheme();
  const { user, isAuthenticated } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [draftError, setDraftError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const result = await commentsApi.listComments(postId, page, 10);
      setComments(result.data);
      setTotalPages(Math.max(result.meta.totalPages, 1));
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load comments'));
    } finally {
      setLoading(false);
    }
  }, [page, postId]);

  useEffect(() => {
    let cancelled = false;
    void commentsApi
      .listComments(postId, page, 10)
      .then((result) => {
        if (!cancelled) {
          setComments(result.data);
          setTotalPages(Math.max(result.meta.totalPages, 1));
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load comments'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, postId]);

  const submit = async () => {
    const validation = validateComment(draft);
    setDraftError(validation);
    if (validation) return;
    setSaving(true);
    try {
      await commentsApi.createComment(postId, draft.trim());
      setDraft('');
      setPage(1);
      await load();
    } catch (err) {
      setDraftError(getErrorMessage(err, 'Could not add comment'));
    } finally {
      setSaving(false);
    }
  };

  const saveEdit = async (id: number) => {
    const validation = validateComment(editDraft);
    setEditError(validation);
    if (validation) return;
    try {
      const updated = await commentsApi.updateComment(id, editDraft.trim());
      setComments((current) => current.map((comment) => (comment.id === id ? updated : comment)));
      setEditingId(null);
    } catch (err) {
      setEditError(getErrorMessage(err, 'Could not update comment'));
    }
  };

  const remove = async (id: number) => {
    const confirmed = await confirmAction(
      'Delete comment?',
      'This comment will be permanently removed.',
      'Delete',
    );
    if (!confirmed) return;
    try {
      await commentsApi.deleteComment(id);
      await load();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete comment'));
    }
  };

  return (
    <View style={styles.wrap} testID="comments-section">
      <Text style={[styles.heading, { color: theme.text }]}>Comments</Text>
      {isAuthenticated ? (
        <View style={styles.composer}>
          <Field
            label="Add a comment"
            value={draft}
            onChangeText={setDraft}
            placeholder="Share a thought…"
            multiline
            error={draftError}
            testID="comment-input"
          />
          <Button label="Post comment" onPress={() => void submit()} loading={saving} testID="comment-submit" />
        </View>
      ) : (
        <Button
          label="Sign in to comment"
          variant="secondary"
          onPress={() => router.push('/login')}
          testID="comment-signin"
        />
      )}

      {loading ? <LoadingBlock /> : null}
      {error ? <Text style={{ color: theme.danger }}>{error}</Text> : null}
      {!loading && comments.length === 0 ? (
        <EmptyState
          icon="chatbubble-ellipses-outline"
          title="No comments yet"
          message="Be the first to join the conversation."
        />
      ) : null}

      {comments.map((comment) => {
        const mine = user?.id === comment.authorId;
        const editing = editingId === comment.id;
        return (
          <View
            key={comment.id}
            testID={`comment-${comment.id}`}
            style={[styles.comment, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={{ color: theme.text, fontWeight: '700' }}>{comment.author.email}</Text>
            <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
              {formatDateTime(comment.createdAt)}
            </Text>
            {editing ? (
              <>
                <Field
                  label="Edit comment"
                  value={editDraft}
                  onChangeText={setEditDraft}
                  multiline
                  error={editError}
                />
                <View style={styles.row}>
                  <Button label="Save" onPress={() => void saveEdit(comment.id)} />
                  <Button label="Cancel" variant="secondary" onPress={() => setEditingId(null)} />
                </View>
              </>
            ) : (
              <Text style={{ color: theme.text, lineHeight: 22 }}>{comment.content}</Text>
            )}
            {mine && !editing ? (
              <View style={styles.row}>
                <Button
                  label="Edit"
                  variant="secondary"
                  onPress={() => {
                    setEditingId(comment.id);
                    setEditDraft(comment.content);
                    setEditError(null);
                  }}
                />
                <Button label="Delete" variant="danger" onPress={() => void remove(comment.id)} />
              </View>
            ) : null}
          </View>
        );
      })}

      <PaginationBar
        page={page}
        totalPages={totalPages}
        onPrev={() => setPage((current) => Math.max(1, current - 1))}
        onNext={() => setPage((current) => current + 1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.three },
  heading: { fontSize: 22, fontWeight: '700' },
  composer: { gap: Spacing.two },
  comment: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  row: { flexDirection: 'row', gap: Spacing.two },
});

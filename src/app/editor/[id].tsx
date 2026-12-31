import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { getErrorMessage } from '@/api/errors';
import * as postsApi from '@/api/posts';
import type { PostDetail } from '@/api/types';
import { AuthGate } from '@/components/AuthGate';
import { PostEditorForm } from '@/components/PostEditorForm';
import { EmptyState, LoadingBlock, Screen } from '@/components/ui';

export default function EditPostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const postId = Number(id);
  const invalidId = !Number.isInteger(postId);
  const [post, setPost] = useState<PostDetail | null>(null);
  const [loading, setLoading] = useState(!invalidId);
  const [error, setError] = useState<string | null>(invalidId ? 'Invalid post id' : null);

  useEffect(() => {
    if (invalidId) return;
    let cancelled = false;
    void postsApi
      .getPostById(postId)
      .then((detail) => {
        if (!cancelled) setPost(detail);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load post'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [invalidId, postId]);

  return (
    <AuthGate title="Sign in to edit" message="Only the author can update this story.">
      {loading ? (
        <Screen>
          <LoadingBlock />
        </Screen>
      ) : error || !post ? (
        <Screen>
          <EmptyState title="Cannot edit story" message={error ?? 'Post not found'} />
        </Screen>
      ) : (
        <PostEditorForm key={post.id} post={post} />
      )}
    </AuthGate>
  );
}

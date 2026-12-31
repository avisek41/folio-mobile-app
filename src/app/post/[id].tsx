import { useLocalSearchParams } from 'expo-router';

import { PostDetailView } from '@/components/PostDetailView';
import { EmptyState, Screen } from '@/components/ui';

export default function PostByIdScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const postId = Number(id);

  if (!Number.isInteger(postId)) {
    return (
      <Screen>
        <EmptyState title="Invalid post" message="This story id is not valid." />
      </Screen>
    );
  }

  return <PostDetailView postId={postId} />;
}

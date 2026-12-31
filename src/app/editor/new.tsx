import { AuthGate } from '@/components/AuthGate';
import { PostEditorForm } from '@/components/PostEditorForm';

export default function NewPostScreen() {
  return (
    <AuthGate title="Sign in to write" message="Create an account to draft and publish stories.">
      <PostEditorForm />
    </AuthGate>
  );
}

import { router } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { getErrorMessage } from '@/api/errors';
import * as postsApi from '@/api/posts';
import type { CoverAsset, PostDetail } from '@/api/types';
import { CoverPicker } from '@/components/CoverPicker';
import { MarkdownBody } from '@/components/MarkdownBody';
import {
  applyMarkdownAction,
  MarkdownToolbar,
  type MarkdownAction,
  type TextSelection,
} from '@/components/MarkdownToolbar';
import { TagInput } from '@/components/TagInput';
import { Button, Field, Screen, SegmentedControl } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { notify } from '@/utils/confirm';
import { validatePost } from '@/utils/validation';

export function PostEditorForm({ post }: { post?: PostDetail | null }) {
  const theme = useTheme();
  const [title, setTitle] = useState(post?.title ?? '');
  const [subtitle, setSubtitle] = useState(post?.subtitle ?? '');
  const [content, setContent] = useState(post?.content ?? '');
  const [tags, setTags] = useState<string[]>(post?.tags.map((tag) => tag.name) ?? []);
  const [published, setPublished] = useState(post?.published ?? false);
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [pendingCover, setPendingCover] = useState<CoverAsset | null>(null);
  const [coverUrl, setCoverUrl] = useState(post?.coverImageUrl ?? null);
  const [removeExistingCover, setRemoveExistingCover] = useState(false);
  const editorRef = useRef<ComponentRef<typeof TextInput>>(null);
  const selectionRef = useRef<TextSelection>({
    start: (post?.content ?? '').length,
    end: (post?.content ?? '').length,
  });
  const [forcedSelection, setForcedSelection] = useState<TextSelection | undefined>(undefined);

  const handleFormat = (action: MarkdownAction) => {
    const result = applyMarkdownAction(action, content, selectionRef.current);
    setContent(result.text);
    selectionRef.current = result.selection;
    setForcedSelection(result.selection);
    editorRef.current?.focus();
    requestAnimationFrame(() => {
      setForcedSelection(undefined);
    });
  };

  const save = async () => {
    const nextErrors = validatePost({ title, subtitle, content, tags });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        subtitle: subtitle.trim(),
        content: content.trim(),
        published,
        tags,
      };

      const saved = post
        ? await postsApi.updatePost(post.id, payload)
        : await postsApi.createPost(payload);

      if (removeExistingCover && saved.id) {
        await postsApi.deleteCover(saved.id);
      }
      if (pendingCover) {
        await postsApi.uploadCover(saved.id, pendingCover);
      }

      router.replace(`/post/${saved.id}`);
    } catch (err) {
      notify('Could not save post', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        testID="post-editor">
        <Field label="Title" value={title} onChangeText={setTitle} error={errors.title} testID="post-title" />
        <Field
          label="Subtitle"
          value={subtitle}
          onChangeText={setSubtitle}
          error={errors.subtitle}
          testID="post-subtitle"
        />
        <TagInput tags={tags} onChange={setTags} error={errors.tags} />

        <SegmentedControl
          options={[
            { value: 'write', label: 'Write' },
            { value: 'preview', label: 'Preview' },
          ]}
          value={mode}
          onChange={setMode}
        />
        {mode === 'write' ? (
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Story</Text>
            <View
              style={[
                styles.editorCard,
                {
                  backgroundColor: theme.card,
                  borderColor: errors.content ? theme.danger : theme.border,
                },
              ]}>
              <MarkdownToolbar onAction={handleFormat} />
              <TextInput
                ref={editorRef}
                testID="post-content"
                value={content}
                onChangeText={setContent}
                selection={forcedSelection}
                onSelectionChange={(event) => {
                  selectionRef.current = event.nativeEvent.selection;
                }}
                placeholder="Write your story, or tap the toolbar above to format…"
                placeholderTextColor={theme.textSecondary}
                multiline
                textAlignVertical="top"
                style={[styles.editor, { color: theme.text }]}
              />
            </View>
            {errors.content ? (
              <Text style={[styles.error, { color: theme.danger }]}>{errors.content}</Text>
            ) : (
              <Text style={[styles.hint, { color: theme.textSecondary }]}>
                Tap Preview above to see how your formatted story looks.
              </Text>
            )}
          </View>
        ) : (
          <View style={[styles.preview, { borderColor: theme.border, backgroundColor: theme.card }]}>
            {content.trim() ? (
              <MarkdownBody content={content} />
            ) : (
              <Text style={{ color: theme.textSecondary }}>Nothing to preview yet.</Text>
            )}
          </View>
        )}
        {mode === 'preview' && errors.content ? (
          <Text style={{ color: theme.danger }}>{errors.content}</Text>
        ) : null}

        <View style={styles.switchRow}>
          <Text style={{ color: theme.text, fontWeight: '600' }}>
            {published ? 'Published' : 'Draft'}
          </Text>
          <Switch
            testID="published-switch"
            value={published}
            onValueChange={setPublished}
            trackColor={{ true: theme.accent }}
          />
        </View>

        <CoverPicker
          previewUrl={removeExistingCover ? null : coverUrl}
          pendingAsset={pendingCover}
          disabled={saving}
          onPick={(asset) => {
            setPendingCover(asset);
            setRemoveExistingCover(false);
          }}
          onRemove={() => {
            setPendingCover(null);
            setCoverUrl(null);
            setRemoveExistingCover(Boolean(post?.coverImageUrl));
          }}
        />

        <Button
          label={post ? 'Save changes' : 'Create post'}
          onPress={() => void save()}
          loading={saving}
          testID="save-post"
        />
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
  fieldGroup: {
    gap: Spacing.one,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  editorCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  editor: {
    minHeight: 220,
    paddingHorizontal: Spacing.three,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: 16,
    lineHeight: 24,
  },
  error: {
    fontSize: 13,
  },
  hint: {
    fontSize: 12,
  },
  preview: {
    minHeight: 180,
    borderWidth: 1,
    borderRadius: 14,
    padding: Spacing.three,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});

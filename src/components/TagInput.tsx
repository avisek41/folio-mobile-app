import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Chip, Field } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function TagInput({
  tags,
  onChange,
  error,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  error?: string | null;
}) {
  const theme = useTheme();
  const [draft, setDraft] = useState('');

  const addTag = () => {
    const next = draft.trim();
    if (!next) return;
    if (tags.length >= 10) return;
    if (tags.some((tag) => tag.toLowerCase() === next.toLowerCase())) {
      setDraft('');
      return;
    }
    onChange([...tags, next]);
    setDraft('');
  };

  return (
    <View style={styles.wrap}>
      <Field
        label="Tags"
        value={draft}
        onChangeText={setDraft}
        placeholder="Add a tag and press Add"
        onSubmitEditing={addTag}
        error={error}
        testID="tag-input"
      />
      <Button
        label={tags.length >= 10 ? 'Tag limit reached' : 'Add tag'}
        variant="secondary"
        onPress={addTag}
        disabled={tags.length >= 10}
        testID="add-tag"
      />
      <View style={styles.chips}>
        {tags.map((tag) => (
          <Chip
            key={tag}
            label={`${tag}  ×`}
            onPress={() => onChange(tags.filter((item) => item !== tag))}
          />
        ))}
      </View>
      <Text style={{ color: theme.textSecondary, fontSize: 12 }}>{tags.length}/10 tags</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});

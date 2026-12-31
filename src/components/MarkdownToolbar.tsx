import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TextSelection = {
  start: number;
  end: number;
};

export type FormatResult = {
  text: string;
  selection: TextSelection;
};

export type MarkdownAction =
  | 'h2'
  | 'h3'
  | 'bold'
  | 'italic'
  | 'bullet'
  | 'number'
  | 'quote'
  | 'code'
  | 'codeblock'
  | 'link';

function applyWrap(
  text: string,
  selection: TextSelection,
  prefix: string,
  suffix: string,
  placeholder: string,
): FormatResult {
  const start = Math.min(selection.start, selection.end);
  const end = Math.max(selection.start, selection.end);
  const selected = text.slice(start, end);

  if (selected.length > 0) {
    const before = text.slice(0, start);
    const after = text.slice(end);
    // Toggle off if already wrapped
    if (before.endsWith(prefix) && after.startsWith(suffix)) {
      const nextText = before.slice(0, -prefix.length) + selected + after.slice(suffix.length);
      const nextStart = start - prefix.length;
      return {
        text: nextText,
        selection: { start: nextStart, end: nextStart + selected.length },
      };
    }
    const nextText = `${before}${prefix}${selected}${suffix}${after}`;
    return {
      text: nextText,
      selection: { start: start + prefix.length, end: end + prefix.length },
    };
  }

  const before = text.slice(0, start);
  const after = text.slice(start);
  const nextText = `${before}${prefix}${placeholder}${suffix}${after}`;
  const cursorStart = start + prefix.length;
  return {
    text: nextText,
    selection: { start: cursorStart, end: cursorStart + placeholder.length },
  };
}

function applyLinePrefix(
  text: string,
  selection: TextSelection,
  prefix: string,
  replacePattern?: RegExp,
): FormatResult {
  const start = Math.min(selection.start, selection.end);
  const end = Math.max(selection.start, selection.end);

  const lineStart = text.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const lineEndIndex = text.indexOf('\n', end);
  const lineEnd = lineEndIndex === -1 ? text.length : lineEndIndex;

  const block = text.slice(lineStart, lineEnd);
  const lines = block.split('\n');

  const allHavePrefix = lines.every((line) => line.startsWith(prefix));
  const transformed = lines.map((line) => {
    if (allHavePrefix) {
      return line.slice(prefix.length);
    }
    if (replacePattern && replacePattern.test(line)) {
      return line.replace(replacePattern, prefix);
    }
    return `${prefix}${line}`;
  });

  const nextBlock = transformed.join('\n');
  const nextText = `${text.slice(0, lineStart)}${nextBlock}${text.slice(lineEnd)}`;

  if (start === end) {
    const delta = nextBlock.length - block.length;
    const nextPos = Math.max(lineStart, start + delta);
    return { text: nextText, selection: { start: nextPos, end: nextPos } };
  }

  return {
    text: nextText,
    selection: { start: lineStart, end: lineStart + nextBlock.length },
  };
}

function applyNumberedList(text: string, selection: TextSelection): FormatResult {
  const start = Math.min(selection.start, selection.end);
  const end = Math.max(selection.start, selection.end);

  const lineStart = text.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const lineEndIndex = text.indexOf('\n', end);
  const lineEnd = lineEndIndex === -1 ? text.length : lineEndIndex;

  const block = text.slice(lineStart, lineEnd);
  const lines = block.split('\n');
  const numberPattern = /^\d+\.\s/;
  const allNumbered = lines.every((line) => numberPattern.test(line));

  const transformed = lines.map((line, index) => {
    if (allNumbered) {
      return line.replace(numberPattern, '');
    }
    return `${index + 1}. ${line.replace(/^([-*]\s|\d+\.\s)/, '')}`;
  });

  const nextBlock = transformed.join('\n');
  const nextText = `${text.slice(0, lineStart)}${nextBlock}${text.slice(lineEnd)}`;

  if (start === end) {
    const delta = nextBlock.length - block.length;
    const nextPos = Math.max(lineStart, start + delta);
    return { text: nextText, selection: { start: nextPos, end: nextPos } };
  }

  return {
    text: nextText,
    selection: { start: lineStart, end: lineStart + nextBlock.length },
  };
}

function applyCodeBlock(text: string, selection: TextSelection): FormatResult {
  const start = Math.min(selection.start, selection.end);
  const end = Math.max(selection.start, selection.end);
  const selected = text.slice(start, end) || 'code here';
  const before = text.slice(0, start);
  const after = text.slice(end);
  const needsLeadingNewline = before.length > 0 && !before.endsWith('\n');
  const needsTrailingNewline = after.length > 0 && !after.startsWith('\n');
  const lead = needsLeadingNewline ? '\n' : '';
  const trail = needsTrailingNewline ? '\n' : '';
  const snippet = `${lead}\`\`\`\n${selected}\n\`\`\`${trail}`;
  const contentStart = start + lead.length + 4;
  return {
    text: `${before}${snippet}${after}`,
    selection: { start: contentStart, end: contentStart + selected.length },
  };
}

function applyLink(text: string, selection: TextSelection): FormatResult {
  const start = Math.min(selection.start, selection.end);
  const end = Math.max(selection.start, selection.end);
  const selected = text.slice(start, end);
  const label = selected || 'link text';
  const url = 'https://';
  const inserted = `[${label}](${url})`;
  const before = text.slice(0, start);
  const after = text.slice(end);
  const urlStart = start + label.length + 3;
  return {
    text: `${before}${inserted}${after}`,
    selection: { start: urlStart, end: urlStart + url.length },
  };
}

export function applyMarkdownAction(
  action: MarkdownAction,
  text: string,
  selection: TextSelection,
): FormatResult {
  switch (action) {
    case 'h2':
      return applyLinePrefix(text, selection, '## ', /^#{1,6}\s/);
    case 'h3':
      return applyLinePrefix(text, selection, '### ', /^#{1,6}\s/);
    case 'bold':
      return applyWrap(text, selection, '**', '**', 'bold text');
    case 'italic':
      return applyWrap(text, selection, '*', '*', 'italic text');
    case 'bullet':
      return applyLinePrefix(text, selection, '- ', /^(\d+\.\s|[-*]\s)/);
    case 'number':
      return applyNumberedList(text, selection);
    case 'quote':
      return applyLinePrefix(text, selection, '> ', /^>\s/);
    case 'code':
      return applyWrap(text, selection, '`', '`', 'code');
    case 'codeblock':
      return applyCodeBlock(text, selection);
    case 'link':
      return applyLink(text, selection);
  }
}

type ToolbarItem = {
  action: MarkdownAction;
  label?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  accessibilityLabel: string;
  bold?: boolean;
  italic?: boolean;
  mono?: boolean;
};

const TOOLBAR_ITEMS: ToolbarItem[] = [
  { action: 'h2', label: 'H2', accessibilityLabel: 'Heading 2', bold: true },
  { action: 'h3', label: 'H3', accessibilityLabel: 'Heading 3', bold: true },
  { action: 'bold', label: 'B', accessibilityLabel: 'Bold', bold: true },
  { action: 'italic', label: 'I', accessibilityLabel: 'Italic', italic: true },
  { action: 'bullet', icon: 'list-outline', accessibilityLabel: 'Bullet list' },
  { action: 'number', label: '1.', accessibilityLabel: 'Numbered list', bold: true },
  { action: 'quote', icon: 'chatbox-ellipses-outline', accessibilityLabel: 'Block quote' },
  { action: 'code', icon: 'code-outline', accessibilityLabel: 'Inline code' },
  { action: 'codeblock', label: '{ }', accessibilityLabel: 'Code block', mono: true },
  { action: 'link', icon: 'link-outline', accessibilityLabel: 'Insert link' },
];

export function MarkdownToolbar({
  onAction,
}: {
  onAction: (action: MarkdownAction) => void;
}) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: theme.backgroundElement, borderBottomColor: theme.border },
      ]}>
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="always"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}>
        {TOOLBAR_ITEMS.map((item) => (
          <Pressable
            key={item.action}
            testID={`format-${item.action}`}
            accessibilityRole="button"
            accessibilityLabel={item.accessibilityLabel}
            onPress={() => onAction(item.action)}
            style={({ pressed }) => [
              styles.button,
              {
                backgroundColor: pressed ? theme.backgroundSelected : theme.card,
                borderColor: theme.border,
              },
            ]}>
            {item.icon ? (
              <Ionicons name={item.icon} size={17} color={theme.text} />
            ) : (
              <Text
                style={[
                  styles.label,
                  { color: theme.text },
                  item.bold && { fontWeight: '800' },
                  item.italic && { fontStyle: 'italic', fontFamily: Fonts?.serif, fontWeight: '700' },
                  item.mono && { fontFamily: Fonts?.mono, fontWeight: '700' },
                ]}>
                {item.label}
              </Text>
            )}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderBottomWidth: 1,
    paddingVertical: Spacing.two,
  },
  row: {
    paddingHorizontal: Spacing.two,
    gap: 6,
    alignItems: 'center',
  },
  button: {
    minWidth: 38,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 14,
  },
});

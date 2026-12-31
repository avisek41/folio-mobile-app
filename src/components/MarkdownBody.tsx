import Markdown from 'react-native-markdown-display';

import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function MarkdownBody({ content }: { content: string }) {
  const theme = useTheme();

  return (
    <Markdown
      style={{
        body: { color: theme.text, fontSize: 16, lineHeight: 26 },
        heading1: {
          color: theme.text,
          fontFamily: Fonts?.serif,
          fontSize: 28,
          marginTop: 12,
        },
        heading2: {
          color: theme.text,
          fontFamily: Fonts?.serif,
          fontSize: 22,
          marginTop: 10,
        },
        heading3: { color: theme.text, fontSize: 18, marginTop: 8 },
        paragraph: { color: theme.text, marginTop: 0, marginBottom: 12 },
        link: { color: theme.accent },
        blockquote: {
          backgroundColor: theme.backgroundElement,
          borderLeftColor: theme.accent,
          borderLeftWidth: 3,
          paddingHorizontal: 12,
        },
        code_inline: {
          backgroundColor: theme.backgroundElement,
          color: theme.text,
          fontFamily: Fonts?.mono,
        },
        fence: {
          backgroundColor: theme.backgroundElement,
          color: theme.text,
          fontFamily: Fonts?.mono,
        },
        bullet_list: { color: theme.text },
        ordered_list: { color: theme.text },
      }}>
      {content}
    </Markdown>
  );
}

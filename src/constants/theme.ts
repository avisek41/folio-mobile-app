import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1F1A17',
    textSecondary: '#6B625B',
    background: '#F6F1E8',
    backgroundElement: '#EFE7DA',
    backgroundSelected: '#E4D8C6',
    card: '#FFFCF7',
    border: '#E0D5C6',
    accent: '#9C3B2E',
    accentSoft: '#F3DDD6',
    success: '#2F6B4F',
    successSoft: '#DCEBDD',
    warning: '#9A6B12',
    warningSoft: '#F6E8C8',
    danger: '#DC2626',
    dangerSoft: '#FEE2E2',
    overlay: 'rgba(31, 26, 23, 0.45)',
    skeleton: '#E6DCCE',
    white: '#FFFFFF',
  },
  dark: {
    text: '#F6F1E8',
    textSecondary: '#C2B6A8',
    background: '#161311',
    backgroundElement: '#221E1B',
    backgroundSelected: '#2E2824',
    card: '#1C1916',
    border: '#3A332E',
    accent: '#E08A78',
    accentSoft: '#3A2420',
    success: '#8FCBAA',
    successSoft: '#1E3328',
    warning: '#E2C27A',
    warningSoft: '#3A3018',
    danger: '#EF4444',
    dangerSoft: '#3B1818',
    overlay: 'rgba(0, 0, 0, 0.55)',
    skeleton: '#2A2521',
    white: '#FFFFFF',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 8,
  md: 14,
  lg: 20,
  pill: 999,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

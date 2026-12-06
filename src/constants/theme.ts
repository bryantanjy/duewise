/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

/** Neutral grouped surfaces with violet actions and semantic accents. */
export const Colors = {
  light: {
    background: '#F2F2F7',
    homeBackground: '#F2F2F7',
    navigationSurface: '#F9F9FB',
    cardBorder: 'transparent',
    divider: 'rgba(60,60,67,0.12)',
    today: '#9C5A00',
    navigationBorder: '#DDD3EA',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#EEEAFB',
    border: '#DDD3EA',
    borderHighlight: 'rgba(68, 69, 187, 0.45)',
    danger: '#BD261B',
    dangerSoft: '#FDECEC',
    shadow: '#000000',
    onPrimary: '#FFFFFF',
    onDanger: '#FFFFFF',
    primary: '#4A2FC2',
    primaryFill: '#5B3FD9',
    primarySoft: '#EEEAFB',
    success: '#187333',
    successSoft: '#E6F4EA',
    surface: '#FFFFFF',
    surfaceRaised: '#F9F9FB',
    surfaceInset: '#ECECF2',
    text: '#111116',
    textSecondary: '#63636B',
    warning: '#855717',
    warningSoft: '#F6EAD2',
    hero: '#59429A',
    heroText: '#FFFFFF',
    heroMuted: '#DFE3FF',
    heroAccent: '#D0CFFF',
    heroBorder: '#5F65B5',
    summarySurface: '#EDE3F8',
    summaryBorder: '#DDD3EA',
    dateTile: '#EEEAFB',
  },
  dark: {
    background: '#0F0F12',
    homeBackground: '#0F0F12',
    navigationSurface: '#18181D',
    cardBorder: 'rgba(255,255,255,0.06)',
    divider: 'rgba(255,255,255,0.09)',
    today: '#FFB340',
    navigationBorder: '#39393D',
    backgroundElement: '#1C1C21',
    backgroundSelected: 'rgba(124,99,255,0.18)',
    border: '#3A3A42',
    borderHighlight: 'rgba(172, 166, 255, 0.65)',
    danger: '#FF6961',
    dangerSoft: 'rgba(255,69,58,0.18)',
    shadow: '#0B1018',
    onPrimary: '#FFFFFF',
    onDanger: '#171322',
    primary: '#A794FF',
    primaryFill: '#7357EA',
    primarySoft: 'rgba(124,99,255,0.18)',
    success: '#32D74B',
    successSoft: 'rgba(50,215,75,0.16)',
    surface: '#1C1C21',
    surfaceRaised: '#26262D',
    surfaceInset: '#24242B',
    text: '#F5F5F7',
    textSecondary: '#9898A3',
    warning: '#F0C78C',
    warningSoft: '#574637',
    hero: '#3B2D55',
    heroText: '#FFFFFF',
    heroMuted: '#CFD6F4',
    heroAccent: '#C4BDFF',
    heroBorder: '#525C96',
    summarySurface: '#242429',
    summaryBorder: '#3A3A42',
    dateTile: '#352C59',
  },
} as const;


export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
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

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

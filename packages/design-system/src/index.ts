export type ThemePreference = 'dark' | 'light' | 'system';

export const FITVERSE_COLORS = {
  obsidian: '#090B0F',
  obsidianSurface: '#11151D',
  obsidianElevated: '#171C26',
  warmLightCanvas: '#F7F6F2',
  warmLightSurface: '#FFFFFF',
  warmLightElevated: '#EFECE6',
  electricLime: '#B8FF3C',
  electricLimeDark: '#65A30D',
  aiViolet: '#8B5CF6',
  hydrationAqua: '#22D3EE',
  nutritionCoral: '#FB923C',
  successGreen: '#22C55E',
  warningAmber: '#F59E0B',
  dangerRed: '#EF4444',
} as const;

export const GLASS_TOKENS = {
  dark: {
    background: 'rgba(17, 21, 29, 0.72)',
    fallbackBackground: '#11151D',
    border: 'rgba(255, 255, 255, 0.10)',
    highlight: 'rgba(255, 255, 255, 0.06)',
    blurRadius: 18,
  },
  light: {
    background: 'rgba(255, 255, 255, 0.78)',
    fallbackBackground: '#FFFFFF',
    border: 'rgba(15, 23, 42, 0.09)',
    highlight: 'rgba(255, 255, 255, 0.60)',
    blurRadius: 18,
  },
} as const;

export const TYPOGRAPHY_SCALE = {
  fontFamilyWeb: 'var(--font-geist-sans), Inter, -apple-system, BlinkMacSystemFont, sans-serif',
  fontFamilyIOS: 'System',
  fontFamilyAndroid: 'sans-serif',
  radii: {
    card: 20,
    pill: 9999,
    input: 14,
  },
} as const;

import React from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { GLASS_TOKENS } from '@fitverse/design-system';

export function GlassCard({
  children,
  style,
  intensity = 28,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  intensity?: number;
}) {
  if (Platform.OS === 'ios') {
    return (
      <BlurView
        intensity={intensity}
        tint="dark"
        style={[styles.card, styles.iosGlass, style]}
      >
        {children}
      </BlurView>
    );
  }

  return <View style={[styles.card, styles.fallbackGlass, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: GLASS_TOKENS.dark.border,
    padding: 16,
    overflow: 'hidden',
  },
  iosGlass: {
    backgroundColor: GLASS_TOKENS.dark.background,
  },
  fallbackGlass: {
    backgroundColor: GLASS_TOKENS.dark.fallbackBackground,
  },
});

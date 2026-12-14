import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';

import { AppTheme } from '@/constants/Theme';

interface FloralBlossomProps {
  size?: number;
  petalColor?: string;
  centerColor?: string;
  style?: ViewStyle;
}

/**
 * Renders a soft 5-petal blossom using pure rotated View shapes so it stays crisp on web and native.
 */
export function FloralBlossom({
  size = 38,
  petalColor = AppTheme.pinkBorder,
  centerColor = AppTheme.pink,
  style,
}: FloralBlossomProps) {
  const petalW = size * 0.42;
  const petalH = size * 0.54;
  const centerSize = size * 0.24;
  const radius = size * 0.24;

  const angles = [0, 72, 144, 216, 288];

  return (
    <View
      pointerEvents="none"
      style={[
        {
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}>
      {angles.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const dx = Math.sin(rad) * radius;
        const dy = -Math.cos(rad) * radius;
        return (
          <View
            key={deg}
            style={{
              position: 'absolute',
              width: petalW,
              height: petalH,
              borderRadius: petalW,
              backgroundColor: petalColor,
              transform: [{ translateX: dx }, { translateY: dy }, { rotate: `${deg}deg` }],
            }}
          />
        );
      })}
      <View
        style={{
          width: centerSize,
          height: centerSize,
          borderRadius: centerSize / 2,
          backgroundColor: centerColor,
        }}
      />
    </View>
  );
}

interface FloralCornerPatternProps {
  variant?: 'light' | 'dark';
  style?: ViewStyle;
}

/**
 * Decorative botanical cluster (two soft blossoms + avocado leaves) for card and header corners.
 */
export function FloralCornerPattern({ variant = 'light', style }: FloralCornerPatternProps) {
  const mainPetal = variant === 'dark' ? 'rgba(240, 122, 167, 0.42)' : 'rgba(219, 78, 130, 0.34)';
  const mainCenter = variant === 'dark' ? 'rgba(240, 122, 167, 0.72)' : 'rgba(219, 78, 130, 0.65)';
  const subPetal = variant === 'dark' ? 'rgba(155, 204, 118, 0.34)' : 'rgba(77, 126, 48, 0.28)';
  const subCenter = variant === 'dark' ? 'rgba(155, 204, 118, 0.65)' : 'rgba(77, 126, 48, 0.55)';
  const leafColor = variant === 'dark' ? 'rgba(155, 204, 118, 0.3)' : 'rgba(77, 126, 48, 0.24)';

  return (
    <View pointerEvents="none" style={[styles.cornerWrap, style]}>
      <View style={[styles.leaf, styles.leafTop, { backgroundColor: leafColor }]} />
      <View style={[styles.leaf, styles.leafSide, { backgroundColor: leafColor }]} />
      <FloralBlossom
        size={48}
        petalColor={mainPetal}
        centerColor={mainCenter}
        style={styles.mainFlower}
      />
      <FloralBlossom
        size={28}
        petalColor={subPetal}
        centerColor={subCenter}
        style={styles.subFlower}
      />
    </View>
  );
}

/**
 * Delicate horizontal divider with pink & avocado floral accent.
 */
export function FloralDivider({ label }: { label?: string }) {
  return (
    <View style={styles.dividerRow}>
      <View style={styles.dividerLine} />
      <Text style={styles.dividerMotif}>✿ 🌸 ✿</Text>
      {label ? <Text style={styles.dividerLabel}>{label}</Text> : null}
      {label ? <Text style={styles.dividerMotif}>✿</Text> : null}
      <View style={styles.dividerLine} />
    </View>
  );
}

const styles = StyleSheet.create({
  cornerWrap: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 96,
    height: 82,
    overflow: 'hidden',
  },
  mainFlower: {
    position: 'absolute',
    top: 6,
    right: 8,
  },
  subFlower: {
    position: 'absolute',
    top: 38,
    right: 44,
  },
  leaf: {
    position: 'absolute',
    width: 28,
    height: 14,
    borderTopLeftRadius: 14,
    borderBottomRightRadius: 14,
    borderTopRightRadius: 3,
    borderBottomLeftRadius: 3,
  },
  leafTop: {
    top: 12,
    right: 50,
    transform: [{ rotate: '-28deg' }],
  },
  leafSide: {
    top: 48,
    right: 12,
    transform: [{ rotate: '35deg' }],
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: AppTheme.pinkBorder,
  },
  dividerMotif: {
    fontSize: 11,
    color: AppTheme.pink,
    letterSpacing: 2,
  },
  dividerLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: AppTheme.primaryDark,
  },
});

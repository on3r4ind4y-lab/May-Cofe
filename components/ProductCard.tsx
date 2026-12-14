import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppTheme } from '@/constants/Theme';
import { formatVND } from '@/data/mockMenu';
import { Product } from '@/types/order';

interface ProductCardProps {
  product: Product;
  onPress: () => void;
  onQuickAdd: () => void;
}

export function ProductCard({ product, onPress, onQuickAdd }: ProductCardProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!product.is_available}
      style={({ pressed }) => [
        styles.card,
        !product.is_available && styles.cardDisabled,
        pressed && product.is_available && styles.cardPressed,
      ]}>
      <View style={styles.imageWrap}>
        <Image source={{ uri: product.image_url }} style={styles.image} resizeMode="cover" />
        {product.badge && product.is_available && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{product.badge}</Text>
          </View>
        )}
        {!product.is_available && (
          <View style={styles.soldOutOverlay}>
            <Text style={styles.soldOutText}>Hết hàng</Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={styles.desc} numberOfLines={2}>
          {product.description}
        </Text>

        <View style={styles.footer}>
          <Text style={styles.price}>{formatVND(product.base_price)}</Text>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onQuickAdd();
            }}
            disabled={!product.is_available}
            style={({ pressed }) => [
              styles.addBtn,
              !product.is_available && styles.addBtnDisabled,
              pressed && styles.addBtnPressed,
            ]}>
            <Text style={styles.addBtnText}>{product.is_available ? '+' : '—'}</Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: AppTheme.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: AppTheme.border,
    overflow: 'hidden',
  },
  cardDisabled: {
    opacity: 0.65,
  },
  cardPressed: {
    transform: [{ scale: 0.985 }],
  },
  imageWrap: {
    width: '100%',
    aspectRatio: 1.25,
    backgroundColor: AppTheme.surfaceMuted,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  badge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(158, 37, 83, 0.94)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  soldOutOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(30, 27, 24, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  soldOutText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    backgroundColor: AppTheme.danger,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: 'hidden',
  },
  body: {
    padding: 12,
    flex: 1,
    justifyContent: 'space-between',
    gap: 6,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: AppTheme.text,
  },
  desc: {
    fontSize: 12,
    color: AppTheme.textSecondary,
    lineHeight: 17,
  },
  footer: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  price: {
    fontSize: 15,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: AppTheme.primary,
    borderWidth: 1.5,
    borderColor: AppTheme.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1E3A14',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 3,
  },
  addBtnDisabled: {
    backgroundColor: AppTheme.textMuted,
    borderColor: AppTheme.textMuted,
    shadowOpacity: 0,
    elevation: 0,
  },
  addBtnPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.94 }],
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '600',
    lineHeight: 22,
  },
});

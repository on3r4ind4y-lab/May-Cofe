import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FloralCornerPattern, FloralDivider } from '@/components/FloralDecoration';
import { ProductCard } from '@/components/ProductCard';
import { PwaInstallBanner } from '@/components/PwaInstallBanner';
import { AppTheme } from '@/constants/Theme';
import { useOrder } from '@/context/OrderContext';
import { CATEGORIES, formatVND } from '@/data/mockMenu';
import { getSeatItemCount, getSeatTotal } from '@/data/mockSeats';
import { Product, SelectedOptions } from '@/types/order';

function getDefaultOptions(product: Product): SelectedOptions {
  return {
    size: product.options.find((o) => o.option_type === 'size'),
    toppings: [],
    sugar: product.options.find((o) => o.option_type === 'sugar'),
    ice: product.options.find((o) => o.option_type === 'ice'),
  };
}

export default function MenuScreen() {
  const { width } = useWindowDimensions();
  const {
    products,
    cartCount,
    totalAmount,
    addToCart,
    activeOrder,
    activeSeat,
    setActiveSeatId,
    addItemToSeat,
  } = useOrder();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const numColumns = width >= 900 ? 4 : width >= 600 ? 3 : 2;

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const matchCategory = selectedCategory === 'all' || product.category_id === selectedCategory;
      const matchQuery =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query);
      return matchCategory && matchQuery;
    });
  }, [products, searchQuery, selectedCategory]);

  const handleQuickAdd = (product: Product) => {
    if (!product.is_available) return;
    if (activeSeat) {
      addItemToSeat(activeSeat.id, product, 1, getDefaultOptions(product), '');
    } else {
      addToCart(product, 1, getDefaultOptions(product), '');
    }
  };

  const activeSeatCount = activeSeat ? getSeatItemCount(activeSeat) : 0;
  const activeSeatTotal = activeSeat ? getSeatTotal(activeSeat) : 0;
  const showBottomBar = Boolean(activeSeat) || cartCount > 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <FloralCornerPattern style={styles.headerFloralLeft} />
          <FloralCornerPattern />
          <View style={styles.brandBlock}>
            <Text style={styles.brandSub}>Xin chào! Hôm nay bạn uống gì? 🌿</Text>
            <View style={styles.brandRow}>
              <Text style={styles.brandCloud}>🌸</Text>
              <Text
                style={[
                  styles.brandTitle,
                  width >= 600 && styles.brandTitleLarge,
                ]}>
                Mây{' '}
                <Text style={styles.brandTitleAccent}>Cafe and tea</Text>
              </Text>
              <Text style={styles.brandCloud}>🌸</Text>
            </View>
          </View>
          {activeOrder && (
            <View style={styles.headerRight}>
              <Pressable style={styles.liveOrderChip} onPress={() => router.push('/(tabs)/orders')}>
                <View style={styles.liveDot} />
                <Text style={styles.liveChipText}>Đơn {activeOrder.order_code}</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Active Seat Order Banner */}
        {activeSeat && (
          <View style={styles.seatBanner}>
            <View style={styles.seatBannerLeft}>
              <Text style={styles.seatBannerTitle} numberOfLines={1}>
                🪑 Đang order cho: {activeSeat.name}
              </Text>
              <Text style={styles.seatBannerSub}>
                {activeSeatCount} món • {formatVND(activeSeatTotal)} (chạm món để thêm trực tiếp)
              </Text>
            </View>
            <View style={styles.seatBannerActions}>
              <Pressable
                style={styles.seatBannerBtn}
                onPress={() => router.push('/(tabs)/seats')}>
                <Text style={styles.seatBannerBtnText}>Xem chỗ</Text>
              </Pressable>
              <Pressable
                style={styles.seatBannerExit}
                onPress={() => setActiveSeatId(null)}>
                <Text style={styles.seatBannerExitText}>Thoát</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Search */}
        <View style={styles.searchWrap}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm trà nhãn, yaourt, mì cay, nước ép..."
            placeholderTextColor={AppTheme.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
              <Text style={styles.clearSearch}>✕</Text>
            </Pressable>
          )}
        </View>

        <FlatList
          key={`grid-${numColumns}`}
          data={filteredProducts}
          numColumns={numColumns}
          keyExtractor={(item) => item.id}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={[
            styles.listContent,
            showBottomBar && { paddingBottom: Platform.OS === 'web' ? 168 : 96 },
          ]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.headerSections}>
              <PwaInstallBanner />
              {/* Category Filter */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryList}>
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() => setSelectedCategory(cat.id)}
                      style={[styles.categoryPill, active && styles.categoryPillActive]}>
                      <Text style={styles.categoryIcon}>{cat.icon}</Text>
                      <Text style={[styles.categoryText, active && styles.categoryTextActive]}>
                        {cat.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <FloralDivider />

              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  {CATEGORIES.find((c) => c.id === selectedCategory)?.name ?? 'Thực đơn'}
                </Text>
                <Text style={styles.sectionCount}>{filteredProducts.length} món</Text>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyEmoji}>☕</Text>
              <Text style={styles.emptyTitle}>Không tìm thấy món phù hợp</Text>
              <Text style={styles.emptySub}>Thử tìm với từ khóa khác hoặc chọn danh mục Tất cả.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={() => router.push({ pathname: '/product/[id]', params: { id: item.id } })}
              onQuickAdd={() => handleQuickAdd(item)}
            />
          )}
        />

        {/* Floating Cart / Active Seat Bar */}
        {activeSeat ? (
          <Pressable style={styles.floatingCart} onPress={() => router.push('/(tabs)/seats')}>
            <View style={styles.floatingLeft}>
              <View style={styles.floatingCountBadge}>
                <Text style={styles.floatingCountText}>{activeSeatCount}</Text>
              </View>
              <Text style={styles.floatingTitle} numberOfLines={1}>
                Chỗ: {activeSeat.name}
              </Text>
            </View>
            <Text style={styles.floatingTotal}>{formatVND(activeSeatTotal)} • Về chỗ ngồi →</Text>
          </Pressable>
        ) : (
          cartCount > 0 && (
            <Pressable style={styles.floatingCart} onPress={() => router.push('/(tabs)/cart')}>
              <View style={styles.floatingLeft}>
                <View style={styles.floatingCountBadge}>
                  <Text style={styles.floatingCountText}>{cartCount}</Text>
                </View>
                <Text style={styles.floatingTitle}>Xem giỏ hàng</Text>
              </View>
              <Text style={styles.floatingTotal}>{formatVND(totalAmount)} →</Text>
            </Pressable>
          )
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AppTheme.background,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
  },
  header: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 10,
    paddingHorizontal: 16,
    paddingVertical: 18,
    borderRadius: 20,
    backgroundColor: AppTheme.surface,
    borderWidth: 1,
    borderColor: AppTheme.pinkBorder,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  headerFloralLeft: {
    left: -6,
    right: undefined,
    transform: [{ scaleX: -1 }],
  },
  brandBlock: {
    alignItems: 'center',
    gap: 4,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  brandCloud: {
    fontSize: 26,
  },
  brandSub: {
    fontSize: 15,
    color: AppTheme.textSecondary,
    fontWeight: '600',
    textAlign: 'center',
  },
  brandTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontSize: 31,
    color: AppTheme.primaryDark,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  brandTitleLarge: {
    fontSize: 38,
  },
  brandTitleAccent: {
    fontFamily: 'PlayfairDisplay_700Bold_Italic',
    color: AppTheme.pinkDark,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveOrderChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: AppTheme.successLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: AppTheme.success,
  },
  liveChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: AppTheme.success,
  },
  seatBanner: {
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: AppTheme.primaryLight,
    borderWidth: 1,
    borderColor: AppTheme.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  seatBannerLeft: {
    flex: 1,
    gap: 2,
  },
  seatBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  seatBannerSub: {
    fontSize: 11,
    color: AppTheme.textSecondary,
    fontWeight: '600',
  },
  seatBannerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  seatBannerBtn: {
    backgroundColor: AppTheme.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  seatBannerBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  seatBannerExit: {
    backgroundColor: AppTheme.pinkLight,
    borderWidth: 1,
    borderColor: AppTheme.pinkBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  seatBannerExitText: {
    color: AppTheme.pinkDark,
    fontSize: 12,
    fontWeight: '700',
  },
  searchWrap: {
    marginHorizontal: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppTheme.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: AppTheme.border,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  searchIcon: {
    fontSize: 15,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: AppTheme.text,
  },
  clearSearch: {
    fontSize: 14,
    color: AppTheme.textMuted,
    fontWeight: '700',
    paddingHorizontal: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === 'web' ? 104 : 24,
    gap: 12,
  },
  gridRow: {
    gap: 12,
  },
  headerSections: {
    gap: 14,
    marginBottom: 4,
  },
  categoryList: {
    gap: 8,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 24,
    backgroundColor: AppTheme.surface,
    borderWidth: 1,
    borderColor: AppTheme.border,
  },
  categoryPillActive: {
    backgroundColor: AppTheme.primary,
    borderColor: AppTheme.primary,
  },
  categoryIcon: {
    fontSize: 14,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '600',
    color: AppTheme.text,
  },
  categoryTextActive: {
    color: '#FFFFFF',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: AppTheme.text,
  },
  sectionCount: {
    fontSize: 13,
    color: AppTheme.textSecondary,
    fontWeight: '600',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 8,
  },
  emptyEmoji: {
    fontSize: 36,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: AppTheme.text,
  },
  emptySub: {
    fontSize: 13,
    color: AppTheme.textSecondary,
    textAlign: 'center',
  },
  floatingCart: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: Platform.OS === 'web' ? 76 : 14,
    backgroundColor: AppTheme.primaryDark,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: AppTheme.pinkBorder,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    elevation: 6,
  },
  floatingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  floatingCountBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: AppTheme.pink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingCountText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  floatingTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  floatingTotal: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});

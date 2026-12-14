import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AppTheme } from '@/constants/Theme';
import { calculateUnitPrice, useOrder } from '@/context/OrderContext';
import { formatVND } from '@/data/mockMenu';
import { ProductOption } from '@/types/order';

export default function ProductDetailModal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { products, addToCart, activeSeat, addItemToSeat } = useOrder();

  const product = useMemo(() => products.find((p) => p.id === id), [id, products]);

  const sizeOptions = useMemo(
    () => product?.options.filter((o) => o.option_type === 'size') ?? [],
    [product]
  );
  const toppingOptions = useMemo(
    () => product?.options.filter((o) => o.option_type === 'topping') ?? [],
    [product]
  );
  const sugarOptions = useMemo(
    () => product?.options.filter((o) => o.option_type === 'sugar') ?? [],
    [product]
  );
  const iceOptions = useMemo(
    () => product?.options.filter((o) => o.option_type === 'ice') ?? [],
    [product]
  );

  const [selectedSize, setSelectedSize] = useState<ProductOption | undefined>(sizeOptions[0]);
  const [selectedToppings, setSelectedToppings] = useState<ProductOption[]>([]);
  const [selectedSugar, setSelectedSugar] = useState<ProductOption | undefined>(sugarOptions[0]);
  const [selectedIce, setSelectedIce] = useState<ProductOption | undefined>(iceOptions[0]);
  const [note, setNote] = useState('');
  const [quantity, setQuantity] = useState(1);

  if (!product) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundText}>Không tìm thấy thông tin món.</Text>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Quay lại</Text>
        </Pressable>
      </View>
    );
  }

  const isMiCay = product.category_id === 'mi-cay';

  const toggleTopping = (topping: ProductOption) => {
    setSelectedToppings((prev) =>
      prev.some((t) => t.id === topping.id)
        ? prev.filter((t) => t.id !== topping.id)
        : [...prev, topping]
    );
  };

  const selectedOptions = {
    size: selectedSize,
    toppings: selectedToppings,
    sugar: selectedSugar,
    ice: selectedIce,
  };

  const unitPrice = calculateUnitPrice(product, selectedOptions);
  const totalPrice = unitPrice * quantity;

  const handleAdd = () => {
    if (activeSeat) {
      addItemToSeat(activeSeat.id, product, quantity, selectedOptions, note);
    } else {
      addToCart(product, quantity, selectedOptions, note);
    }
    router.back();
  };

  return (
    <View style={styles.wrapper}>
      <Stack.Screen options={{ title: product.name }} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Image source={{ uri: product.image_url }} style={styles.heroImage} resizeMode="cover" />

        <View style={styles.infoSection}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{product.name}</Text>
            <Text style={styles.basePrice}>{formatVND(product.base_price)}</Text>
          </View>
          <Text style={styles.description}>{product.description}</Text>
        </View>

        {/* Size / Spice Level */}
        {sizeOptions.length > 0 && (
          <View style={styles.optionGroup}>
            <Text style={styles.groupTitle}>
              {isMiCay ? 'Cấp độ cay (Chọn 1)' : 'Kích cỡ (Chọn 1)'}
            </Text>
            <View style={isMiCay ? styles.chipWrap : styles.chipGrid}>
              {sizeOptions.map((opt) => {
                const active = selectedSize?.id === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => setSelectedSize(opt)}
                    style={[
                      isMiCay ? styles.pillChip : styles.optionChip,
                      active && styles.optionChipActive,
                    ]}>
                    <Text style={[styles.optionName, active && styles.optionNameActive]}>
                      {opt.name}
                    </Text>
                    {!isMiCay && (
                      <Text style={[styles.optionExtra, active && styles.optionNameActive]}>
                        {opt.extra_price > 0 ? `+${formatVND(opt.extra_price)}` : 'Mặc định'}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* Topping */}
        {toppingOptions.length > 0 && (
          <View style={styles.optionGroup}>
            <Text style={styles.groupTitle}>
              {isMiCay ? 'Gọi thêm topping Mì cay (Chọn nhiều)' : 'Topping thêm (Chọn nhiều)'}
            </Text>
            <View style={styles.toppingList}>
              {toppingOptions.map((opt) => {
                const active = selectedToppings.some((t) => t.id === opt.id);
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => toggleTopping(opt)}
                    style={[styles.toppingRow, active && styles.toppingRowActive]}>
                    <View style={styles.toppingLeft}>
                      <View style={[styles.checkbox, active && styles.checkboxActive]}>
                        {active && <Text style={styles.checkmark}>✓</Text>}
                      </View>
                      <Text style={styles.toppingName}>{opt.name}</Text>
                    </View>
                    <Text style={styles.toppingPrice}>+{formatVND(opt.extra_price)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* Sugar */}
        {sugarOptions.length > 0 && (
          <View style={styles.optionGroup}>
            <Text style={styles.groupTitle}>Mức đường</Text>
            <View style={styles.chipWrap}>
              {sugarOptions.map((opt) => {
                const active = selectedSugar?.id === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => setSelectedSugar(opt)}
                    style={[styles.pillChip, active && styles.optionChipActive]}>
                    <Text style={[styles.optionName, active && styles.optionNameActive]}>
                      {opt.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* Ice */}
        {iceOptions.length > 0 && (
          <View style={styles.optionGroup}>
            <Text style={styles.groupTitle}>Mức đá</Text>
            <View style={styles.chipWrap}>
              {iceOptions.map((opt) => {
                const active = selectedIce?.id === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => setSelectedIce(opt)}
                    style={[styles.pillChip, active && styles.optionChipActive]}>
                    <Text style={[styles.optionName, active && styles.optionNameActive]}>
                      {opt.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* Note */}
        <View style={styles.optionGroup}>
          <Text style={styles.groupTitle}>Ghi chú cho bếp</Text>
          <TextInput
            style={styles.noteInput}
            placeholder="Ví dụ: Ít ngọt hơn chút, để đá riêng..."
            placeholderTextColor={AppTheme.textMuted}
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={2}
          />
        </View>
      </ScrollView>

      {/* Bottom Sticky Action */}
      <View style={styles.bottomBar}>
        <View style={styles.qtyBox}>
          <Pressable
            onPress={() => setQuantity((q) => Math.max(1, q - 1))}
            style={styles.qtyBtn}>
            <Text style={styles.qtyBtnText}>−</Text>
          </Pressable>
          <Text style={styles.qtyValue}>{quantity}</Text>
          <Pressable onPress={() => setQuantity((q) => q + 1)} style={styles.qtyBtn}>
            <Text style={styles.qtyBtnText}>+</Text>
          </Pressable>
        </View>

        <Pressable style={styles.addBtn} onPress={handleAdd}>
          <Text style={styles.addBtnText}>
            {activeSeat
              ? `Thêm vào ${activeSeat.name} • ${formatVND(totalPrice)}`
              : `Thêm vào giỏ • ${formatVND(totalPrice)}`}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: AppTheme.background,
  },
  scrollContent: {
    paddingBottom: 110,
  },
  heroImage: {
    width: '100%',
    height: 240,
    backgroundColor: AppTheme.surfaceMuted,
  },
  infoSection: {
    padding: 16,
    backgroundColor: AppTheme.surface,
    borderBottomWidth: 1,
    borderBottomColor: AppTheme.border,
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  title: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
    color: AppTheme.text,
  },
  basePrice: {
    fontSize: 18,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  description: {
    fontSize: 14,
    color: AppTheme.textSecondary,
    lineHeight: 20,
  },
  optionGroup: {
    marginTop: 12,
    padding: 16,
    backgroundColor: AppTheme.surface,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: AppTheme.border,
    gap: 12,
  },
  groupTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: AppTheme.text,
  },
  chipGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  optionChip: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.background,
    alignItems: 'center',
    gap: 4,
  },
  optionChipActive: {
    borderColor: AppTheme.primary,
    backgroundColor: AppTheme.primaryLight,
  },
  optionName: {
    fontSize: 13,
    fontWeight: '700',
    color: AppTheme.text,
  },
  optionNameActive: {
    color: AppTheme.primaryDark,
  },
  optionExtra: {
    fontSize: 11,
    color: AppTheme.textSecondary,
  },
  toppingList: {
    gap: 8,
  },
  toppingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.background,
  },
  toppingRowActive: {
    borderColor: AppTheme.primary,
    backgroundColor: AppTheme.primaryLight,
  },
  toppingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: AppTheme.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AppTheme.surface,
  },
  checkboxActive: {
    borderColor: AppTheme.primary,
    backgroundColor: AppTheme.primary,
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  toppingName: {
    fontSize: 14,
    fontWeight: '600',
    color: AppTheme.text,
  },
  toppingPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: AppTheme.primaryDark,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pillChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.background,
  },
  noteInput: {
    backgroundColor: AppTheme.background,
    borderWidth: 1,
    borderColor: AppTheme.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: AppTheme.text,
    minHeight: 68,
    textAlignVertical: 'top',
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: AppTheme.surface,
    borderTopWidth: 1,
    borderTopColor: AppTheme.border,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppTheme.surfaceMuted,
    borderRadius: 12,
    padding: 4,
    gap: 8,
  },
  qtyBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: AppTheme.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    fontSize: 18,
    fontWeight: '700',
    color: AppTheme.text,
  },
  qtyValue: {
    fontSize: 15,
    fontWeight: '800',
    color: AppTheme.text,
    minWidth: 20,
    textAlign: 'center',
  },
  addBtn: {
    flex: 1,
    backgroundColor: AppTheme.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  notFoundText: {
    fontSize: 16,
    color: AppTheme.textSecondary,
  },
  backBtn: {
    backgroundColor: AppTheme.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  backBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

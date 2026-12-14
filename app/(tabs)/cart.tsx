import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppTheme } from '@/constants/Theme';
import { useOrder } from '@/context/OrderContext';
import { formatVND } from '@/data/mockMenu';
import { findSeatByInput } from '@/data/mockSeats';
import { OrderType, PaymentStatus, SelectedOptions } from '@/types/order';

function formatOptionsSummary(options: SelectedOptions): string {
  const parts: string[] = [];
  if (options.size) parts.push(options.size.name);
  if (options.sugar) parts.push(options.sugar.name);
  if (options.ice) parts.push(options.ice.name);
  if (options.toppings.length > 0) {
    parts.push(`+ ${options.toppings.map((t) => t.name).join(', ')}`);
  }
  return parts.join(' • ');
}

function showNotice(title: string, message: string) {
  if (Platform.OS === 'web') {
    window.alert(`${title}: ${message}`);
  } else {
    Alert.alert(title, message);
  }
}

export default function CartScreen() {
  const {
    cart,
    subtotal,
    seats,
    activeSeat,
    updateCartQuantity,
    removeFromCart,
    placeOrder,
    syncCartToSeat,
  } = useOrder();

  const [orderNote, setOrderNote] = useState('');
  const [customSubtotalInput, setCustomSubtotalInput] = useState(String(subtotal));
  const [cashGivenInput, setCashGivenInput] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('dine_in');
  const [selectedSeatId, setSelectedSeatId] = useState<string>(activeSeat?.id ?? 'seat-11');
  const [tableNumber, setTableNumber] = useState(activeSeat?.name ?? 'BÀN 5');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('unpaid');

  useEffect(() => {
    setCustomSubtotalInput(String(subtotal));
  }, [subtotal]);

  useEffect(() => {
    if (activeSeat) {
      setSelectedSeatId(activeSeat.id);
      setTableNumber(activeSeat.name);
    }
  }, [activeSeat]);

  const matchedSeatFromInput = findSeatByInput(seats, tableNumber);
  const resolvedSeat =
    matchedSeatFromInput ?? seats.find((s) => s.id === selectedSeatId) ?? seats[6];

  const handleTableInputChange = (text: string) => {
    setTableNumber(text);
    const matched = findSeatByInput(seats, text);
    if (matched) {
      setSelectedSeatId(matched.id);
    }
  };

  const handleSelectSeatChip = (seatId: string, seatName: string) => {
    setSelectedSeatId(seatId);
    setTableNumber(seatName);
  };

  const digitsOnly = customSubtotalInput.replace(/\D/g, '');
  const editedSubtotal = digitsOnly.length > 0 ? Number(digitsOnly) : 0;
  const isSubtotalEdited = editedSubtotal !== subtotal;

  const cashDigitsOnly = cashGivenInput.replace(/\D/g, '');
  const hasCashGiven = cashDigitsOnly.length > 0;
  const cashGiven = hasCashGiven ? Number(cashDigitsOnly) : 0;
  const changeDiff = cashGiven - editedSubtotal;

  const handleSubtotalChange = (text: string) => {
    setCustomSubtotalInput(text.replace(/\D/g, ''));
  };

  const handleCashGivenChange = (text: string) => {
    setCashGivenInput(text.replace(/\D/g, ''));
  };

  const handlePlaceOrder = () => {
    if (cart.length === 0) return;

    if (orderType === 'dine_in' && !tableNumber.trim() && !resolvedSeat) {
      showNotice('Thiếu thông tin', 'Vui lòng chọn hoặc nhập số bàn của bạn.');
      return;
    }
    if (orderType === 'delivery' && (!deliveryAddress.trim() || !customerPhone.trim())) {
      showNotice('Thiếu thông tin', 'Vui lòng nhập địa chỉ và số điện thoại nhận hàng.');
      return;
    }

    if (orderType === 'dine_in' && resolvedSeat) {
      const trimmedInput = tableNumber.trim();
      const shouldRename =
        Boolean(trimmedInput) &&
        !findSeatByInput(seats, trimmedInput) &&
        trimmedInput.toLowerCase() !== resolvedSeat.name.toLowerCase();
      syncCartToSeat(resolvedSeat.id, {
        paymentStatus,
        note: orderNote,
        overrideSubtotal: editedSubtotal,
        customerName: shouldRename ? trimmedInput : undefined,
      });
    } else {
      placeOrder({
        orderType,
        deliveryAddress: orderType === 'delivery' ? deliveryAddress : undefined,
        customerPhone: customerPhone.trim() || undefined,
        paymentStatus,
        orderNote,
        overrideSubtotal: editedSubtotal,
      });
    }

    setOrderNote('');
    setCashGivenInput('');
    router.push('/(tabs)/orders');
  };

  if (cart.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyEmoji}>🛍️</Text>
          <Text style={styles.emptyTitle}>Giỏ hàng đang trống</Text>
          <Text style={styles.emptySub}>
            Hãy chọn món từ thực đơn hoặc vào mục Chỗ ngồi để ghi nhận đơn mới nhé!
          </Text>
          <Pressable style={styles.browseBtn} onPress={() => router.push('/(tabs)')}>
            <Text style={styles.browseBtnText}>Khám phá thực đơn</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Giỏ hàng & Lưu đơn</Text>
          <Text style={styles.headerSub}>{cart.length} loại món</Text>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Cart Items */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Món đã chọn</Text>
            {cart.map((item) => (
              <View key={item.id} style={styles.cartItem}>
                <Image source={{ uri: item.product.image_url }} style={styles.itemImage} />
                <View style={styles.itemBody}>
                  <View style={styles.itemTop}>
                    <Text style={styles.itemName} numberOfLines={1}>
                      {item.product.name}
                    </Text>
                    <Pressable onPress={() => removeFromCart(item.id)} hitSlop={8}>
                      <Text style={styles.removeText}>Xóa</Text>
                    </Pressable>
                  </View>
                  <Text style={styles.itemOptions} numberOfLines={2}>
                    {formatOptionsSummary(item.selectedOptions)}
                  </Text>
                  {item.note ? <Text style={styles.itemNote}>Ghi chú: {item.note}</Text> : null}
                  <View style={styles.itemBottom}>
                    <Text style={styles.itemPrice}>
                      {formatVND(item.unitPrice * item.quantity)}
                    </Text>
                    <View style={styles.qtyRow}>
                      <Pressable
                        onPress={() => updateCartQuantity(item.id, -1)}
                        style={styles.qtyBtn}>
                        <Text style={styles.qtyBtnText}>−</Text>
                      </Pressable>
                      <Text style={styles.qtyText}>{item.quantity}</Text>
                      <Pressable
                        onPress={() => updateCartQuantity(item.id, 1)}
                        style={styles.qtyBtn}>
                        <Text style={styles.qtyBtnText}>+</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            ))}
          </View>

          {/* Order Note */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ghi chú đơn hàng (Note)</Text>
            <TextInput
              style={styles.noteInput}
              placeholder="Viết ghi chú cho đơn hàng này (VD: Ít đá, khách hẹn lấy, ghi sổ...)"
              placeholderTextColor={AppTheme.textMuted}
              value={orderNote}
              onChangeText={setOrderNote}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          {/* Order Type */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Hình thức nhận món</Text>
            <View style={styles.segmentRow}>
              {(
                [
                  { id: 'dine_in', label: '🪑 Tại bàn' },
                  { id: 'takeaway', label: '🥤 Mang đi' },
                  { id: 'delivery', label: '🛵 Giao hàng' },
                ] as const
              ).map((opt) => {
                const active = orderType === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => setOrderType(opt.id)}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}>
                    <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {orderType === 'dine_in' && (
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>
                  Chọn chỗ ngồi (đồng bộ trực tiếp với tab Chỗ ngồi)
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.seatChipList}>
                  {seats.map((seat) => {
                    const active = resolvedSeat?.id === seat.id;
                    const busy = seat.items.length > 0;
                    return (
                      <Pressable
                        key={seat.id}
                        onPress={() => handleSelectSeatChip(seat.id, seat.name)}
                        style={[
                          styles.seatPickChip,
                          busy && styles.seatPickChipBusy,
                          active && styles.seatPickChipActive,
                        ]}>
                        <Text
                          style={[
                            styles.seatPickText,
                            busy && styles.seatPickTextBusy,
                            active && styles.seatPickTextActive,
                          ]}>
                          {busy ? '● ' : ''}
                          {seat.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
                <TextInput
                  style={styles.fieldInput}
                  placeholder="Nhập số bàn (VD: 05) hoặc tên khách nhớ chỗ..."
                  value={tableNumber}
                  onChangeText={handleTableInputChange}
                />
                {resolvedSeat && (
                  <Text style={styles.seatSyncHint}>
                    ✓ Sẽ giữ chỗ ngồi "{resolvedSeat.name}" ({resolvedSeat.defaultName}) ở tab Chỗ ngồi và lưu đơn không trùng
                  </Text>
                )}
              </View>
            )}

            {orderType === 'delivery' && (
              <View style={styles.fieldStack}>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Địa chỉ giao hàng</Text>
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="Số nhà, tên đường, phường/quận..."
                    value={deliveryAddress}
                    onChangeText={setDeliveryAddress}
                  />
                </View>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Số điện thoại</Text>
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="09xx xxx xxx"
                    keyboardType="phone-pad"
                    value={customerPhone}
                    onChangeText={setCustomerPhone}
                  />
                </View>
              </View>
            )}
          </View>

          {/* Payment Status */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Trạng thái thanh toán</Text>
            <View style={styles.segmentRow}>
              <Pressable
                onPress={() => setPaymentStatus('paid')}
                style={[styles.segmentBtn, paymentStatus === 'paid' && styles.segmentBtnActive]}>
                <Text
                  style={[
                    styles.segmentText,
                    paymentStatus === 'paid' && styles.segmentTextActive,
                  ]}>
                  ✓ Đã thanh toán
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setPaymentStatus('unpaid')}
                style={[styles.segmentBtn, paymentStatus === 'unpaid' && styles.segmentBtnActive]}>
                <Text
                  style={[
                    styles.segmentText,
                    paymentStatus === 'unpaid' && styles.segmentTextActive,
                  ]}>
                  ⏳ Chưa thanh toán
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Summary: Editable Tạm tính, Read-only Tổng đơn */}
          <View style={styles.section}>
            <View style={styles.summaryRow}>
              <View style={styles.subtotalLabelWrap}>
                <Text style={styles.summaryLabel}>Tạm tính (có thể sửa)</Text>
                {isSubtotalEdited && (
                  <Pressable onPress={() => setCustomSubtotalInput(String(subtotal))}>
                    <Text style={styles.resetSubtotalLink}>
                      ↺ Giá gốc ({formatVND(subtotal)})
                    </Text>
                  </Pressable>
                )}
              </View>
              <View style={styles.subtotalInputBox}>
                <TextInput
                  style={styles.subtotalInput}
                  value={customSubtotalInput}
                  onChangeText={handleSubtotalChange}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={AppTheme.textMuted}
                />
                <Text style={styles.currencySuffix}>đ</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.summaryRow}>
              <Text style={styles.totalLabel}>Tổng đơn</Text>
              <Text style={styles.totalValue}>{formatVND(editedSubtotal)}</Text>
            </View>

            <View style={styles.divider} />

            {/* Customer Cash & Auto Change Calculation */}
            <View style={styles.summaryRow}>
              <View style={styles.subtotalLabelWrap}>
                <Text style={styles.summaryLabel}>Tiền khách đưa</Text>
                {hasCashGiven && (
                  <Pressable onPress={() => setCashGivenInput('')}>
                    <Text style={styles.resetSubtotalLink}>✕ Xóa số tiền</Text>
                  </Pressable>
                )}
              </View>
              <View style={[styles.subtotalInputBox, styles.cashInputBox]}>
                <TextInput
                  style={styles.subtotalInput}
                  value={cashGivenInput}
                  onChangeText={handleCashGivenChange}
                  keyboardType="numeric"
                  placeholder="Nhập tiền khách đưa"
                  placeholderTextColor={AppTheme.textMuted}
                />
                <Text style={styles.currencySuffix}>đ</Text>
              </View>
            </View>

            <View style={styles.quickCashRow}>
              {[
                { label: 'Đủ tiền', value: editedSubtotal },
                { label: '50k', value: 50000 },
                { label: '100k', value: 100000 },
                { label: '200k', value: 200000 },
                { label: '500k', value: 500000 },
              ].map((preset) => {
                const active = hasCashGiven && cashGiven === preset.value;
                return (
                  <Pressable
                    key={preset.label}
                    onPress={() => setCashGivenInput(String(preset.value))}
                    style={[styles.quickCashChip, active && styles.quickCashChipActive]}>
                    <Text style={[styles.quickCashText, active && styles.quickCashTextActive]}>
                      {preset.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.changeBox}>
              <Text style={styles.changeLabel}>
                {hasCashGiven && changeDiff < 0 ? 'Khách còn thiếu' : 'Tiền thối lại cho khách'}
              </Text>
              <Text
                style={[
                  styles.changeValue,
                  hasCashGiven && changeDiff < 0 && styles.changeValueShort,
                ]}>
                {hasCashGiven
                  ? formatVND(Math.abs(changeDiff))
                  : '0đ'}
              </Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.checkoutBar}>
          <View>
            <Text style={styles.checkoutSub}>Tổng đơn</Text>
            <Text style={styles.checkoutTotal}>{formatVND(editedSubtotal)}</Text>
          </View>
          <Pressable style={styles.checkoutBtn} onPress={handlePlaceOrder}>
            <Text style={styles.checkoutBtnText}>Lưu đơn hàng</Text>
          </Pressable>
        </View>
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
    maxWidth: 820,
    alignSelf: 'center',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: AppTheme.border,
    backgroundColor: AppTheme.surface,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: AppTheme.text,
  },
  headerSub: {
    fontSize: 13,
    color: AppTheme.textSecondary,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: Platform.OS === 'web' ? 184 : 110,
    gap: 14,
  },
  section: {
    backgroundColor: AppTheme.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: AppTheme.border,
    padding: 14,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: AppTheme.text,
  },
  cartItem: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: AppTheme.surfaceMuted,
  },
  itemImage: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: AppTheme.surfaceMuted,
  },
  itemBody: {
    flex: 1,
    gap: 3,
  },
  itemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  itemName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: AppTheme.text,
  },
  removeText: {
    fontSize: 12,
    color: AppTheme.danger,
    fontWeight: '600',
  },
  itemOptions: {
    fontSize: 12,
    color: AppTheme.textSecondary,
  },
  itemNote: {
    fontSize: 12,
    color: AppTheme.primaryDark,
    fontStyle: 'italic',
  },
  itemBottom: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: AppTheme.surfaceMuted,
    borderRadius: 10,
    padding: 3,
  },
  qtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: AppTheme.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: AppTheme.text,
  },
  qtyText: {
    fontSize: 13,
    fontWeight: '700',
    minWidth: 18,
    textAlign: 'center',
  },
  noteInput: {
    backgroundColor: AppTheme.background,
    borderWidth: 1,
    borderColor: AppTheme.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 78,
    fontSize: 14,
    color: AppTheme.text,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.background,
    alignItems: 'center',
  },
  segmentBtnActive: {
    borderColor: AppTheme.primary,
    backgroundColor: AppTheme.primaryLight,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: AppTheme.text,
  },
  segmentTextActive: {
    color: AppTheme.primaryDark,
    fontWeight: '700',
  },
  fieldStack: {
    gap: 10,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: AppTheme.textSecondary,
  },
  seatChipList: {
    gap: 6,
    paddingVertical: 2,
  },
  seatPickChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: AppTheme.background,
    borderWidth: 1,
    borderColor: AppTheme.border,
  },
  seatPickChipBusy: {
    backgroundColor: AppTheme.pinkLight,
    borderColor: AppTheme.pinkBorder,
  },
  seatPickChipActive: {
    backgroundColor: AppTheme.primary,
    borderColor: AppTheme.primary,
  },
  seatPickText: {
    fontSize: 12,
    fontWeight: '700',
    color: AppTheme.text,
  },
  seatPickTextBusy: {
    color: AppTheme.pinkDark,
  },
  seatPickTextActive: {
    color: '#FFFFFF',
  },
  seatSyncHint: {
    fontSize: 11,
    fontWeight: '600',
    color: AppTheme.primaryDark,
  },
  fieldInput: {
    backgroundColor: AppTheme.background,
    borderWidth: 1,
    borderColor: AppTheme.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    color: AppTheme.text,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  subtotalLabelWrap: {
    flex: 1,
    gap: 2,
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: AppTheme.textSecondary,
  },
  resetSubtotalLink: {
    fontSize: 11,
    fontWeight: '700',
    color: AppTheme.pinkDark,
  },
  subtotalInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppTheme.background,
    borderWidth: 1,
    borderColor: AppTheme.primary,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 40,
    minWidth: 130,
  },
  subtotalInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: AppTheme.text,
    textAlign: 'right',
    paddingRight: 4,
  },
  currencySuffix: {
    fontSize: 14,
    fontWeight: '700',
    color: AppTheme.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: AppTheme.border,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: AppTheme.text,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  cashInputBox: {
    borderColor: AppTheme.pink,
    minWidth: 160,
  },
  quickCashRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  quickCashChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: AppTheme.pinkLight,
    borderWidth: 1,
    borderColor: AppTheme.pinkBorder,
  },
  quickCashChipActive: {
    backgroundColor: AppTheme.pink,
    borderColor: AppTheme.pink,
  },
  quickCashText: {
    fontSize: 12,
    fontWeight: '700',
    color: AppTheme.pinkDark,
  },
  quickCashTextActive: {
    color: '#FFFFFF',
  },
  changeBox: {
    backgroundColor: AppTheme.primaryLight,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  changeLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: AppTheme.text,
  },
  changeValue: {
    fontSize: 18,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  changeValueShort: {
    color: AppTheme.danger,
  },
  checkoutBar: {
    position: 'absolute',
    left: Platform.OS === 'web' ? 12 : 0,
    right: Platform.OS === 'web' ? 12 : 0,
    bottom: Platform.OS === 'web' ? 74 : 0,
    backgroundColor: AppTheme.surface,
    borderWidth: Platform.OS === 'web' ? 1.5 : 0,
    borderTopWidth: Platform.OS === 'web' ? 1.5 : 1,
    borderColor: AppTheme.border,
    borderRadius: Platform.OS === 'web' ? 18 : 0,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: Platform.OS === 'web' ? 0.14 : 0,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: Platform.OS === 'web' ? 6 : 0,
  },
  checkoutSub: {
    fontSize: 11,
    color: AppTheme.textSecondary,
  },
  checkoutTotal: {
    fontSize: 17,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  checkoutBtn: {
    flex: 1,
    backgroundColor: AppTheme.primary,
    borderWidth: 1.5,
    borderColor: AppTheme.primaryDark,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: '#1E3A14',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 4,
  },
  checkoutBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  emptyEmoji: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: AppTheme.text,
  },
  emptySub: {
    fontSize: 14,
    color: AppTheme.textSecondary,
    textAlign: 'center',
    maxWidth: 300,
    lineHeight: 20,
  },
  browseBtn: {
    marginTop: 8,
    backgroundColor: AppTheme.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  browseBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});

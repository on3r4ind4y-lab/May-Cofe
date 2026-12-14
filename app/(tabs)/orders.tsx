import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FloralCornerPattern, FloralDivider } from '@/components/FloralDecoration';
import { AppTheme } from '@/constants/Theme';
import { useOrder } from '@/context/OrderContext';
import { formatVND } from '@/data/mockMenu';
import { formatSeatDuration } from '@/data/mockSeats';
import { OrderItem, OrderType, Product, SelectedOptions } from '@/types/order';

type HistoryFilter = 'all' | 'paid' | 'unpaid' | 'open_seats';

interface EditableLineItem {
  key: string;
  productId: string;
  name: string;
  image: string;
  quantity: number;
  unitPrice: number;
  selectedOptions: SelectedOptions;
  note: string;
}

interface EditTarget {
  orderId: string;
  title: string;
}

const ORDER_TYPE_LABEL: Record<OrderType, string> = {
  dine_in: 'Tại bàn',
  takeaway: 'Mang đi',
  delivery: 'Giao hàng',
};

function formatTimeHHMMSS(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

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

function getDefaultProductOptions(product: Product): SelectedOptions {
  return {
    size: product.options.find((o) => o.option_type === 'size'),
    toppings: [],
    sugar: product.options.find((o) => o.option_type === 'sugar'),
    ice: product.options.find((o) => o.option_type === 'ice'),
  };
}

export default function DailyHistoryScreen() {
  const {
    products,
    orders,
    seats,
    toggleOrderPaymentStatus,
    releaseSeat,
    updateSavedOrder,
    resetAllAppData,
  } = useOrder();

  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [confirmResetVisible, setConfirmResetVisible] = useState(false);

  // Edit Order / Add Items modal state
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [editSeatLabel, setEditSeatLabel] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editItems, setEditItems] = useState<EditableLineItem[]>([]);
  const [editPriceInput, setEditPriceInput] = useState('');
  const [addSearch, setAddSearch] = useState('');

  const activeSeatByOrderId = useMemo(() => {
    const map = new Map<string, (typeof seats)[number]>();
    seats.forEach((seat) => {
      if (seat.linkedOrderId && seat.items.length > 0) {
        map.set(seat.linkedOrderId, seat);
      }
    });
    return map;
  }, [seats]);

  const stats = useMemo(() => {
    const paidOrders = orders.filter((o) => o.payment_status === 'paid');
    const unpaidOrders = orders.filter((o) => o.payment_status === 'unpaid');
    const paidTotal = paidOrders.reduce((sum, o) => sum + o.total_amount, 0);
    const unpaidTotal = unpaidOrders.reduce((sum, o) => sum + o.total_amount, 0);
    const grandTotal = paidTotal + unpaidTotal;
    return {
      paidCount: paidOrders.length,
      paidTotal,
      unpaidCount: unpaidOrders.length,
      unpaidTotal,
      grandTotal,
      totalCount: orders.length,
      seatedCount: activeSeatByOrderId.size,
    };
  }, [activeSeatByOrderId.size, orders]);

  const filteredOrders = useMemo(() => {
    if (filter === 'open_seats') return orders.filter((o) => activeSeatByOrderId.has(o.id));
    if (filter === 'paid') return orders.filter((o) => o.payment_status === 'paid');
    if (filter === 'unpaid') return orders.filter((o) => o.payment_status === 'unpaid');
    return orders;
  }, [activeSeatByOrderId, filter, orders]);

  const todayLabel = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const editItemsSum = useMemo(
    () => editItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [editItems]
  );

  const editedPriceNumber = useMemo(() => {
    const digits = editPriceInput.replace(/\D/g, '');
    return digits.length > 0 ? Number(digits) : 0;
  }, [editPriceInput]);

  const matchingMenuProducts = useMemo(() => {
    const q = addSearch.trim().toLowerCase();
    const available = products.filter((p) => p.is_available);
    if (!q) return available.slice(0, 12);
    return available.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 16);
  }, [addSearch, products]);

  const openEditForOrder = (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    const mapped: EditableLineItem[] = order.items.map((item) => ({
      key: item.id,
      productId: item.product_id,
      name: item.product_name,
      image: item.product_image,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      selectedOptions: item.selected_options,
      note: item.note,
    }));
    setEditTarget({ orderId: order.id, title: `Đơn ${order.order_code}` });
    setEditSeatLabel(order.seat_label ?? (order.table_number ? `Bàn ${order.table_number}` : ''));
    setEditNote(order.note ?? '');
    setEditItems(mapped);
    setEditPriceInput(String(order.total_amount));
    setAddSearch('');
  };

  const handleAdjustEditQty = (key: string, delta: number) => {
    setEditItems((prev) => {
      const next = prev
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0);
      const nextSum = next.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
      setEditPriceInput(String(nextSum));
      return next;
    });
  };

  const handleAddProductToEdit = (product: Product) => {
    setEditItems((prev) => {
      const defaultOpts = getDefaultProductOptions(product);
      const existingIdx = prev.findIndex(
        (item) => item.productId === product.id && item.unitPrice === product.base_price && !item.note
      );
      let next: EditableLineItem[];
      if (existingIdx >= 0) {
        next = prev.map((item, idx) =>
          idx === existingIdx ? { ...item, quantity: item.quantity + 1 } : item
        );
      } else {
        next = [
          ...prev,
          {
            key: `edit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            productId: product.id,
            name: product.name,
            image: product.image_url,
            quantity: 1,
            unitPrice: product.base_price,
            selectedOptions: defaultOpts,
            note: '',
          },
        ];
      }
      const nextSum = next.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
      setEditPriceInput(String(nextSum));
      return next;
    });
  };

  const handleSaveEdit = () => {
    if (!editTarget) return;
    const mappedOrderItems: OrderItem[] = editItems.map((line) => ({
      id: line.key,
      order_id: editTarget.orderId,
      product_id: line.productId,
      product_name: line.name,
      product_image: line.image,
      quantity: line.quantity,
      selected_options: line.selectedOptions,
      unit_price: line.unitPrice,
      note: line.note,
    }));
    updateSavedOrder(editTarget.orderId, {
      items: mappedOrderItems,
      note: editNote,
      seatLabel: editSeatLabel,
      overrideTotal: editedPriceNumber,
    });
    setEditTarget(null);
  };

  const handleConfirmReset = () => {
    resetAllAppData();
    setFilter('all');
    setConfirmResetVisible(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerKicker}>🌸 LỊCH SỬ TRONG NGÀY</Text>
            <Text style={styles.headerTitle}>Tổng hợp đơn hôm nay</Text>
            <Text style={styles.headerDate}>{todayLabel}</Text>
          </View>
          <Pressable
            style={styles.resetBtn}
            onPress={() => setConfirmResetVisible(true)}>
            <Text style={styles.resetBtnText}>🔄 Reset ngày</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Live Daily Summary Card */}
          <View style={styles.summaryCard}>
            <FloralCornerPattern />
            <View style={styles.summaryTopRow}>
              <View>
                <Text style={styles.summaryLabel}>Tổng tiền cả ngày (cập nhật trực tiếp)</Text>
                <Text style={styles.grandTotalValue}>{formatVND(stats.grandTotal)}</Text>
              </View>
              <View style={styles.livePill}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>{stats.totalCount} đơn</Text>
              </View>
            </View>

            <View style={styles.splitRow}>
              <View style={[styles.statBox, styles.statBoxPaid]}>
                <Text style={styles.statBoxTitle}>✓ Đã thanh toán ({stats.paidCount})</Text>
                <Text style={styles.statBoxAmountPaid}>{formatVND(stats.paidTotal)}</Text>
              </View>
              <View style={[styles.statBox, styles.statBoxUnpaid]}>
                <Text style={styles.statBoxTitle}>⏳ Chưa thanh toán ({stats.unpaidCount})</Text>
                <Text style={styles.statBoxAmountUnpaid}>{formatVND(stats.unpaidTotal)}</Text>
              </View>
            </View>
          </View>

          {/* Filter Pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterList}>
            {(
              [
                { id: 'all', label: `Tất cả (${stats.totalCount})` },
                { id: 'paid', label: `Đã thanh toán (${stats.paidCount})` },
                { id: 'unpaid', label: `Chưa thanh toán (${stats.unpaidCount})` },
                { id: 'open_seats', label: `Đang ngồi (${stats.seatedCount})` },
              ] as const
            ).map((chip) => {
              const active = filter === chip.id;
              return (
                <Pressable
                  key={chip.id}
                  onPress={() => setFilter(chip.id)}
                  style={[styles.filterPill, active && styles.filterPillActive]}>
                  <Text style={[styles.filterText, active && styles.filterTextActive]}>
                    {chip.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Empty State */}
          {stats.totalCount === 0 && (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyEmoji}>📒</Text>
              <Text style={styles.emptyTitle}>Chưa có đơn hàng nào hôm nay</Text>
              <Text style={styles.emptySub}>
                Chọn chỗ ngồi hoặc đặt món từ thực đơn — mọi đơn hàng và giá từng món sẽ tự động
                hiển thị ngay lập tức tại đây.
              </Text>
              <View style={styles.emptyActions}>
                <Pressable
                  style={styles.primaryBtn}
                  onPress={() => router.push('/(tabs)/seats')}>
                  <Text style={styles.primaryBtnText}>🪑 Chọn chỗ ngồi</Text>
                </Pressable>
                <Pressable
                  style={styles.secondaryBtn}
                  onPress={() => router.push('/(tabs)')}>
                  <Text style={styles.secondaryBtnText}>🍽️ Mở thực đơn</Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Daily Orders History Section */}
          {filteredOrders.length > 0 && (
            <View style={styles.sectionBlock}>
              <FloralDivider label={`Lịch sử đơn hàng hôm nay (${filteredOrders.length})`} />
              {filteredOrders.map((order) => {
                const isPaid = order.payment_status === 'paid';
                const occupiedSeat = activeSeatByOrderId.get(order.id);
                const seatText = order.seat_label
                  ? `🪑 ${order.seat_label}`
                  : order.table_number
                    ? `🪑 Bàn ${order.table_number}`
                    : ORDER_TYPE_LABEL[order.order_type];

                return (
                  <View
                    key={order.id}
                    style={[styles.orderCard, occupiedSeat && styles.openSeatCard]}>
                    <View style={styles.cardHeader}>
                      <View style={styles.cardTitleWrap}>
                        <View style={styles.titleBadgeRow}>
                          <Text style={styles.orderSeatTitle}>{seatText}</Text>
                          {occupiedSeat && (
                            <View style={styles.seatedPill}>
                              <Text style={styles.seatedPillText}>
                                Đang ngồi • {formatSeatDuration(occupiedSeat.openedAt)}
                              </Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.timeMeta}>
                          Đơn {order.order_code} • {formatTimeHHMMSS(order.created_at)}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => toggleOrderPaymentStatus(order.id)}
                        style={[styles.statusToggle, isPaid ? styles.paidBadge : styles.unpaidBadge]}>
                        <Text style={isPaid ? styles.paidBadgeText : styles.unpaidBadgeText}>
                          {isPaid ? '✓ Đã thanh toán' : '⏳ Chưa thanh toán'}
                        </Text>
                      </Pressable>
                    </View>

                    <View style={styles.itemsBox}>
                      {order.items.map((item) => {
                        const opt = formatOptionsSummary(item.selected_options);
                        return (
                          <View key={item.id} style={styles.itemRow}>
                            <View style={styles.itemLeft}>
                              <Text style={styles.itemName}>
                                {item.quantity} × {item.product_name}
                              </Text>
                              <Text style={styles.itemUnit}>
                                {formatVND(item.unit_price)}/món{opt ? ` • ${opt}` : ''}
                                {item.note ? ` • 📝 ${item.note}` : ''}
                              </Text>
                            </View>
                            <Text style={styles.itemTotal}>
                              {formatVND(item.unit_price * item.quantity)}
                            </Text>
                          </View>
                        );
                      })}
                      <View style={styles.orderTotalRow}>
                        <Text style={styles.orderTotalLabel}>Tổng đơn</Text>
                        <Text style={styles.orderTotalValue}>{formatVND(order.total_amount)}</Text>
                      </View>
                      {!!order.note && (
                        <Text style={styles.orderNoteLine}>📝 Ghi chú: {order.note}</Text>
                      )}
                    </View>

                    <View style={styles.savedOrderFooter}>
                      <Text style={styles.tapHint}>
                        Chạm trạng thái để đổi Đã / Chưa thanh toán
                      </Text>
                      <View style={styles.footerBtns}>
                        {occupiedSeat && (
                          <Pressable
                            style={styles.releaseBtn}
                            onPress={() => releaseSeat(occupiedSeat.id, false)}>
                            <Text style={styles.releaseBtnText}>🪑 Trả bàn</Text>
                          </Pressable>
                        )}
                        <Pressable
                          style={styles.editOrderBtn}
                          onPress={() => openEditForOrder(order.id)}>
                          <Text style={styles.editOrderBtnText}>✏️ Sửa / Gọi thêm</Text>
                        </Pressable>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      </View>

      {/* Edit Order / Add More Items Modal */}
      <Modal
        visible={editTarget !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setEditTarget(null)}>
        <View style={styles.modalBackdrop}>
          {editTarget && (
            <View style={styles.editModal}>
              <FloralCornerPattern />
              <View style={styles.editModalHeader}>
                <View>
                  <Text style={styles.editModalKicker}>✏️ SỬA ĐƠN / GỌI THÊM MÓN</Text>
                  <Text style={styles.editModalTitle}>{editTarget.title}</Text>
                </View>
                <Pressable onPress={() => setEditTarget(null)} style={styles.closeBtn}>
                  <Text style={styles.closeBtnText}>✕</Text>
                </Pressable>
              </View>

              <ScrollView
                style={styles.editModalScroll}
                contentContainerStyle={styles.editModalScrollContent}
                showsVerticalScrollIndicator={false}>
                {/* Seat / Label & Note */}
                <View style={styles.editFieldGroup}>
                  <Text style={styles.editFieldLabel}>Bàn / Tên khách</Text>
                  <TextInput
                    style={styles.editInput}
                    value={editSeatLabel}
                    onChangeText={setEditSeatLabel}
                    placeholder="Ví dụ: BÀN 5 hoặc Chị Thảo"
                    placeholderTextColor={AppTheme.textMuted}
                  />
                </View>

                <View style={styles.editFieldGroup}>
                  <Text style={styles.editFieldLabel}>Ghi chú đơn</Text>
                  <TextInput
                    style={styles.editInput}
                    value={editNote}
                    onChangeText={setEditNote}
                    placeholder="Ghi chú thêm cho đơn..."
                    placeholderTextColor={AppTheme.textMuted}
                  />
                </View>

                {/* Existing Items */}
                <View style={styles.editSection}>
                  <Text style={styles.editSectionTitle}>
                    Món hiện có ({editItems.reduce((s, i) => s + i.quantity, 0)} món)
                  </Text>
                  {editItems.length === 0 ? (
                    <Text style={styles.emptyEditText}>
                      Chưa còn món nào (lưu sẽ xóa đơn / trả bàn trống).
                    </Text>
                  ) : (
                    editItems.map((item) => (
                      <View key={item.key} style={styles.editItemRow}>
                        <View style={styles.editItemInfo}>
                          <Text style={styles.editItemName}>{item.name}</Text>
                          <Text style={styles.editItemPrice}>
                            {formatVND(item.unitPrice)} × {item.quantity} ={' '}
                            {formatVND(item.unitPrice * item.quantity)}
                          </Text>
                        </View>
                        <View style={styles.qtyBox}>
                          <Pressable
                            style={styles.qtyBtn}
                            onPress={() => handleAdjustEditQty(item.key, -1)}>
                            <Text style={styles.qtyBtnText}>−</Text>
                          </Pressable>
                          <Text style={styles.qtyValue}>{item.quantity}</Text>
                          <Pressable
                            style={styles.qtyBtn}
                            onPress={() => handleAdjustEditQty(item.key, 1)}>
                            <Text style={styles.qtyBtnText}>+</Text>
                          </Pressable>
                        </View>
                      </View>
                    ))
                  )}
                </View>

                {/* Add More Items from Menu */}
                <View style={styles.editSection}>
                  <Text style={styles.editSectionTitle}>🍽️ Gọi thêm món từ thực đơn</Text>
                  <TextInput
                    style={styles.editInput}
                    value={addSearch}
                    onChangeText={setAddSearch}
                    placeholder="Tìm món cần thêm (VD: trà đào, cacao, mì cay...)"
                    placeholderTextColor={AppTheme.textMuted}
                  />
                  <ScrollView
                    nestedScrollEnabled
                    style={styles.menuPickList}
                    contentContainerStyle={styles.menuPickContent}>
                    {matchingMenuProducts.map((product) => (
                      <View key={product.id} style={styles.menuPickRow}>
                        <View style={styles.menuPickInfo}>
                          <Text style={styles.menuPickName} numberOfLines={1}>
                            {product.name}
                          </Text>
                          <Text style={styles.menuPickPrice}>
                            {formatVND(product.base_price)}
                          </Text>
                        </View>
                        <Pressable
                          style={styles.menuPickAddBtn}
                          onPress={() => handleAddProductToEdit(product)}>
                          <Text style={styles.menuPickAddText}>+ Thêm</Text>
                        </Pressable>
                      </View>
                    ))}
                  </ScrollView>
                </View>

                {/* Editable Tạm tính + Read-only Tổng đơn */}
                <View style={styles.editSummaryCard}>
                  <View style={styles.summaryRowInline}>
                    <View>
                      <Text style={styles.editFieldLabel}>Tạm tính (có thể sửa)</Text>
                      {editedPriceNumber !== editItemsSum && (
                        <Pressable onPress={() => setEditPriceInput(String(editItemsSum))}>
                          <Text style={styles.restoreSumLink}>
                            ↺ Theo món ({formatVND(editItemsSum)})
                          </Text>
                        </Pressable>
                      )}
                    </View>
                    <View style={styles.priceBox}>
                      <TextInput
                        style={styles.priceBoxInput}
                        value={editPriceInput}
                        onChangeText={(t) => setEditPriceInput(t.replace(/\D/g, ''))}
                        keyboardType="numeric"
                      />
                      <Text style={styles.currencySuffix}>đ</Text>
                    </View>
                  </View>
                  <View style={styles.orderTotalRow}>
                    <Text style={styles.orderTotalLabel}>Tổng đơn</Text>
                    <Text style={styles.orderTotalValue}>
                      {formatVND(editedPriceNumber)}
                    </Text>
                  </View>
                </View>
              </ScrollView>

              <View style={styles.resetModalBtns}>
                <Pressable style={styles.cancelBtn} onPress={() => setEditTarget(null)}>
                  <Text style={styles.cancelBtnText}>Hủy</Text>
                </Pressable>
                <Pressable style={styles.saveEditBtn} onPress={handleSaveEdit}>
                  <Text style={styles.saveEditBtnText}>Lưu thay đổi</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>

      {/* Reset Confirmation Modal */}
      <Modal
        visible={confirmResetVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmResetVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.resetModal}>
            <Text style={styles.resetModalTitle}>Reset toàn bộ dữ liệu ngày?</Text>
            <Text style={styles.resetModalDesc}>
              Thao tác này sẽ xóa toàn bộ lịch sử đơn hàng hôm nay, xóa món đang gọi tại 40 chỗ ngồi,
              xóa giỏ hàng và đưa ứng dụng về trạng thái ban đầu (0đ, không lưu dữ liệu cũ).
            </Text>
            <View style={styles.resetModalBtns}>
              <Pressable
                style={styles.cancelBtn}
                onPress={() => setConfirmResetVisible(false)}>
                <Text style={styles.cancelBtnText}>Hủy</Text>
              </Pressable>
              <Pressable style={styles.confirmResetBtn} onPress={handleConfirmReset}>
                <Text style={styles.confirmResetText}>Xác nhận Reset</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
    maxWidth: 900,
    alignSelf: 'center',
  },
  header: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
    backgroundColor: AppTheme.surface,
    borderWidth: 1,
    borderColor: AppTheme.pinkBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeft: {
    flex: 1,
    gap: 2,
  },
  headerKicker: {
    fontSize: 11,
    fontWeight: '800',
    color: AppTheme.pinkDark,
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  headerDate: {
    fontSize: 12,
    color: AppTheme.textSecondary,
    textTransform: 'capitalize',
  },
  resetBtn: {
    backgroundColor: AppTheme.dangerLight,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  resetBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: AppTheme.danger,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 104,
    gap: 12,
  },
  summaryCard: {
    backgroundColor: AppTheme.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: AppTheme.pinkBorder,
    padding: 16,
    gap: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: AppTheme.textSecondary,
  },
  grandTotalValue: {
    fontSize: 28,
    fontWeight: '800',
    color: AppTheme.primaryDark,
    marginTop: 2,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: AppTheme.successLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: AppTheme.success,
  },
  liveText: {
    fontSize: 12,
    fontWeight: '800',
    color: AppTheme.success,
  },
  splitRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  statBoxPaid: {
    backgroundColor: AppTheme.primaryLight,
  },
  statBoxUnpaid: {
    backgroundColor: AppTheme.pinkLight,
  },
  statBoxTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: AppTheme.textSecondary,
  },
  statBoxAmountPaid: {
    fontSize: 17,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  statBoxAmountUnpaid: {
    fontSize: 17,
    fontWeight: '800',
    color: AppTheme.pinkDark,
  },
  filterList: {
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: AppTheme.surface,
    borderWidth: 1,
    borderColor: AppTheme.border,
  },
  filterPillActive: {
    backgroundColor: AppTheme.primary,
    borderColor: AppTheme.primary,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: AppTheme.textSecondary,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  emptyWrap: {
    backgroundColor: AppTheme.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: AppTheme.border,
    alignItems: 'center',
    padding: 28,
    gap: 10,
    marginTop: 6,
  },
  emptyEmoji: {
    fontSize: 42,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: AppTheme.text,
  },
  emptySub: {
    fontSize: 13,
    color: AppTheme.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  primaryBtn: {
    backgroundColor: AppTheme.primary,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  secondaryBtn: {
    backgroundColor: AppTheme.pinkLight,
    borderWidth: 1,
    borderColor: AppTheme.pinkBorder,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
  },
  secondaryBtnText: {
    color: AppTheme.pinkDark,
    fontWeight: '800',
    fontSize: 13,
  },
  sectionBlock: {
    gap: 10,
  },
  openSeatCard: {
    backgroundColor: AppTheme.surface,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: AppTheme.pink,
    padding: 14,
    gap: 10,
  },
  orderCard: {
    backgroundColor: AppTheme.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: AppTheme.border,
    padding: 14,
    gap: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardTitleWrap: {
    flex: 1,
    gap: 2,
  },
  seatHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  orderSeatTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: AppTheme.text,
  },
  timeMeta: {
    fontSize: 12,
    color: AppTheme.textSecondary,
    fontWeight: '600',
  },
  statusToggle: {
    borderRadius: 14,
  },
  paidBadge: {
    backgroundColor: AppTheme.successLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  paidBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: AppTheme.success,
  },
  unpaidBadge: {
    backgroundColor: AppTheme.pinkLight,
    borderWidth: 1,
    borderColor: AppTheme.pinkBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  unpaidBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: AppTheme.pinkDark,
  },
  itemsBox: {
    backgroundColor: AppTheme.background,
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  itemLeft: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    fontSize: 13,
    fontWeight: '700',
    color: AppTheme.text,
  },
  itemUnit: {
    fontSize: 11,
    color: AppTheme.textSecondary,
  },
  itemTotal: {
    fontSize: 13,
    fontWeight: '800',
    color: AppTheme.text,
  },
  orderTotalRow: {
    borderTopWidth: 1,
    borderTopColor: AppTheme.border,
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderTotalLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: AppTheme.text,
  },
  orderTotalValue: {
    fontSize: 16,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  orderNoteLine: {
    fontSize: 12,
    color: AppTheme.pinkDark,
    fontStyle: 'italic',
    paddingTop: 2,
  },
  openSeatActions: {
    flexDirection: 'row',
    gap: 8,
  },
  editOrderBtn: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: AppTheme.primaryLight,
    borderWidth: 1,
    borderColor: AppTheme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editOrderBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  seatActionUnpaid: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: AppTheme.pinkLight,
    borderWidth: 1,
    borderColor: AppTheme.pink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatActionUnpaidText: {
    fontSize: 12,
    fontWeight: '800',
    color: AppTheme.pinkDark,
  },
  seatActionPaid: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: AppTheme.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatActionPaidText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  savedOrderFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  seatedPill: {
    backgroundColor: AppTheme.primaryLight,
    borderWidth: 1,
    borderColor: AppTheme.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  seatedPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  footerBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  releaseBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: AppTheme.pinkLight,
    borderWidth: 1,
    borderColor: AppTheme.pinkBorder,
  },
  releaseBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: AppTheme.pinkDark,
  },
  tapHint: {
    flex: 1,
    fontSize: 11,
    color: AppTheme.textMuted,
    fontStyle: 'italic',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(36, 48, 30, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  editModal: {
    width: '100%',
    maxWidth: 540,
    maxHeight: '90%',
    backgroundColor: AppTheme.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: AppTheme.pinkBorder,
    padding: 18,
    gap: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  editModalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  editModalKicker: {
    fontSize: 11,
    fontWeight: '800',
    color: AppTheme.pinkDark,
  },
  editModalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: AppTheme.pinkLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: AppTheme.pinkDark,
  },
  editModalScroll: {
    maxHeight: 460,
  },
  editModalScrollContent: {
    gap: 12,
    paddingBottom: 6,
  },
  editFieldGroup: {
    gap: 4,
  },
  editFieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: AppTheme.textSecondary,
  },
  editInput: {
    backgroundColor: AppTheme.background,
    borderWidth: 1,
    borderColor: AppTheme.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: AppTheme.text,
  },
  editSection: {
    gap: 8,
  },
  editSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: AppTheme.text,
  },
  emptyEditText: {
    fontSize: 12,
    color: AppTheme.textMuted,
    fontStyle: 'italic',
  },
  editItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: AppTheme.background,
    borderWidth: 1,
    borderColor: AppTheme.border,
    borderRadius: 10,
    padding: 8,
  },
  editItemInfo: {
    flex: 1,
    gap: 2,
  },
  editItemName: {
    fontSize: 13,
    fontWeight: '700',
    color: AppTheme.text,
  },
  editItemPrice: {
    fontSize: 11,
    color: AppTheme.primaryDark,
    fontWeight: '700',
  },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  qtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: AppTheme.surface,
    borderWidth: 1,
    borderColor: AppTheme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: AppTheme.text,
  },
  qtyValue: {
    fontSize: 13,
    fontWeight: '800',
    color: AppTheme.text,
    minWidth: 16,
    textAlign: 'center',
  },
  menuPickList: {
    maxHeight: 190,
  },
  menuPickContent: {
    gap: 6,
  },
  menuPickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: AppTheme.surfaceMuted,
  },
  menuPickInfo: {
    flex: 1,
  },
  menuPickName: {
    fontSize: 13,
    fontWeight: '700',
    color: AppTheme.text,
  },
  menuPickPrice: {
    fontSize: 11,
    fontWeight: '700',
    color: AppTheme.primaryDark,
  },
  menuPickAddBtn: {
    backgroundColor: AppTheme.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  menuPickAddText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  editSummaryCard: {
    backgroundColor: AppTheme.primaryLight,
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  summaryRowInline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  restoreSumLink: {
    fontSize: 11,
    fontWeight: '700',
    color: AppTheme.pinkDark,
    marginTop: 2,
  },
  priceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppTheme.surface,
    borderWidth: 1,
    borderColor: AppTheme.primary,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 38,
    minWidth: 120,
  },
  priceBoxInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: AppTheme.text,
    textAlign: 'right',
    paddingRight: 4,
  },
  currencySuffix: {
    fontSize: 13,
    fontWeight: '700',
    color: AppTheme.textSecondary,
  },
  saveEditBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: AppTheme.primaryDark,
    alignItems: 'center',
  },
  saveEditBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  resetModal: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: AppTheme.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: AppTheme.pinkBorder,
    padding: 20,
    gap: 12,
  },
  resetModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: AppTheme.danger,
  },
  resetModalDesc: {
    fontSize: 13,
    color: AppTheme.textSecondary,
    lineHeight: 20,
  },
  resetModalBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: AppTheme.surfaceMuted,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: AppTheme.textSecondary,
  },
  confirmResetBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: AppTheme.danger,
    alignItems: 'center',
  },
  confirmResetText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});

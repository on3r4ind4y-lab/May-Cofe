import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FloralCornerPattern, FloralDivider } from '@/components/FloralDecoration';
import { AppTheme } from '@/constants/Theme';
import { useOrder } from '@/context/OrderContext';
import { formatVND } from '@/data/mockMenu';
import { formatSeatDuration, getSeatItemCount, getSeatTotal } from '@/data/mockSeats';
import { Seat, SelectedOptions } from '@/types/order';

type SeatFilter = 'all' | 'occupied' | 'available' | 'ban' | 'outdoor' | 'takeaway';

const FILTER_CHIPS: { id: SeatFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả (40)' },
  { id: 'occupied', label: 'Đang dùng' },
  { id: 'available', label: 'Sẵn sàng' },
  { id: 'ban', label: 'Bàn' },
  { id: 'outdoor', label: 'Sân & Võng' },
  { id: 'takeaway', label: 'Mang về' },
];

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

export default function SeatsScreen() {
  const { width } = useWindowDimensions();
  const {
    seats,
    activeSeatId,
    occupiedSeatsCount,
    seatsEstimatedTotal,
    setActiveSeatId,
    renameSeat,
    resetSeatName,
    updateSeatItemQuantity,
    removeSeatItem,
    setSeatPaymentStatus,
    releaseSeat,
    cancelSeatOrder,
  } = useOrder();

  const [filter, setFilter] = useState<SeatFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeatId, setSelectedSeatId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<Seat | null>(null);
  const [renameText, setRenameText] = useState('');
  const [detailNameInput, setDetailNameInput] = useState('');
  const [resetNameOnCheckout, setResetNameOnCheckout] = useState(false);

  const numColumns = width >= 980 ? 5 : width >= 680 ? 4 : 3;

  const selectedSeat = useMemo(
    () => seats.find((s) => s.id === selectedSeatId) ?? null,
    [seats, selectedSeatId]
  );

  const filteredSeats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return seats.filter((seat) => {
      const isOccupied = seat.items.length > 0;
      if (filter === 'occupied' && !isOccupied) return false;
      if (filter === 'available' && isOccupied) return false;
      if (filter === 'ban' && seat.zone !== 'ban') return false;
      if (filter === 'outdoor' && seat.zone !== 'san' && seat.zone !== 'vong') return false;
      if (filter === 'takeaway' && seat.zone !== 'takeaway') return false;

      if (!q) return true;
      return (
        seat.name.toLowerCase().includes(q) ||
        seat.defaultName.toLowerCase().includes(q) ||
        `chỗ ${seat.seatNumber}`.includes(q)
      );
    });
  }, [filter, searchQuery, seats]);

  const openSeatDetail = (seat: Seat) => {
    setSelectedSeatId(seat.id);
    setDetailNameInput(seat.name);
  };

  const openQuickRename = (seat: Seat) => {
    setRenameTarget(seat);
    setRenameText(seat.name);
  };

  const handleSaveQuickRename = () => {
    if (!renameTarget) return;
    renameSeat(renameTarget.id, renameText);
    if (selectedSeatId === renameTarget.id) {
      setDetailNameInput(renameText.trim() || renameTarget.defaultName);
    }
    setRenameTarget(null);
  };

  const handleSaveDetailName = () => {
    if (!selectedSeat) return;
    renameSeat(selectedSeat.id, detailNameInput);
  };

  const handleStartOrderForSeat = (seat: Seat) => {
    if (detailNameInput.trim() && detailNameInput.trim() !== seat.name) {
      renameSeat(seat.id, detailNameInput);
    }
    setActiveSeatId(seat.id);
    setSelectedSeatId(null);
    router.push('/(tabs)');
  };

  const handleReleaseSeat = () => {
    if (!selectedSeat) return;
    releaseSeat(selectedSeat.id, resetNameOnCheckout);
    setSelectedSeatId(null);
  };

  const handleCancelSeatOrder = () => {
    if (!selectedSeat) return;
    cancelSeatOrder(selectedSeat.id, resetNameOnCheckout);
    setSelectedSeatId(null);
  };

  const selectedSeatTotal = selectedSeat ? getSeatTotal(selectedSeat) : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        {/* Header Summary */}
        <View style={styles.summaryCard}>
          <FloralCornerPattern />
          <View style={styles.summaryTop}>
            <View>
              <Text style={styles.summaryKicker}>🌸 SƠ ĐỒ CHỖ NGỒI</Text>
              <Text style={styles.summaryTitle}>Quản lý 40 chỗ ngồi</Text>
            </View>
            <View style={styles.activeBadge}>
              <Text style={styles.activeBadgeText}>Đang dùng {occupiedSeatsCount}/40</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statPill}>
              <Text style={styles.statLabel}>Tạm tính</Text>
              <Text style={styles.statValue}>{formatVND(seatsEstimatedTotal)}</Text>
            </View>
            <View style={[styles.statPill, styles.statPillPink]}>
              <Text style={styles.statLabel}>Còn trống</Text>
              <Text style={[styles.statValue, { color: AppTheme.pinkDark }]}>
                {40 - occupiedSeatsCount} chỗ
              </Text>
            </View>
          </View>
        </View>

        {/* Search */}
        <View style={styles.searchWrap}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm tên khách, số bàn, võng, sân..."
            placeholderTextColor={AppTheme.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
              <Text style={styles.clearSearch}>✕</Text>
            </Pressable>
          )}
        </View>

        {/* Filter Chips */}
        <View style={styles.filterWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterList}>
            {FILTER_CHIPS.map((chip) => {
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
        </View>

        <View style={styles.dividerPad}>
          <FloralDivider label={`${filteredSeats.length} chỗ hiển thị`} />
        </View>

        {/* 40 Seats Grid */}
        <FlatList
          key={`seats-${numColumns}`}
          data={filteredSeats}
          numColumns={numColumns}
          keyExtractor={(item) => item.id}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyEmoji}>🪑</Text>
              <Text style={styles.emptyTitle}>Không tìm thấy chỗ phù hợp</Text>
              <Text style={styles.emptySub}>Thử xóa từ khóa tìm kiếm hoặc chọn bộ lọc Tất cả.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const isOccupied = item.items.length > 0;
            const total = getSeatTotal(item);
            const itemCount = getSeatItemCount(item);
            const isActiveForOrder = activeSeatId === item.id;
            const isRenamed = item.name !== item.defaultName;

            return (
              <Pressable
                onPress={() => openSeatDetail(item)}
                style={({ pressed }) => [
                  styles.seatCard,
                  isOccupied && styles.seatCardOccupied,
                  isActiveForOrder && styles.seatCardSelected,
                  pressed && styles.seatCardPressed,
                ]}>
                <View style={styles.seatCardHeader}>
                  <Text
                    style={[styles.seatName, isOccupied && styles.seatNameOccupied]}
                    numberOfLines={2}>
                    {item.name}
                  </Text>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      openQuickRename(item);
                    }}
                    hitSlop={6}
                    style={[styles.editIconBtn, isOccupied && styles.editIconBtnOccupied]}>
                    <Text style={styles.editIconText}>✏️</Text>
                  </Pressable>
                </View>

                {isRenamed && (
                  <Text
                    style={[styles.seatOrigin, isOccupied && styles.seatOriginOccupied]}
                    numberOfLines={1}>
                    {item.defaultName}
                  </Text>
                )}

                <View style={[styles.seatDivider, isOccupied && styles.seatDividerOccupied]} />

                {isOccupied ? (
                  <View style={styles.occupiedInfo}>
                    <Text style={styles.occupiedMeta} numberOfLines={1}>
                      🕒 {formatSeatDuration(item.openedAt)} •{' '}
                      {item.paymentStatus === 'paid' ? '✓ Đã TT' : '⏳ Chưa TT'}
                    </Text>
                    <Text style={styles.occupiedTotal} numberOfLines={1}>
                      {formatVND(total)} ({itemCount})
                    </Text>
                  </View>
                ) : (
                  <View style={styles.availableInfo}>
                    <Text style={styles.availableText}>Sẵn sàng</Text>
                    {isActiveForOrder && <Text style={styles.orderingTag}>Đang chọn</Text>}
                  </View>
                )}
              </Pressable>
            );
          }}
        />
      </View>

      {/* Quick Rename Modal */}
      <Modal
        visible={renameTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setRenameTarget(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.renameModal}>
            <Text style={styles.modalTitle}>Đổi tên chỗ / tên khách</Text>
            {renameTarget && (
              <Text style={styles.modalSub}>
                Chỗ số #{renameTarget.seatNumber} • Tên gốc: {renameTarget.defaultName}
              </Text>
            )}
            <TextInput
              style={styles.modalInput}
              placeholder="Ví dụ: Chị Lan, Anh Minh, Bàn 1..."
              placeholderTextColor={AppTheme.textMuted}
              value={renameText}
              onChangeText={setRenameText}
              autoFocus
              onSubmitEditing={handleSaveQuickRename}
            />
            {renameTarget && renameTarget.name !== renameTarget.defaultName && (
              <Pressable
                onPress={() => setRenameText(renameTarget.defaultName)}
                style={styles.resetChip}>
                <Text style={styles.resetChipText}>
                  ↺ Khôi phục tên gốc ({renameTarget.defaultName})
                </Text>
              </Pressable>
            )}
            <View style={styles.modalBtnRow}>
              <Pressable style={styles.modalCancelBtn} onPress={() => setRenameTarget(null)}>
                <Text style={styles.modalCancelText}>Hủy</Text>
              </Pressable>
              <Pressable style={styles.modalSaveBtn} onPress={handleSaveQuickRename}>
                <Text style={styles.modalSaveText}>Lưu tên</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Seat Detail & Order Modal */}
      <Modal
        visible={selectedSeat !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedSeatId(null)}>
        <View style={styles.modalBackdrop}>
          {selectedSeat && (
            <View style={styles.detailModal}>
              <FloralCornerPattern />
              <View style={styles.detailHeader}>
                <View style={styles.detailTitleWrap}>
                  <Text style={styles.detailKicker}>
                    Chỗ #{selectedSeat.seatNumber} • {selectedSeat.defaultName}
                  </Text>
                  <Text style={styles.detailTitle}>{selectedSeat.name}</Text>
                </View>
                <Pressable onPress={() => setSelectedSeatId(null)} style={styles.closeBtn}>
                  <Text style={styles.closeBtnText}>✕</Text>
                </Pressable>
              </View>

              {/* Inline Customer / Seat Name Editor */}
              <View style={styles.renameBox}>
                <Text style={styles.renameLabel}>Tên khách / ghi nhớ chỗ ngồi</Text>
                <View style={styles.renameInputRow}>
                  <TextInput
                    style={styles.renameInlineInput}
                    value={detailNameInput}
                    onChangeText={setDetailNameInput}
                    placeholder="Nhập tên khách để nhớ chỗ..."
                    placeholderTextColor={AppTheme.textMuted}
                  />
                  <Pressable style={styles.renameSaveSmall} onPress={handleSaveDetailName}>
                    <Text style={styles.renameSaveSmallText}>Lưu tên</Text>
                  </Pressable>
                </View>
                {selectedSeat.name !== selectedSeat.defaultName && (
                  <Pressable
                    onPress={() => {
                      resetSeatName(selectedSeat.id);
                      setDetailNameInput(selectedSeat.defaultName);
                    }}>
                    <Text style={styles.restoreLink}>
                      ↺ Đặt lại tên gốc ({selectedSeat.defaultName})
                    </Text>
                  </Pressable>
                )}
              </View>

              {/* Order button - jumps to full menu locked to this seat */}
              <Pressable
                style={styles.orderNowBtn}
                onPress={() => handleStartOrderForSeat(selectedSeat)}>
                <Text style={styles.orderNowText}>
                  🍽️ {selectedSeat.items.length > 0 ? 'Order thêm món từ thực đơn' : 'Order món cho chỗ này'}
                </Text>
              </Pressable>

              {/* Seat Items List */}
              <ScrollView style={styles.itemsScroll} showsVerticalScrollIndicator={false}>
                {selectedSeat.items.length === 0 ? (
                  <View style={styles.seatEmptyItems}>
                    <Text style={styles.seatEmptyText}>
                      Chỗ này chưa có món. Bấm nút ở trên để chọn món từ thực đơn nhé!
                    </Text>
                  </View>
                ) : (
                  <View style={styles.seatItemsList}>
                    {selectedSeat.items.map((item) => {
                      const optSummary = formatOptionsSummary(item.selectedOptions);
                      return (
                        <View key={item.id} style={styles.seatItemRow}>
                          <Image source={{ uri: item.product.image_url }} style={styles.seatItemImg} />
                          <View style={styles.seatItemBody}>
                            <Text style={styles.seatItemName}>{item.product.name}</Text>
                            {!!optSummary && <Text style={styles.seatItemOpts}>{optSummary}</Text>}
                            {!!item.note && <Text style={styles.seatItemNote}>📝 {item.note}</Text>}
                            <Text style={styles.seatItemPrice}>
                              {formatVND(item.unitPrice * item.quantity)}
                            </Text>
                          </View>
                          <View style={styles.qtyBox}>
                            <Pressable
                              style={styles.qtyBtn}
                              onPress={() => updateSeatItemQuantity(selectedSeat.id, item.id, -1)}>
                              <Text style={styles.qtyBtnText}>−</Text>
                            </Pressable>
                            <Text style={styles.qtyValue}>{item.quantity}</Text>
                            <Pressable
                              style={styles.qtyBtn}
                              onPress={() => updateSeatItemQuantity(selectedSeat.id, item.id, 1)}>
                              <Text style={styles.qtyBtnText}>+</Text>
                            </Pressable>
                            <Pressable
                              onPress={() => removeSeatItem(selectedSeat.id, item.id)}
                              hitSlop={6}>
                              <Text style={styles.removeItemText}>🗑️</Text>
                            </Pressable>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </ScrollView>

              {/* Save Status & Manual Release Footer */}
              {selectedSeat.items.length > 0 && (
                <View style={styles.checkoutBox}>
                  {!!selectedSeat.note && (
                    <Text style={styles.seatNoteText}>📝 Ghi chú: {selectedSeat.note}</Text>
                  )}
                  <View style={styles.seatTotalSummary}>
                    <Text style={styles.seatTotalSummaryLabel}>Tổng cộng chỗ này</Text>
                    <Text style={styles.seatTotalSummaryValue}>
                      {formatVND(selectedSeatTotal)}
                    </Text>
                  </View>

                  <View style={styles.payStatusRow}>
                    <Pressable
                      onPress={() => setSeatPaymentStatus(selectedSeat.id, 'unpaid')}
                      style={[
                        styles.statusPill,
                        (selectedSeat.paymentStatus ?? 'unpaid') === 'unpaid' &&
                          styles.statusPillUnpaidActive,
                      ]}>
                      <Text
                        style={[
                          styles.statusPillText,
                          (selectedSeat.paymentStatus ?? 'unpaid') === 'unpaid' &&
                            styles.statusPillTextUnpaidActive,
                        ]}>
                        ⏳ Chưa thanh toán
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setSeatPaymentStatus(selectedSeat.id, 'paid')}
                      style={[
                        styles.statusPill,
                        selectedSeat.paymentStatus === 'paid' && styles.statusPillPaidActive,
                      ]}>
                      <Text
                        style={[
                          styles.statusPillText,
                          selectedSeat.paymentStatus === 'paid' && styles.statusPillTextPaidActive,
                        ]}>
                        ✓ Đã thanh toán
                      </Text>
                    </Pressable>
                  </View>

                  {selectedSeat.name !== selectedSeat.defaultName && (
                    <View style={styles.resetToggleRow}>
                      <Text style={styles.resetToggleLabel}>
                        Trả về tên gốc ({selectedSeat.defaultName}) khi khách rời quán
                      </Text>
                      <Switch
                        value={resetNameOnCheckout}
                        onValueChange={setResetNameOnCheckout}
                        trackColor={{ false: AppTheme.border, true: AppTheme.primary }}
                        thumbColor="#FFFFFF"
                      />
                    </View>
                  )}

                  <View style={styles.checkoutActions}>
                    <Pressable style={styles.clearSeatBtn} onPress={handleCancelSeatOrder}>
                      <Text style={styles.clearSeatText}>Hủy đơn</Text>
                    </Pressable>
                    <Pressable style={styles.checkoutBtn} onPress={handleReleaseSeat}>
                      <Text style={styles.checkoutBtnText}>🪑 Khách về / Trả bàn</Text>
                    </Pressable>
                  </View>
                </View>
              )}
            </View>
          )}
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
    maxWidth: 1100,
    alignSelf: 'center',
  },
  summaryCard: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 10,
    padding: 14,
    borderRadius: 20,
    backgroundColor: AppTheme.surface,
    borderWidth: 1,
    borderColor: AppTheme.pinkBorder,
    overflow: 'hidden',
    gap: 10,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  summaryKicker: {
    fontSize: 11,
    fontWeight: '800',
    color: AppTheme.pinkDark,
    letterSpacing: 0.4,
  },
  summaryTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  activeBadge: {
    backgroundColor: AppTheme.pinkLight,
    borderWidth: 1,
    borderColor: AppTheme.pinkBorder,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  activeBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: AppTheme.pinkDark,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statPill: {
    flex: 1,
    backgroundColor: AppTheme.primaryLight,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statPillPink: {
    backgroundColor: AppTheme.pinkLight,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: AppTheme.textSecondary,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  searchWrap: {
    marginHorizontal: 16,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppTheme.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: AppTheme.border,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchIcon: {
    fontSize: 14,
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
  filterWrap: {
    marginBottom: 6,
  },
  filterList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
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
  dividerPad: {
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 104,
    gap: 10,
  },
  gridRow: {
    gap: 10,
  },
  seatCard: {
    flex: 1,
    minHeight: 104,
    backgroundColor: AppTheme.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: AppTheme.border,
    padding: 10,
    justifyContent: 'space-between',
  },
  seatCardOccupied: {
    backgroundColor: AppTheme.primary,
    borderColor: AppTheme.primaryDark,
  },
  seatCardSelected: {
    borderWidth: 2,
    borderColor: AppTheme.pink,
  },
  seatCardPressed: {
    transform: [{ scale: 0.98 }],
  },
  seatCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 4,
  },
  seatName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    color: AppTheme.text,
  },
  seatNameOccupied: {
    color: '#FFFFFF',
  },
  editIconBtn: {
    padding: 2,
    borderRadius: 6,
    backgroundColor: AppTheme.pinkLight,
  },
  editIconBtnOccupied: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  editIconText: {
    fontSize: 11,
  },
  seatOrigin: {
    fontSize: 10,
    color: AppTheme.textMuted,
    fontWeight: '600',
    marginTop: 2,
  },
  seatOriginOccupied: {
    color: 'rgba(255,255,255,0.8)',
  },
  seatDivider: {
    height: 1,
    backgroundColor: AppTheme.surfaceMuted,
    marginVertical: 6,
  },
  seatDividerOccupied: {
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  occupiedInfo: {
    gap: 3,
  },
  occupiedMeta: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.92)',
    fontWeight: '600',
  },
  occupiedTotal: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  availableInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  availableText: {
    fontSize: 12,
    color: AppTheme.textSecondary,
    fontWeight: '600',
  },
  orderingTag: {
    fontSize: 10,
    fontWeight: '800',
    color: AppTheme.pinkDark,
    backgroundColor: AppTheme.pinkLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 8,
  },
  emptyEmoji: {
    fontSize: 34,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: AppTheme.text,
  },
  emptySub: {
    fontSize: 13,
    color: AppTheme.textSecondary,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(36, 48, 30, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  renameModal: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: AppTheme.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: AppTheme.pinkBorder,
    padding: 18,
    gap: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: AppTheme.text,
  },
  modalSub: {
    fontSize: 12,
    color: AppTheme.textSecondary,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: AppTheme.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: AppTheme.text,
    backgroundColor: AppTheme.background,
  },
  resetChip: {
    alignSelf: 'flex-start',
    backgroundColor: AppTheme.pinkLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  resetChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: AppTheme.pinkDark,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: AppTheme.surfaceMuted,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: AppTheme.textSecondary,
  },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: AppTheme.primary,
    alignItems: 'center',
  },
  modalSaveText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  detailModal: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '88%',
    backgroundColor: AppTheme.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: AppTheme.pinkBorder,
    padding: 18,
    gap: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  detailTitleWrap: {
    flex: 1,
    gap: 2,
  },
  detailKicker: {
    fontSize: 11,
    fontWeight: '700',
    color: AppTheme.pinkDark,
  },
  detailTitle: {
    fontSize: 20,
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
  renameBox: {
    backgroundColor: AppTheme.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: AppTheme.border,
    padding: 10,
    gap: 8,
  },
  renameLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: AppTheme.textSecondary,
  },
  renameInputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  renameInlineInput: {
    flex: 1,
    backgroundColor: AppTheme.surface,
    borderWidth: 1,
    borderColor: AppTheme.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: AppTheme.text,
  },
  renameSaveSmall: {
    backgroundColor: AppTheme.pink,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  renameSaveSmallText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  restoreLink: {
    fontSize: 12,
    fontWeight: '700',
    color: AppTheme.pinkDark,
  },
  orderNowBtn: {
    backgroundColor: AppTheme.primary,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  orderNowText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  itemsScroll: {
    maxHeight: 260,
  },
  seatEmptyItems: {
    paddingVertical: 24,
    alignItems: 'center',
    backgroundColor: AppTheme.surfaceMuted,
    borderRadius: 14,
    paddingHorizontal: 16,
  },
  seatEmptyText: {
    fontSize: 13,
    color: AppTheme.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  seatItemsList: {
    gap: 8,
  },
  seatItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: AppTheme.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AppTheme.border,
    padding: 8,
  },
  seatItemImg: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: AppTheme.surfaceMuted,
  },
  seatItemBody: {
    flex: 1,
    gap: 2,
  },
  seatItemName: {
    fontSize: 13,
    fontWeight: '700',
    color: AppTheme.text,
  },
  seatItemOpts: {
    fontSize: 11,
    color: AppTheme.textSecondary,
  },
  seatItemNote: {
    fontSize: 11,
    color: AppTheme.pinkDark,
    fontStyle: 'italic',
  },
  seatItemPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: AppTheme.primaryDark,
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
  removeItemText: {
    fontSize: 14,
    marginLeft: 2,
  },
  checkoutBox: {
    borderTopWidth: 1,
    borderTopColor: AppTheme.border,
    paddingTop: 10,
    gap: 10,
  },
  seatNoteText: {
    fontSize: 12,
    color: AppTheme.pinkDark,
    fontStyle: 'italic',
  },
  payStatusRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statusPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.background,
    alignItems: 'center',
  },
  statusPillUnpaidActive: {
    backgroundColor: AppTheme.pinkLight,
    borderColor: AppTheme.pink,
  },
  statusPillPaidActive: {
    backgroundColor: AppTheme.successLight,
    borderColor: AppTheme.success,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: AppTheme.textSecondary,
  },
  statusPillTextUnpaidActive: {
    color: AppTheme.pinkDark,
    fontWeight: '800',
  },
  statusPillTextPaidActive: {
    color: AppTheme.success,
    fontWeight: '800',
  },
  seatTotalSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  seatTotalSummaryLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: AppTheme.textSecondary,
  },
  seatTotalSummaryValue: {
    fontSize: 18,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  resetToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  resetToggleLabel: {
    flex: 1,
    fontSize: 12,
    color: AppTheme.textSecondary,
    fontWeight: '600',
  },
  checkoutActions: {
    flexDirection: 'row',
    gap: 8,
  },
  clearSeatBtn: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: AppTheme.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearSeatText: {
    fontSize: 12,
    fontWeight: '800',
    color: AppTheme.danger,
  },
  unpaidBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: AppTheme.pinkLight,
    borderWidth: 1,
    borderColor: AppTheme.pink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unpaidBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: AppTheme.pinkDark,
  },
  checkoutBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: AppTheme.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkoutBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});

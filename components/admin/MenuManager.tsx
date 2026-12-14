import React, { useMemo, useState } from 'react';
import {
  Alert,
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

import { AppTheme } from '@/constants/Theme';
import { ProductInput, useOrder } from '@/context/OrderContext';
import { CATEGORIES, formatVND } from '@/data/mockMenu';
import { Product } from '@/types/order';

const EDIT_CATEGORIES = CATEGORIES.filter((c) => c.id !== 'all');

const EMPTY_FORM: ProductInput = {
  name: '',
  category_id: 'tea',
  base_price: 25000,
  image_url: '',
  description: '',
  badge: '',
  is_available: true,
};

export function MenuManager() {
  const { width } = useWindowDimensions();
  const isMobile = width < 640;
  const { products, toggleProductAvailability, addProduct, updateProduct, deleteProduct } =
    useOrder();

  const [search, setSearch] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductInput>(EMPTY_FORM);
  const [priceText, setPriceText] = useState('39000');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
    );
  }, [products, search]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setPriceText('39000');
    setModalVisible(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      category_id: product.category_id,
      base_price: product.base_price,
      image_url: product.image_url,
      description: product.description,
      badge: product.badge ?? '',
      is_available: product.is_available,
    });
    setPriceText(String(product.base_price));
    setModalVisible(true);
  };

  const handleSave = () => {
    const parsedPrice = parseInt(priceText.replace(/\D/g, ''), 10) || 0;
    if (!form.name.trim() || parsedPrice <= 0) {
      if (Platform.OS === 'web') {
        window.alert('Vui lòng nhập tên món và giá hợp lệ (> 0).');
      } else {
        Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên món và giá hợp lệ (> 0).');
      }
      return;
    }

    const payload: ProductInput = {
      ...form,
      base_price: parsedPrice,
    };

    if (editingId) {
      updateProduct(editingId, payload);
    } else {
      addProduct(payload);
    }
    setModalVisible(false);
  };

  const handleDelete = (product: Product) => {
    if (Platform.OS === 'web') {
      if (window.confirm(`Xóa món "${product.name}" khỏi thực đơn?`)) {
        deleteProduct(product.id);
      }
    } else {
      Alert.alert('Xác nhận xóa', `Xóa món "${product.name}" khỏi thực đơn?`, [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Xóa', style: 'destructive', onPress: () => deleteProduct(product.id) },
      ]);
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={[styles.topBar, isMobile && styles.topBarMobile]}>
        <TextInput
          style={[styles.searchInput, isMobile && styles.searchInputMobile]}
          placeholder="Tìm món cần chỉnh sửa hoặc bật/tắt hết hàng..."
          placeholderTextColor={AppTheme.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        <Pressable
          style={({ pressed }) => [
            styles.addBtn,
            isMobile && styles.addBtnMobile,
            pressed && styles.btnPressed,
          ]}
          onPress={openCreateModal}>
          <Text style={styles.addBtnText}>+ Thêm món mới</Text>
        </Pressable>
      </View>

      {/* Product List */}
      <View style={styles.list}>
        {filtered.map((product) => {
          const catName =
            CATEGORIES.find((c) => c.id === product.category_id)?.name ?? product.category_id;

          return (
            <View key={product.id} style={styles.rowCard}>
              <Image source={{ uri: product.image_url }} style={styles.thumb} />

              <View style={[styles.info, isMobile && styles.infoMobile]}>
                <View style={styles.titleRow}>
                  <Text style={styles.name} numberOfLines={1}>
                    {product.name}
                  </Text>
                  <View
                    style={[
                      styles.stockPill,
                      {
                        backgroundColor: product.is_available
                          ? AppTheme.successLight
                          : AppTheme.dangerLight,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.stockPillText,
                        { color: product.is_available ? AppTheme.success : AppTheme.danger },
                      ]}>
                      {product.is_available ? 'Đang bán' : 'Hết hàng'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.meta} numberOfLines={1}>
                  {catName} • {formatVND(product.base_price)}
                </Text>
              </View>

              <View style={[styles.controls, isMobile && styles.controlsMobile]}>
                <View style={styles.switchWrap}>
                  <Text style={styles.switchLabel}>Còn hàng</Text>
                  <Switch
                    value={product.is_available}
                    onValueChange={() => toggleProductAvailability(product.id)}
                    trackColor={{ false: AppTheme.border, true: AppTheme.primary }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                <View style={styles.btnGroup}>
                  <Pressable
                    style={({ pressed }) => [styles.editBtn, pressed && styles.btnPressed]}
                    onPress={() => openEditModal(product)}>
                    <Text style={styles.editBtnText}>✏️ Sửa</Text>
                  </Pressable>
                  <Pressable
                    style={({ pressed }) => [styles.deleteBtn, pressed && styles.btnPressed]}
                    onPress={() => handleDelete(product)}>
                    <Text style={styles.deleteBtnText}>🗑️ Xóa</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        })}
      </View>

      {/* Add / Edit Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? 'Chỉnh sửa món' : 'Thêm món mới'}
              </Text>
              <Pressable onPress={() => setModalVisible(false)}>
                <Text style={styles.closeText}>✕</Text>
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalForm} showsVerticalScrollIndicator={false}>
              <View style={styles.field}>
                <Text style={styles.label}>Tên món *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ví dụ: Matcha Latte Kem Muối"
                  value={form.name}
                  onChangeText={(t) => setForm((f) => ({ ...f, name: t }))}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Danh mục</Text>
                <View style={styles.catRow}>
                  {EDIT_CATEGORIES.map((c) => {
                    const active = form.category_id === c.id;
                    return (
                      <Pressable
                        key={c.id}
                        onPress={() => setForm((f) => ({ ...f, category_id: c.id }))}
                        style={[styles.catChip, active && styles.catChipActive]}>
                        <Text style={[styles.catText, active && styles.catTextActive]}>
                          {c.icon} {c.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Giá gốc (VNĐ) *</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  placeholder="45000"
                  value={priceText}
                  onChangeText={setPriceText}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Nhãn nổi bật (tùy chọn)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="VD: Mới, Bán chạy"
                  value={form.badge}
                  onChangeText={(t) => setForm((f) => ({ ...f, badge: t }))}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>URL ảnh món (tùy chọn)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="https://images.unsplash.com/..."
                  value={form.image_url}
                  onChangeText={(t) => setForm((f) => ({ ...f, image_url: t }))}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Mô tả ngắn</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  multiline
                  placeholder="Mô tả hương vị món..."
                  value={form.description}
                  onChangeText={(t) => setForm((f) => ({ ...f, description: t }))}
                />
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelBtnText}>Hủy</Text>
              </Pressable>
              <Pressable style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveBtnText}>
                  {editingId ? 'Lưu thay đổi' : 'Thêm vào thực đơn'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  topBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  topBarMobile: {
    flexDirection: 'column',
  },
  searchInput: {
    flex: 1,
    minWidth: 220,
    backgroundColor: AppTheme.surface,
    borderWidth: 1,
    borderColor: AppTheme.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    fontSize: 14,
    color: AppTheme.text,
  },
  searchInputMobile: {
    flex: 0,
    minWidth: 0,
    width: '100%',
  },
  addBtn: {
    backgroundColor: AppTheme.primary,
    borderWidth: 1.5,
    borderColor: AppTheme.primaryDark,
    paddingHorizontal: 18,
    height: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#1E3A14',
    shadowOpacity: 0.18,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 4,
  },
  addBtnMobile: {
    width: '100%',
  },
  btnPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  list: {
    gap: 10,
  },
  rowCard: {
    backgroundColor: AppTheme.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: AppTheme.border,
    padding: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: AppTheme.surfaceMuted,
  },
  info: {
    flex: 1,
    minWidth: 180,
    gap: 4,
  },
  infoMobile: {
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: AppTheme.text,
  },
  stockPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  stockPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  meta: {
    fontSize: 13,
    color: AppTheme.textSecondary,
    fontWeight: '600',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  controlsMobile: {
    width: '100%',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: AppTheme.border,
  },
  switchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  switchLabel: {
    fontSize: 12,
    color: AppTheme.textSecondary,
    fontWeight: '600',
  },
  btnGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  editBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#EAF5D6',
    borderWidth: 1.5,
    borderColor: AppTheme.primary,
    shadowColor: '#1E3A14',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 3,
    elevation: 2,
  },
  editBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  deleteBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#EF4444',
    shadowColor: '#991B1B',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 3,
    elevation: 2,
  },
  deleteBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#B91C1C',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '88%',
    backgroundColor: AppTheme.surface,
    borderRadius: 20,
    overflow: 'hidden',
  },
  modalHeader: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: AppTheme.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: AppTheme.text,
  },
  closeText: {
    fontSize: 18,
    color: AppTheme.textMuted,
    fontWeight: '700',
    padding: 4,
  },
  modalForm: {
    padding: 16,
    gap: 12,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: AppTheme.text,
  },
  input: {
    backgroundColor: AppTheme.background,
    borderWidth: 1,
    borderColor: AppTheme.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 14,
    color: AppTheme.text,
  },
  textArea: {
    height: 76,
    paddingTop: 10,
    textAlignVertical: 'top',
  },
  catRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.background,
  },
  catChipActive: {
    borderColor: AppTheme.primary,
    backgroundColor: AppTheme.primaryLight,
  },
  catText: {
    fontSize: 12,
    fontWeight: '600',
    color: AppTheme.text,
  },
  catTextActive: {
    color: AppTheme.primaryDark,
    fontWeight: '700',
  },
  modalActions: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: AppTheme.border,
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: AppTheme.surfaceMuted,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontWeight: '700',
    color: AppTheme.text,
  },
  saveBtn: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: AppTheme.primary,
    alignItems: 'center',
  },
  saveBtnText: {
    fontWeight: '800',
    color: '#FFFFFF',
  },
});

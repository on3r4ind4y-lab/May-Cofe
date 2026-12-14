import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { PRODUCTS, VOUCHERS } from '@/data/mockMenu';
import { createInitialSeats, getSeatItemsTotal, getSeatTotal } from '@/data/mockSeats';
import {
  CartItem,
  LoyaltyReward,
  Order,
  OrderItem,
  OrderStatus,
  OrderType,
  PaymentStatus,
  PointTransaction,
  Product,
  Seat,
  SelectedOptions,
  User,
  Voucher,
} from '@/types/order';

interface PlaceOrderPayload {
  orderType: OrderType;
  tableNumber?: string;
  seatLabel?: string;
  deliveryAddress?: string;
  customerPhone?: string;
  paymentStatus: PaymentStatus;
  orderNote?: string;
  overrideSubtotal?: number;
}

export interface ProductInput {
  name: string;
  category_id: string;
  base_price: number;
  image_url: string;
  description: string;
  badge?: string;
  is_available: boolean;
}

interface OrderContextValue {
  user: User;
  vouchers: Voucher[];
  pointHistory: PointTransaction[];
  products: Product[];
  cart: CartItem[];
  cartCount: number;
  subtotal: number;
  appliedVoucher: Voucher | null;
  discountAmount: number;
  totalAmount: number;
  orders: Order[];
  activeOrder: Order | null;
  kdsPendingCount: number;
  seats: Seat[];
  activeSeatId: string | null;
  activeSeat: Seat | null;
  occupiedSeatsCount: number;
  seatsEstimatedTotal: number;
  setActiveSeatId: (seatId: string | null) => void;
  renameSeat: (seatId: string, newName: string) => void;
  resetSeatName: (seatId: string) => void;
  addItemToSeat: (
    seatId: string,
    product: Product,
    quantity: number,
    selectedOptions: SelectedOptions,
    note?: string
  ) => void;
  updateSeatItemQuantity: (seatId: string, cartItemId: string, delta: number) => void;
  removeSeatItem: (seatId: string, cartItemId: string) => void;
  setSeatPaymentStatus: (seatId: string, paymentStatus: PaymentStatus) => void;
  releaseSeat: (seatId: string, resetName?: boolean) => void;
  cancelSeatOrder: (seatId: string, resetName?: boolean) => void;
  syncCartToSeat: (
    seatId: string,
    opts?: {
      paymentStatus?: PaymentStatus;
      note?: string;
      overrideSubtotal?: number;
      customerName?: string;
    }
  ) => void;
  updateSavedOrder: (
    orderId: string,
    updates: { items: OrderItem[]; note?: string; seatLabel?: string; overrideTotal?: number }
  ) => void;
  toggleOrderPaymentStatus: (orderId: string) => void;
  resetAllAppData: () => void;
  addToCart: (product: Product, quantity: number, selectedOptions: SelectedOptions, note?: string) => void;
  updateCartQuantity: (cartItemId: string, delta: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  applyVoucher: (code: string) => { ok: boolean; message: string };
  removeVoucher: () => void;
  redeemReward: (reward: LoyaltyReward) => { ok: boolean; message: string; voucher?: Voucher };
  placeOrder: (payload: PlaceOrderPayload) => Order;
  advanceOrderStatus: (orderId: string) => void;
  setOrderStatus: (orderId: string, status: OrderStatus) => void;
  simulateIncomingOrder: () => Order;
  toggleProductAvailability: (productId: string) => void;
  addProduct: (input: ProductInput) => void;
  updateProduct: (productId: string, updates: Partial<ProductInput>) => void;
  deleteProduct: (productId: string) => void;
}

const OrderContext = createContext<OrderContextValue | undefined>(undefined);

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  received: 'preparing',
  preparing: 'ready',
  ready: 'completed',
  completed: null,
};

const INITIAL_USER: User = {
  id: 'cust-vip-01',
  name: 'Khách hàng Thân thiết',
  phone: '0901 234 567',
  role: 'customer',
  points: 0,
};

export function calculateUnitPrice(product: Product, selectedOptions: SelectedOptions): number {
  const sizeExtra = selectedOptions.size?.extra_price ?? 0;
  const toppingsExtra = selectedOptions.toppings.reduce((sum, t) => sum + t.extra_price, 0);
  return product.base_price + sizeExtra + toppingsExtra;
}

function buildOptionSignature(productId: string, selectedOptions: SelectedOptions, note: string): string {
  const sizeId = selectedOptions.size?.id ?? 'none';
  const toppingIds = selectedOptions.toppings
    .map((t) => t.id)
    .sort()
    .join(',');
  const sugarId = selectedOptions.sugar?.id ?? 'none';
  const iceId = selectedOptions.ice?.id ?? 'none';
  return `${productId}|${sizeId}|${toppingIds}|${sugarId}|${iceId}|${note.trim()}`;
}

function mergeCartItems(
  prev: CartItem[],
  product: Product,
  quantity: number,
  selectedOptions: SelectedOptions,
  note = ''
): CartItem[] {
  const unitPrice = calculateUnitPrice(product, selectedOptions);
  const signature = buildOptionSignature(product.id, selectedOptions, note);
  const existingIndex = prev.findIndex(
    (item) => buildOptionSignature(item.product.id, item.selectedOptions, item.note) === signature
  );
  if (existingIndex >= 0) {
    const updated = [...prev];
    updated[existingIndex] = {
      ...updated[existingIndex],
      quantity: updated[existingIndex].quantity + quantity,
    };
    return updated;
  }
  return [
    ...prev,
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      product,
      quantity,
      selectedOptions,
      unitPrice,
      note: note.trim(),
    },
  ];
}

function cartItemsToOrderItems(orderId: string, items: CartItem[]): OrderItem[] {
  return items.map((item, idx) => ({
    id: `${orderId}-item-${idx}-${item.id}`,
    order_id: orderId,
    product_id: item.product.id,
    product_name: item.product.name,
    product_image: item.product.image_url,
    quantity: item.quantity,
    selected_options: item.selectedOptions,
    unit_price: item.unitPrice,
    note: item.note,
  }));
}

function orderItemsToCartItems(items: OrderItem[], productsList: Product[]): CartItem[] {
  return items.map((item) => {
    const foundProduct = productsList.find((p) => p.id === item.product_id) ?? {
      id: item.product_id,
      category_id: 'other',
      name: item.product_name,
      base_price: item.unit_price,
      image_url: item.product_image,
      is_available: true,
      description: '',
      options: [],
    };
    return {
      id: item.id,
      product: foundProduct,
      quantity: item.quantity,
      selectedOptions: item.selected_options,
      unitPrice: item.unit_price,
      note: item.note,
    };
  });
}

function formatSeatLabel(name: string, defaultName: string): string {
  return name !== defaultName ? `${name} (${defaultName})` : name;
}

export function OrderProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(INITIAL_USER);
  const [vouchers, setVouchers] = useState<Voucher[]>(VOUCHERS);
  const [pointHistory, setPointHistory] = useState<PointTransaction[]>([]);
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [seats, setSeats] = useState<Seat[]>(createInitialSeats);
  const [activeSeatId, setActiveSeatId] = useState<string | null>(null);

  const addToCart = useCallback(
    (product: Product, quantity: number, selectedOptions: SelectedOptions, note = '') => {
      setCart((prev) => mergeCartItems(prev, product, quantity, selectedOptions, note));
    },
    []
  );

  const syncSeatRecord = useCallback(
    (
      seatId: string,
      updater: (seat: Seat) => {
        items: CartItem[];
        name?: string;
        note?: string;
        priceOverride?: number;
        paymentStatus?: PaymentStatus;
      }
    ) => {
      const currentSeat = seats.find((s) => s.id === seatId);
      if (!currentSeat) return;

      const updatedFields = updater(currentSeat);
      const nextItems = updatedFields.items.filter((i) => i.quantity > 0);
      const nextName = updatedFields.name ?? currentSeat.name;
      const nextNote = updatedFields.note !== undefined ? updatedFields.note : currentSeat.note;
      const nextPriceOverride = updatedFields.priceOverride;
      const nextPaymentStatus: PaymentStatus =
        updatedFields.paymentStatus ?? currentSeat.paymentStatus ?? 'unpaid';

      const itemsSum = nextItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
      const finalTotal = nextPriceOverride !== undefined ? nextPriceOverride : itemsSum;
      const seatLabel = formatSeatLabel(nextName, currentSeat.defaultName);

      if (nextItems.length === 0) {
        const orphanOrderId = currentSeat.linkedOrderId;
        setSeats((prev) =>
          prev.map((s) =>
            s.id === seatId
              ? {
                  ...s,
                  name: nextName,
                  items: [],
                  openedAt: undefined,
                  note: undefined,
                  priceOverride: undefined,
                  paymentStatus: undefined,
                  linkedOrderId: undefined,
                }
              : s
          )
        );
        if (orphanOrderId) {
          setOrders((prev) => prev.filter((o) => o.id !== orphanOrderId));
        }
        return;
      }

      if (currentSeat.linkedOrderId) {
        const linkedId = currentSeat.linkedOrderId;
        setSeats((prev) =>
          prev.map((s) =>
            s.id === seatId
              ? {
                  ...s,
                  name: nextName,
                  openedAt: s.openedAt ?? new Date().toISOString(),
                  items: nextItems,
                  note: nextNote?.trim() || undefined,
                  priceOverride: nextPriceOverride,
                  paymentStatus: nextPaymentStatus,
                }
              : s
          )
        );
        setOrders((prev) =>
          prev.map((o) =>
            o.id === linkedId
              ? {
                  ...o,
                  table_number: nextName,
                  seat_id: seatId,
                  seat_label: seatLabel,
                  payment_status: nextPaymentStatus,
                  note: nextNote?.trim() || undefined,
                  subtotal_amount: finalTotal,
                  discount_amount: 0,
                  total_amount: finalTotal,
                  items: cartItemsToOrderItems(linkedId, nextItems),
                }
              : o
          )
        );
      } else {
        const newOrderId = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
        const orderCode = `#WO-${Math.floor(1000 + Math.random() * 9000)}`;
        const newOrder: Order = {
          id: newOrderId,
          order_code: orderCode,
          user_id: 'guest-customer',
          order_type: currentSeat.zone === 'takeaway' ? 'takeaway' : 'dine_in',
          table_number: nextName,
          seat_id: seatId,
          seat_label: seatLabel,
          subtotal_amount: finalTotal,
          discount_amount: 0,
          total_amount: finalTotal,
          status: 'received',
          payment_status: nextPaymentStatus,
          note: nextNote?.trim() || undefined,
          created_at: new Date().toISOString(),
          items: cartItemsToOrderItems(newOrderId, nextItems),
        };
        setSeats((prev) =>
          prev.map((s) =>
            s.id === seatId
              ? {
                  ...s,
                  name: nextName,
                  openedAt: s.openedAt ?? new Date().toISOString(),
                  items: nextItems,
                  note: nextNote?.trim() || undefined,
                  priceOverride: nextPriceOverride,
                  paymentStatus: nextPaymentStatus,
                  linkedOrderId: newOrderId,
                }
              : s
          )
        );
        setOrders((prev) => [newOrder, ...prev]);
      }
    },
    [seats]
  );

  const renameSeat = useCallback(
    (seatId: string, newName: string) => {
      const target = seats.find((s) => s.id === seatId);
      if (!target) return;
      const trimmed = newName.trim() || target.defaultName;
      const seatLabel = formatSeatLabel(trimmed, target.defaultName);

      setSeats((prev) =>
        prev.map((seat) => (seat.id === seatId ? { ...seat, name: trimmed } : seat))
      );
      if (target.linkedOrderId) {
        const linkedId = target.linkedOrderId;
        setOrders((prev) =>
          prev.map((o) =>
            o.id === linkedId ? { ...o, table_number: trimmed, seat_label: seatLabel } : o
          )
        );
      }
    },
    [seats]
  );

  const resetSeatName = useCallback(
    (seatId: string) => {
      const target = seats.find((s) => s.id === seatId);
      if (!target) return;
      renameSeat(seatId, target.defaultName);
    },
    [renameSeat, seats]
  );

  const addItemToSeat = useCallback(
    (
      seatId: string,
      product: Product,
      quantity: number,
      selectedOptions: SelectedOptions,
      note = ''
    ) => {
      syncSeatRecord(seatId, (seat) => ({
        items: mergeCartItems(seat.items, product, quantity, selectedOptions, note),
        priceOverride: undefined,
      }));
    },
    [syncSeatRecord]
  );

  const updateSeatItemQuantity = useCallback(
    (seatId: string, cartItemId: string, delta: number) => {
      syncSeatRecord(seatId, (seat) => ({
        items: seat.items
          .map((item) =>
            item.id === cartItemId ? { ...item, quantity: item.quantity + delta } : item
          )
          .filter((item) => item.quantity > 0),
        priceOverride: undefined,
      }));
    },
    [syncSeatRecord]
  );

  const removeSeatItem = useCallback(
    (seatId: string, cartItemId: string) => {
      syncSeatRecord(seatId, (seat) => ({
        items: seat.items.filter((item) => item.id !== cartItemId),
        priceOverride: undefined,
      }));
    },
    [syncSeatRecord]
  );

  const setSeatPaymentStatus = useCallback(
    (seatId: string, paymentStatus: PaymentStatus) => {
      const target = seats.find((s) => s.id === seatId);
      if (!target) return;
      setSeats((prev) =>
        prev.map((seat) => (seat.id === seatId ? { ...seat, paymentStatus } : seat))
      );
      if (target.linkedOrderId) {
        const linkedId = target.linkedOrderId;
        setOrders((prev) =>
          prev.map((o) => (o.id === linkedId ? { ...o, payment_status: paymentStatus } : o))
        );
      }
    },
    [seats]
  );

  /**
   * Frees a seat when the customer leaves while preserving the linked order in daily history.
   */
  const releaseSeat = useCallback((seatId: string, resetName = false) => {
    setSeats((prev) =>
      prev.map((seat) =>
        seat.id === seatId
          ? {
              ...seat,
              name: resetName ? seat.defaultName : seat.name,
              items: [],
              openedAt: undefined,
              note: undefined,
              priceOverride: undefined,
              paymentStatus: undefined,
              linkedOrderId: undefined,
            }
          : seat
      )
    );
    setActiveSeatId((prev) => (prev === seatId ? null : prev));
  }, []);

  /**
   * Cancels a seat order completely (frees seat AND removes its linked order from daily history).
   */
  const cancelSeatOrder = useCallback(
    (seatId: string, resetName = false) => {
      const target = seats.find((s) => s.id === seatId);
      const linkedId = target?.linkedOrderId;
      releaseSeat(seatId, resetName);
      if (linkedId) {
        setOrders((prev) => prev.filter((o) => o.id !== linkedId));
      }
    },
    [releaseSeat, seats]
  );

  const syncCartToSeat = useCallback(
    (
      seatId: string,
      opts?: {
        paymentStatus?: PaymentStatus;
        note?: string;
        overrideSubtotal?: number;
        customerName?: string;
      }
    ) => {
      if (cart.length === 0) return;
      const cartCalcSubtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      const hasCustomOverride =
        opts?.overrideSubtotal !== undefined && opts.overrideSubtotal !== cartCalcSubtotal;

      syncSeatRecord(seatId, (seat) => {
        let nextItems = seat.items;
        for (const item of cart) {
          nextItems = mergeCartItems(
            nextItems,
            item.product,
            item.quantity,
            item.selectedOptions,
            item.note
          );
        }
        const combinedSum = nextItems.reduce(
          (sum, item) => sum + item.unitPrice * item.quantity,
          0
        );
        const prevBaseSum = getSeatItemsTotal(seat);
        const nextOverride = hasCustomOverride
          ? (seat.priceOverride ?? prevBaseSum) + (opts?.overrideSubtotal ?? cartCalcSubtotal)
          : seat.priceOverride !== undefined
            ? seat.priceOverride + cartCalcSubtotal
            : undefined;
        const nextNote = [seat.note, opts?.note?.trim()].filter(Boolean).join(' • ') || undefined;
        const nextName = opts?.customerName?.trim() || seat.name;
        const nextStatus: PaymentStatus = opts?.paymentStatus ?? seat.paymentStatus ?? 'unpaid';

        return {
          items: nextItems,
          name: nextName,
          note: nextNote,
          priceOverride: nextOverride !== combinedSum ? nextOverride : undefined,
          paymentStatus: nextStatus,
        };
      });

      setCart([]);
      setAppliedVoucher(null);
    },
    [cart, syncSeatRecord]
  );

  const updateCartQuantity = useCallback((cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === cartItemId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== cartItemId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedVoucher(null);
  }, []);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const discountAmount = useMemo(() => {
    if (!appliedVoucher || subtotal < appliedVoucher.minOrder) {
      return 0;
    }
    if (appliedVoucher.discountType === 'percent') {
      const raw = Math.round((subtotal * appliedVoucher.value) / 100);
      return Math.min(raw, appliedVoucher.maxDiscount ?? 30000);
    }
    return Math.min(appliedVoucher.value, subtotal);
  }, [appliedVoucher, subtotal]);

  const totalAmount = Math.max(0, subtotal - discountAmount);

  const applyVoucher = useCallback(
    (code: string): { ok: boolean; message: string } => {
      const normalized = code.trim().toUpperCase();
      if (!normalized) {
        return { ok: false, message: 'Vui lòng nhập mã giảm giá.' };
      }
      const found = vouchers.find((v) => v.code === normalized);
      if (!found) {
        return { ok: false, message: `Mã "${normalized}" không hợp lệ hoặc đã hết hạn.` };
      }
      if (subtotal < found.minOrder) {
        return {
          ok: false,
          message: `Đơn tối thiểu ${found.minOrder.toLocaleString('vi-VN')}đ để dùng mã này.`,
        };
      }
      setAppliedVoucher(found);
      return { ok: true, message: `Đã áp dụng mã ${found.code} (${found.title}).` };
    },
    [subtotal, vouchers]
  );

  const removeVoucher = useCallback(() => {
    setAppliedVoucher(null);
  }, []);

  const redeemReward = useCallback(
    (reward: LoyaltyReward): { ok: boolean; message: string; voucher?: Voucher } => {
      if (user.points < reward.pointsCost) {
        return {
          ok: false,
          message: `Bạn cần thêm ${reward.pointsCost - user.points} điểm để đổi ưu đãi này.`,
        };
      }
      const code = `LOYAL${Math.floor(100 + Math.random() * 899)}`;
      const newVoucher: Voucher = {
        code,
        title: reward.title,
        description: reward.description,
        discountType: reward.discountType,
        value: reward.value,
        minOrder: reward.minOrder,
        maxDiscount: reward.maxDiscount,
        isRedeemed: true,
      };
      setUser((prev) => ({ ...prev, points: prev.points - reward.pointsCost }));
      setVouchers((prev) => [newVoucher, ...prev]);
      setPointHistory((prev) => [
        {
          id: `pt-${Date.now()}`,
          title: `Đổi ${reward.title} (${code})`,
          pointsDelta: -reward.pointsCost,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      return { ok: true, message: `Đổi thành công! Mã của bạn: ${code}`, voucher: newVoucher };
    },
    [user.points]
  );

  const setOrderStatus = useCallback((orderId: string, status: OrderStatus) => {
    setOrders((prev) => prev.map((order) => (order.id === orderId ? { ...order, status } : order)));
  }, []);

  const advanceOrderStatus = useCallback((orderId: string) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        const next = NEXT_STATUS[order.status];
        return next ? { ...order, status: next } : order;
      })
    );
  }, []);

  const toggleOrderPaymentStatus = useCallback(
    (orderId: string) => {
      const targetOrder = orders.find((o) => o.id === orderId);
      if (!targetOrder) return;
      const nextStatus: PaymentStatus =
        targetOrder.payment_status === 'paid' ? 'unpaid' : 'paid';

      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, payment_status: nextStatus } : order
        )
      );
      setSeats((prev) =>
        prev.map((seat) =>
          seat.linkedOrderId === orderId ? { ...seat, paymentStatus: nextStatus } : seat
        )
      );
    },
    [orders]
  );

  const placeOrder = useCallback(
    (payload: PlaceOrderPayload): Order => {
      const resolvedSubtotal =
        payload.overrideSubtotal !== undefined ? payload.overrideSubtotal : subtotal;
      const orderId = `ord-${Date.now()}`;
      const orderCode = `#WO-${Math.floor(1000 + Math.random() * 9000)}`;

      const newOrder: Order = {
        id: orderId,
        order_code: orderCode,
        user_id: 'guest-customer',
        order_type: payload.orderType,
        table_number: payload.tableNumber?.trim() || undefined,
        seat_label: payload.seatLabel?.trim() || undefined,
        delivery_address: payload.deliveryAddress?.trim() || undefined,
        customer_phone: payload.customerPhone?.trim() || undefined,
        subtotal_amount: resolvedSubtotal,
        discount_amount: 0,
        total_amount: resolvedSubtotal,
        status: 'received',
        payment_status: payload.paymentStatus,
        note: payload.orderNote?.trim() || undefined,
        created_at: new Date().toISOString(),
        items: cartItemsToOrderItems(orderId, cart),
      };

      setOrders((prev) => [newOrder, ...prev]);
      setCart([]);
      setAppliedVoucher(null);
      return newOrder;
    },
    [cart, subtotal]
  );

  const updateSavedOrder = useCallback(
    (
      orderId: string,
      updates: { items: OrderItem[]; note?: string; seatLabel?: string; overrideTotal?: number }
    ) => {
      const nextItems = updates.items.filter((i) => i.quantity > 0);
      const linkedSeat = seats.find((s) => s.linkedOrderId === orderId);

      if (nextItems.length === 0) {
        setOrders((prev) => prev.filter((o) => o.id !== orderId));
        if (linkedSeat) {
          releaseSeat(linkedSeat.id, false);
        }
        return;
      }

      const itemsSum = nextItems.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
      const finalTotal = updates.overrideTotal !== undefined ? updates.overrideTotal : itemsSum;
      const trimmedLabel = updates.seatLabel?.trim();
      const trimmedNote = updates.note?.trim() || undefined;

      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? {
                ...order,
                items: nextItems,
                note: trimmedNote,
                seat_label: trimmedLabel || order.seat_label,
                table_number: trimmedLabel || order.table_number,
                subtotal_amount: finalTotal,
                discount_amount: 0,
                total_amount: finalTotal,
              }
            : order
        )
      );

      if (linkedSeat) {
        const nextCartItems = orderItemsToCartItems(nextItems, products);
        setSeats((prev) =>
          prev.map((seat) =>
            seat.id === linkedSeat.id
              ? {
                  ...seat,
                  name: trimmedLabel || seat.name,
                  items: nextCartItems,
                  note: trimmedNote,
                  priceOverride: finalTotal !== itemsSum ? finalTotal : undefined,
                }
              : seat
          )
        );
      }
    },
    [products, releaseSeat, seats]
  );

  const resetAllAppData = useCallback(() => {
    setOrders([]);
    setCart([]);
    setAppliedVoucher(null);
    setSeats(createInitialSeats());
    setActiveSeatId(null);
    setPointHistory([]);
    setVouchers(VOUCHERS);
    setUser(INITIAL_USER);
  }, []);

  const simulateIncomingOrder = useCallback((): Order => {
    const available = products.filter((p) => p.is_available);
    const pick = available[Math.floor(Math.random() * available.length)] ?? products[0];
    const qty = Math.random() > 0.5 ? 2 : 1;
    const orderId = `ord-${Date.now()}`;
    const tableNum = String(Math.floor(1 + Math.random() * 12)).padStart(2, '0');
    const newOrder: Order = {
      id: orderId,
      order_code: `#WO-${Math.floor(3000 + Math.random() * 6999)}`,
      user_id: 'walk-in',
      order_type: Math.random() > 0.3 ? 'dine_in' : 'takeaway',
      table_number: tableNum,
      seat_label: `BÀN ${Number(tableNum)}`,
      subtotal_amount: pick.base_price * qty,
      discount_amount: 0,
      total_amount: pick.base_price * qty,
      status: 'received',
      payment_status: 'unpaid',
      created_at: new Date().toISOString(),
      items: [
        {
          id: `${orderId}-i1`,
          order_id: orderId,
          product_id: pick.id,
          product_name: pick.name,
          product_image: pick.image_url,
          quantity: qty,
          selected_options: {
            size: pick.options.find((o) => o.option_type === 'size'),
            toppings: [],
          },
          unit_price: pick.base_price,
          note: Math.random() > 0.5 ? 'Ít đá, 70% đường' : '',
        },
      ],
    };
    setOrders((prev) => [newOrder, ...prev]);
    return newOrder;
  }, [products]);

  const toggleProductAvailability = useCallback((productId: string) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, is_available: !p.is_available } : p))
    );
  }, []);

  const addProduct = useCallback((input: ProductInput) => {
    const newId = `p-${Date.now()}`;
    const templateOptions = PRODUCTS[0].options.map((opt) => ({
      ...opt,
      id: `${newId}-${opt.id}`,
      product_id: newId,
    }));
    const created: Product = {
      id: newId,
      category_id: input.category_id,
      name: input.name.trim(),
      base_price: input.base_price,
      image_url:
        input.image_url.trim() ||
        'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80',
      is_available: input.is_available,
      description: input.description.trim() || 'Món mới được thêm từ trang quản lý.',
      badge: input.badge?.trim() || undefined,
      options: templateOptions,
    };
    setProducts((prev) => [created, ...prev]);
  }, []);

  const updateProduct = useCallback((productId: string, updates: Partial<ProductInput>) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, ...updates } : p))
    );
  }, []);

  const deleteProduct = useCallback((productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  }, []);

  const activeOrder = useMemo(
    () => orders.find((o) => o.status !== 'completed') ?? null,
    [orders]
  );

  const kdsPendingCount = useMemo(
    () => orders.filter((o) => o.status === 'received' || o.status === 'preparing').length,
    [orders]
  );

  const activeSeat = useMemo(
    () => seats.find((s) => s.id === activeSeatId) ?? null,
    [activeSeatId, seats]
  );

  const occupiedSeatsCount = useMemo(
    () => seats.filter((s) => s.items.length > 0).length,
    [seats]
  );

  const seatsEstimatedTotal = useMemo(
    () => seats.reduce((sum, s) => sum + getSeatTotal(s), 0),
    [seats]
  );

  const value = useMemo<OrderContextValue>(
    () => ({
      user,
      vouchers,
      pointHistory,
      products,
      cart,
      cartCount,
      subtotal,
      appliedVoucher,
      discountAmount,
      totalAmount,
      orders,
      activeOrder,
      kdsPendingCount,
      seats,
      activeSeatId,
      activeSeat,
      occupiedSeatsCount,
      seatsEstimatedTotal,
      setActiveSeatId,
      renameSeat,
      resetSeatName,
      addItemToSeat,
      updateSeatItemQuantity,
      removeSeatItem,
      setSeatPaymentStatus,
      releaseSeat,
      cancelSeatOrder,
      syncCartToSeat,
      updateSavedOrder,
      toggleOrderPaymentStatus,
      resetAllAppData,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      applyVoucher,
      removeVoucher,
      redeemReward,
      placeOrder,
      advanceOrderStatus,
      setOrderStatus,
      simulateIncomingOrder,
      toggleProductAvailability,
      addProduct,
      updateProduct,
      deleteProduct,
    }),
    [
      activeOrder,
      activeSeat,
      activeSeatId,
      addItemToSeat,
      addProduct,
      addToCart,
      advanceOrderStatus,
      appliedVoucher,
      applyVoucher,
      cancelSeatOrder,
      cart,
      cartCount,
      clearCart,
      deleteProduct,
      discountAmount,
      kdsPendingCount,
      occupiedSeatsCount,
      orders,
      placeOrder,
      pointHistory,
      products,
      redeemReward,
      releaseSeat,
      removeFromCart,
      removeSeatItem,
      removeVoucher,
      renameSeat,
      resetAllAppData,
      resetSeatName,
      seats,
      seatsEstimatedTotal,
      setOrderStatus,
      setSeatPaymentStatus,
      simulateIncomingOrder,
      subtotal,
      syncCartToSeat,
      toggleOrderPaymentStatus,
      toggleProductAvailability,
      totalAmount,
      updateCartQuantity,
      updateProduct,
      updateSavedOrder,
      updateSeatItemQuantity,
      user,
      vouchers,
    ]
  );

  return <OrderContext.Provider value={value}>{children}</OrderContext.Provider>;
}

export function useOrder() {
  const ctx = useContext(OrderContext);
  if (!ctx) {
    throw new Error('useOrder must be used within OrderProvider');
  }
  return ctx;
}

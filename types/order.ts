export type UserRole = 'customer' | 'staff' | 'admin';

export interface User {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  points: number;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  sort_order: number;
}

export type OptionType = 'size' | 'topping' | 'sugar' | 'ice';

export interface ProductOption {
  id: string;
  product_id: string;
  option_type: OptionType;
  name: string;
  extra_price: number;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  base_price: number;
  image_url: string;
  is_available: boolean;
  description: string;
  badge?: string;
  options: ProductOption[];
}

export type OrderType = 'dine_in' | 'takeaway' | 'delivery';

export type SeatZone = 'takeaway' | 'san' | 'vong' | 'ban';

export interface Seat {
  id: string;
  seatNumber: number;
  defaultName: string;
  name: string;
  zone: SeatZone;
  items: CartItem[];
  openedAt?: string;
  note?: string;
  priceOverride?: number;
  paymentStatus?: PaymentStatus;
  linkedOrderId?: string;
}

export type OrderStatus = 'received' | 'preparing' | 'ready' | 'completed';

export type PaymentStatus = 'paid' | 'unpaid';

export interface SelectedOptions {
  size?: ProductOption;
  toppings: ProductOption[];
  sugar?: ProductOption;
  ice?: ProductOption;
}

export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  selectedOptions: SelectedOptions;
  unitPrice: number;
  note: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  product_image: string;
  quantity: number;
  selected_options: SelectedOptions;
  unit_price: number;
  note: string;
}

export interface Order {
  id: string;
  order_code: string;
  user_id: string;
  order_type: OrderType;
  table_number?: string;
  seat_id?: string;
  seat_label?: string;
  delivery_address?: string;
  customer_phone?: string;
  voucher_code?: string;
  subtotal_amount: number;
  discount_amount: number;
  total_amount: number;
  status: OrderStatus;
  payment_status: PaymentStatus;
  note?: string;
  created_at: string;
  items: OrderItem[];
}

export interface Voucher {
  code: string;
  title: string;
  description: string;
  discountType: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  maxDiscount?: number;
  isRedeemed?: boolean;
}

export interface LoyaltyReward {
  id: string;
  title: string;
  description: string;
  pointsCost: number;
  discountType: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  maxDiscount?: number;
}

export interface PointTransaction {
  id: string;
  title: string;
  pointsDelta: number;
  created_at: string;
}

export type TimeSlot = 'morning' | 'afternoon' | 'evening';
export type WeatherMode = 'hot' | 'mild' | 'rainy';

export interface PromoBanner {
  id: string;
  title: string;
  subtitle: string;
  voucherCode: string;
  bgColor: string;
  accentColor: string;
}

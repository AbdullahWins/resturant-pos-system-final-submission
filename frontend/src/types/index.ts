export interface User {
  id: string;
  email: string;
  role: 'hq' | 'outlet';
  outletId: string | null;
}

export interface Outlet {
  id: string;
  name: string;
  address: string;
  code: string;
  is_active: boolean;
  created_at: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  base_price: number;
  category: string;
  is_active: boolean;
  created_at: string;
}

export interface OutletMenuItem extends MenuItem {
  outlet_id: string;
  menu_item_id: string;
  price_override: number | null;
  effective_price: number;
  is_available: boolean;
  stock: number;
}

export interface InventoryItem {
  outlet_id: string;
  menu_item_id: string;
  quantity: number;
  menu_item_name: string;
  category: string;
  updated_at: string;
}

export interface SaleItem {
  id: string;
  sale_id: string;
  menu_item_id: string;
  menu_item_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  outlet_id: string;
  receipt_number: string;
  total_amount: number;
  created_at: string;
  items: SaleItem[];
}

export interface RevenueReport {
  outlet_id: string;
  outlet_name: string;
  total_revenue: number;
  transaction_count: number;
}

export interface TopItem {
  outlet_id: string;
  outlet_name: string;
  menu_item_id: string;
  menu_item_name: string;
  total_quantity: number;
  total_revenue: number;
  rn?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

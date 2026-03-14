export interface User {
  id: string;
  email: string;
  password_hash: string;
  role: 'hq' | 'outlet';
  outlet_id: string | null;
  created_at: Date;
}

export interface Outlet {
  id: string;
  name: string;
  address: string;
  code: string;
  is_active: boolean;
  created_at: Date;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  base_price: number;
  category: string;
  is_active: boolean;
  created_at: Date;
}

export interface OutletMenuItem {
  outlet_id: string;
  menu_item_id: string;
  price_override: number | null;
  is_available: boolean;
  created_at: Date;
}

export interface Inventory {
  outlet_id: string;
  menu_item_id: string;
  quantity: number;
  updated_at: Date;
}

export interface Sale {
  id: string;
  outlet_id: string;
  receipt_number: string;
  total_amount: number;
  created_at: Date;
}

export interface SaleItem {
  id: string;
  sale_id: string;
  menu_item_id: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface JwtPayload {
  userId: string;
  role: 'hq' | 'outlet';
  outletId: string | null;
}

import api from './client';
import {
  ApiResponse, Outlet, MenuItem, OutletMenuItem,
  InventoryItem, Sale, RevenueReport, TopItem, User,
} from '../types';

// Auth
export const authApi = {
  login: (email: string, password: string) =>
    api.post<ApiResponse<{ token: string; user: User }>>('/auth/login', { email, password }),
  me: () => api.get<ApiResponse<User>>('/auth/me'),
};

// HQ - Outlets
export const outletsApi = {
  list: () => api.get<ApiResponse<Outlet[]>>('/hq/outlets'),
  get: (id: string) => api.get<ApiResponse<Outlet>>(`/hq/outlets/${id}`),
  create: (data: Omit<Outlet, 'id' | 'is_active' | 'created_at'>) =>
    api.post<ApiResponse<Outlet>>('/hq/outlets', data),
  update: (id: string, data: Partial<Outlet>) =>
    api.put<ApiResponse<Outlet>>(`/hq/outlets/${id}`, data),
  delete: (id: string) => api.delete(`/hq/outlets/${id}`),
};

// HQ - Master Menu
export const menuApi = {
  list: () => api.get<ApiResponse<MenuItem[]>>('/hq/menu'),
  get: (id: string) => api.get<ApiResponse<MenuItem>>(`/hq/menu/${id}`),
  create: (data: Pick<MenuItem, 'name' | 'description' | 'base_price' | 'category'>) =>
    api.post<ApiResponse<MenuItem>>('/hq/menu', data),
  update: (id: string, data: Partial<MenuItem>) =>
    api.put<ApiResponse<MenuItem>>(`/hq/menu/${id}`, data),
  delete: (id: string) => api.delete(`/hq/menu/${id}`),
};

// HQ - Outlet Menu Assignments
export const outletMenuApi = {
  list: (outletId: string) =>
    api.get<ApiResponse<OutletMenuItem[]>>(`/hq/outlets/${outletId}/menu`),
  assign: (outletId: string, menu_item_id: string, price_override?: number | null) =>
    api.post<ApiResponse<OutletMenuItem>>(`/hq/outlets/${outletId}/menu`, { menu_item_id, price_override }),
  update: (outletId: string, menuItemId: string, data: Partial<OutletMenuItem>) =>
    api.put<ApiResponse<OutletMenuItem>>(`/hq/outlets/${outletId}/menu/${menuItemId}`, data),
  remove: (outletId: string, menuItemId: string) =>
    api.delete(`/hq/outlets/${outletId}/menu/${menuItemId}`),
};

// HQ - Outlet user management
export const outletUserApi = {
  get: (outletId: string) =>
    api.get<ApiResponse<{ id: string; email: string; role: string; outlet_id: string } | null>>(`/hq/outlets/${outletId}/user`),
  upsert: (outletId: string, data: { email: string; password?: string }) =>
    api.put<ApiResponse<{ id: string; email: string }>>(`/hq/outlets/${outletId}/user`, data),
};
export const reportsApi = {
  revenue: (params?: { start_date?: string; end_date?: string }) =>
    api.get<ApiResponse<RevenueReport[]>>('/hq/reports/revenue', { params }),
  topItems: (outlet_id?: string) =>
    api.get<ApiResponse<TopItem[]>>('/hq/reports/top-items', { params: { outlet_id } }),
};

// Outlet - Menu
export const outletMenuViewApi = {
  list: () => api.get<ApiResponse<OutletMenuItem[]>>('/outlet/menu'),
};

// Outlet - Inventory
export const inventoryApi = {
  list: () => api.get<ApiResponse<InventoryItem[]>>('/outlet/inventory'),
  setStock: (menuItemId: string, quantity: number) =>
    api.put<ApiResponse<InventoryItem>>(`/outlet/inventory/${menuItemId}`, { quantity }),
};

// Outlet - Sales
export const salesApi = {
  list: () => api.get<ApiResponse<Sale[]>>('/outlet/sales'),
  create: (items: { menu_item_id: string; quantity: number }[]) =>
    api.post<ApiResponse<Sale>>('/outlet/sales', { items }),
};

export const cacheKeys = {
  reportsRevenue: (startDate?: string, endDate?: string): string =>
    `reports:revenue:${startDate ?? "all"}:${endDate ?? "all"}`,
  reportsTopItems: (outletId?: string, limit = 5): string =>
    `reports:top-items:${outletId ?? "all"}:${limit}`,

  menuAll: (): string => "menu:all",
  menuById: (id: string): string => `menu:item:${id}`,
  outletMenu: (outletId: string): string => `menu:outlet:${outletId}`,

  outletsAll: (): string => "outlets:all",
  outletById: (id: string): string => `outlets:item:${id}`,

  inventoryByOutlet: (outletId: string): string => `inventory:outlet:${outletId}`,
  salesByOutlet: (outletId: string): string => `sales:outlet:${outletId}`,
};

export const cachePrefixes = {
  reports: "reports:",
  menu: "menu:",
  outletMenu: "menu:outlet:",
  outlets: "outlets:",
  inventory: "inventory:",
  sales: "sales:",
};

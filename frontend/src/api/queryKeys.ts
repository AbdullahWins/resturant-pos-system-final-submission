function outletScope(scope: string | null | undefined): string {
  return scope ?? 'anonymous';
}

export const outletQueryKeys = {
  inventory: (scope: string | null | undefined) => ['outlet-inventory', outletScope(scope)] as const,
  menuView: (scope: string | null | undefined) => ['outlet-menu-view', outletScope(scope)] as const,
  sales: (scope: string | null | undefined) => ['outlet-sales', outletScope(scope)] as const,
};

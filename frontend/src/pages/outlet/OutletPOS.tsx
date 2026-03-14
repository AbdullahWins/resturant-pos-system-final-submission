import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { outletMenuViewApi, salesApi } from '../../api';
import { OutletMenuItem } from '../../types';
import Card from '../../components/common/Card';
import Button from "../../components/common/Button";
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { outletQueryKeys } from '../../api/queryKeys';
import { useAuth } from '../../contexts/AuthContext';
import { CURRENCY } from '../../config';

interface CartItem {
  menu_item_id: string;
  cartQuantity: number;
}

export default function OutletPOS() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [lastReceipt, setLastReceipt] = useState<{ receipt_number: string; total_amount: number } | null>(null);
  const outletScope = user?.outletId ?? user?.id;

  const { data: menuItems, isLoading } = useQuery({
    queryKey: outletQueryKeys.menuView(outletScope),
    queryFn: () => outletMenuViewApi.list().then(r => r.data.data),
    enabled: !!outletScope,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 3000,
  });

  const saleMutation = useMutation({
    mutationFn: (items: { menu_item_id: string; quantity: number }[]) => salesApi.create(items),
    onSuccess: async (res) => {
      const sale = res.data.data;
      setLastReceipt({ receipt_number: sale.receipt_number, total_amount: sale.total_amount });
      setCart([]);
      await Promise.all([
        qc.invalidateQueries({ queryKey: outletQueryKeys.sales(outletScope) }),
        qc.invalidateQueries({ queryKey: outletQueryKeys.inventory(outletScope) }),
        qc.invalidateQueries({ queryKey: outletQueryKeys.menuView(outletScope) }),
      ]);
      toast.success(`Sale created! Receipt: ${sale.receipt_number}`);
    },
    onError: (e: unknown) => toast.error((e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Sale failed'),
  });

  const menuItemsById = useMemo(
    () => new Map((menuItems ?? []).map((item) => [item.menu_item_id, item])),
    [menuItems],
  );

  const cartItems = useMemo(
    () => cart
      .map((cartItem) => {
        const latestItem = menuItemsById.get(cartItem.menu_item_id);
        if (!latestItem || !latestItem.is_available || latestItem.stock <= 0) {
          return null;
        }

        return {
          ...latestItem,
          cartQuantity: Math.min(cartItem.cartQuantity, latestItem.stock),
        };
      })
      .filter((item): item is OutletMenuItem & CartItem => item !== null && item.cartQuantity > 0),
    [cart, menuItemsById],
  );

  const cartQuantitiesById = useMemo(
    () => new Map(cartItems.map((item) => [item.menu_item_id, item.cartQuantity])),
    [cartItems],
  );

  const addToCart = (item: OutletMenuItem) => {
    setCart(prev => {
      const existing = prev.find(c => c.menu_item_id === item.menu_item_id);
      if (existing) {
        if (existing.cartQuantity >= item.stock) return prev;
        return prev.map(c => c.menu_item_id === item.menu_item_id ? { ...c, cartQuantity: c.cartQuantity + 1 } : c);
      }
      if (item.stock < 1) return prev;
      return [...prev, { menu_item_id: item.menu_item_id, cartQuantity: 1 }];
    });
  };

  const updateQty = (menuItemId: string, delta: number) => {
    setCart(prev => prev
      .map(c => {
        if (c.menu_item_id !== menuItemId) return c;
        const newQty = c.cartQuantity + delta;
        const stock = menuItemsById.get(menuItemId)?.stock ?? 0;
        if (newQty > stock) return c;
        return { ...c, cartQuantity: newQty };
      })
      .filter(c => c.cartQuantity > 0)
    );
  };

  const cartTotal = cartItems.reduce((s, i) => s + i.effective_price * i.cartQuantity, 0);
  const categories = [...new Set(menuItems?.map(i => i.category) ?? [])];

  const handleCheckout = () => {
    if (!cartItems.length) return toast.error('Cart is empty');
    saleMutation.mutate(cartItems.map(i => ({ menu_item_id: i.menu_item_id, quantity: i.cartQuantity })));
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Point of Sale</h1>

      {lastReceipt && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-green-800">Last receipt: <span className="font-mono">{lastReceipt.receipt_number}</span></p>
            <p className="text-sm text-green-600">Total: {CURRENCY} {Number(lastReceipt.total_amount).toFixed(2)}</p>
          </div>
          <button onClick={() => setLastReceipt(null)} className="text-green-600 hover:text-green-800">✕</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Menu Panel */}
        <div className="lg:col-span-2 space-y-4">
          {isLoading ? <LoadingSpinner /> : categories.map(cat => (
            <Card key={cat} title={cat}>
              <div className="grid grid-cols-2 gap-3">
                {menuItems?.filter(i => i.category === cat && i.is_available).map(item => {
                  const inCart = cartQuantitiesById.get(item.menu_item_id) ?? 0;
                  const remaining = item.stock - inCart;
                  const outOfStock = item.stock === 0;
                  const maxReached = inCart >= item.stock;
                  return (
                    <button
                      key={item.menu_item_id}
                      onClick={() => !maxReached && addToCart(item)}
                      disabled={outOfStock}
                      className={`text-left p-3 rounded-lg border transition-colors ${
                        outOfStock
                          ? 'border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed'
                          : maxReached
                          ? 'border-orange-200 bg-orange-50 cursor-not-allowed'
                          : 'border-gray-200 hover:border-orange-300 hover:bg-orange-50 cursor-pointer'
                      }`}
                    >
                      <p className="font-medium text-sm">{item.name}</p>
                      <p className="text-orange-600 font-semibold text-sm mt-1">{CURRENCY} {Number(item.effective_price).toFixed(2)}</p>
                      {item.price_override && (
                        <p className="text-xs text-gray-400 line-through">{CURRENCY} {Number(item.base_price).toFixed(2)}</p>
                      )}
                      <p className={`text-xs mt-1 font-medium ${outOfStock ? 'text-red-500' : remaining <= 5 ? 'text-yellow-600' : 'text-gray-400'}`}>
                        {outOfStock ? 'Out of stock' : `${remaining} left`}
                      </p>
                    </button>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>

        {/* Cart Panel */}
        <div className="lg:col-span-1">
          <Card title="Cart" className="sticky top-6">
            {cartItems.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-8">Add items from the menu</p>
            ) : (
              <div className="space-y-3">
                {cartItems.map(item => (
                  <div key={item.menu_item_id} className="flex items-center justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.name}</p>
                      <p className="text-xs text-gray-500">{CURRENCY} {Number(item.effective_price).toFixed(2)} each</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateQty(item.menu_item_id, -1)}
                        className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100 text-sm">−</button>
                      <span className="w-6 text-center text-sm font-semibold">{item.cartQuantity}</span>
                      <button
                        onClick={() => updateQty(item.menu_item_id, 1)}
                        disabled={item.cartQuantity >= item.stock}
                        className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100 text-sm disabled:opacity-40 disabled:cursor-not-allowed">+</button>
                    </div>
                    <p className="text-sm font-semibold w-20 text-right">{CURRENCY} {(item.effective_price * item.cartQuantity).toFixed(2)}</p>
                  </div>
                ))}

                <div className="border-t pt-3 flex items-center justify-between">
                  <span className="font-semibold">Total</span>
                  <span className="text-xl font-bold text-orange-600">{CURRENCY} {cartTotal.toFixed(2)}</span>
                </div>

                <Button onClick={handleCheckout} isLoading={saleMutation.isPending} className="w-full" size="lg">
                  Checkout
                </Button>
                <Button variant="ghost" onClick={() => setCart([])} className="w-full" size="sm">
                  Clear Cart
                </Button>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

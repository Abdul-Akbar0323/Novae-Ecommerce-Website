import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { CartItem, Product } from '@/types';
import { api } from '@/lib/api';
import { createCartQueue } from '@/lib/cart-actions';
import { useToast } from './ToastContext';
export type ServerCartItem = CartItem & { id: string; variantId: string; available: boolean };
export interface CartContextType {
  items: ServerCartItem[];
  addToCart: (p: Product, q?: number, c?: string | null, s?: string | null) => Promise<boolean>;
  removeFromCart: (id: string, c?: string | null, s?: string | null) => Promise<boolean>;
  updateQuantity: (id: string, q: number, c?: string | null, s?: string | null) => Promise<boolean>;
  clearCart: () => void;
  refresh: () => Promise<boolean>;
  totalItems: number; subtotal: number; loading: boolean; error: string; busy: boolean;
}
const Context = createContext<CartContextType | undefined>(undefined);
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ServerCartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState('');
  const queue = useRef(createCartQueue(setPending));
  const { addToast } = useToast();
  const change = (path: string, method: string, body?: unknown, success?: string) => queue.current(async () => {
    try {
      const saved = await api<ServerCartItem[]>(path, { method, body });
      setItems(saved); setError('');
      if (success) addToast(success, 'success');
      return true;
    } catch (e) {
      const message = (e as Error).message;
      setError(message); addToast(message, 'error');
      return false;
    } finally { setLoading(false); }
  });
  const refresh = () => change('/cart', 'GET');
  useEffect(() => {
    const init = async () => {
      if (!await refresh()) return;
      const old = localStorage.getItem('novae-cart');
      if (!old) return;
      try {
        const data = JSON.parse(old);
        if (Array.isArray(data) && data.length) {
          const ok = await change('/cart/import', 'POST', data.map((i: any) => ({
            productId: i.product.id, quantity: i.quantity,
            color: i.color || i.product.colors?.[0]?.name || null,
            size: i.size || i.product.sizes?.[0] || null,
          })));
          if (!ok) return;
        }
        localStorage.removeItem('novae-cart');
      } catch (e) { addToast(`Previous cart could not be imported: ${(e as Error).message}`, 'error'); }
    };
    void init();
    const listener = () => { void refresh(); };
    window.addEventListener('novae-auth', listener);
    return () => window.removeEventListener('novae-auth', listener);
  }, []);
  const find = (id: string, c?: string | null, s?: string | null) => items.find(i =>
    i.product.id === id && i.color === (c || null) && i.size === (s || null));
  const removeFromCart = (id: string, c?: string | null, s?: string | null) => {
    const item = find(id, c, s);
    return item ? change(`/cart/items/${item.id}`, 'DELETE') : Promise.resolve(false);
  };
  return <Context.Provider value={{
    items, loading, error, busy: pending > 0, refresh,
    addToCart: (p, q = 1, c, s) => change('/cart/items', 'POST', {
      productId: p.id, quantity: q,
      color: c === undefined ? p.colors[0]?.name ?? null : c,
      size: s === undefined ? p.sizes[0] ?? null : s,
    }, `${p.name} added to cart`),
    removeFromCart,
    updateQuantity: (id, q, c, s) => q < 1 ? removeFromCart(id, c, s) : change('/cart/items', 'PUT', {
      productId: id, quantity: q, color: c || null, size: s || null,
    }),
    clearCart: () => { void refresh(); },
    totalItems: items.reduce((n, i) => n + i.quantity, 0),
    subtotal: items.reduce((n, i) => n + i.quantity * i.product.price, 0),
  }}>{children}</Context.Provider>;
}
export function useCart() {
  const cart = useContext(Context);
  if (!cart) throw Error('Missing CartProvider');
  return cart;
}

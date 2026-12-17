import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { formatPrice } from '@/utils/helpers';
import { getProductImageSources } from '@/lib/product-images';

type CartDrawerProps = { isOpen: boolean; onClose: () => void };
export default function CartDrawer({ isOpen, onClose }: CartDrawerProps) {
  const { items, subtotal, totalItems, busy, loading, error, refresh, updateQuantity, removeFromCart } = useCart();
  const navigate = useNavigate();
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
    const keydown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', keydown);
    return () => { document.removeEventListener('keydown', keydown); previous?.focus(); };
  }, [isOpen]);
  if (!isOpen) return null;
  const canCheckout = items.length > 0 && !busy && !loading && !error && items.every(i => i.available);
  return <div className="fixed inset-0 z-40 flex">
    <button type="button" className="flex-1 bg-black/40" onClick={onClose} aria-label="Close cart drawer" />
    <aside role="dialog" aria-modal="true" aria-labelledby="cart-title" className="w-full max-w-md bg-white p-6 shadow-2xl flex flex-col h-full overflow-y-auto">
      <div className="flex items-center justify-between mb-5">
        <h2 id="cart-title" className="text-xl font-semibold text-nova-900">Your cart ({totalItems})</h2>
        <button ref={closeButton} type="button" onClick={onClose} className="text-nova-500">Close</button>
      </div>
      {loading && <p role="status">Loading your cart…</p>}
      {error && <div role="alert" className="p-3 bg-red-50 text-red-700 mb-4"><p>{error}</p><button className="underline mt-2" disabled={busy} onClick={() => void refresh()}>Retry loading cart</button></div>}
      {!loading && !error && items.length === 0 && <div className="py-10"><p>Your cart is empty.</p><Link onClick={onClose} to="/shop" className="btn-primary mt-5">Continue shopping</Link></div>}
      <div className="flex-1 space-y-5">
        {items.map(item => <div key={item.id} className="flex gap-3 border-b pb-5">
          <Link to={`/product/${item.product.slug}`} onClick={onClose}><img src={getProductImageSources(item.product.images[0]).src} alt={item.product.name} className="w-16 h-20 object-contain" /></Link>
          <div className="flex-1"><p className="font-medium">{item.product.name}</p><p className="text-sm text-nova-500">{[item.color, item.size].filter(Boolean).join(' · ')}</p>
            {!item.available && <p className="text-red-700 text-sm">Unavailable quantity. Reduce it or remove this item.</p>}
            <div className="flex items-center gap-3 mt-3">
              <button aria-label={`Decrease ${item.product.name}`} disabled={busy} onClick={() => void updateQuantity(item.product.id, item.quantity - 1, item.color, item.size)} className="border rounded px-2">−</button>
              <span>{item.quantity}</span>
              <button aria-label={`Increase ${item.product.name}`} disabled={busy} onClick={() => void updateQuantity(item.product.id, item.quantity + 1, item.color, item.size)} className="border rounded px-2">+</button>
              <button disabled={busy} onClick={() => void removeFromCart(item.product.id, item.color, item.size)} className="text-xs underline">Remove</button>
            </div>
          </div><span className="text-sm">{formatPrice(item.product.price * item.quantity)}</span>
        </div>)}
      </div>
      {items.length > 0 && <div className="pt-5 space-y-3"><div className="flex justify-between font-semibold"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div><p className="text-xs text-nova-500">Shipping calculated at checkout.</p>
        <button disabled={!canCheckout} className="btn-primary w-full" onClick={() => { onClose(); navigate('/checkout'); }}>{busy ? 'Updating cart…' : 'Proceed to Checkout'}</button>
        <Link className="btn-secondary w-full" to="/cart" onClick={onClose}>View Cart</Link>
      </div>}
    </aside>
  </div>;
}

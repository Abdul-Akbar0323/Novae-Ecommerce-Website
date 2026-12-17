import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, MapPin, PackageCheck } from 'lucide-react';
import { api, money, SavedOrder } from '@/lib/api';
import { useSiteContent } from '@/context/SiteContentContext';

export default function OrderConfirmation() {
  const { content } = useSiteContent();
  const [params] = useSearchParams();
  const id = params.get('id');
  const [order, setOrder] = useState<SavedOrder | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadOrder = useCallback(() => {
    if (!id) {
      setError('No order was selected. Check your account for your recent orders.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    api<SavedOrder>(`/orders/${encodeURIComponent(id)}`)
      .then(setOrder)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  return (
    <main className="section-padding mx-auto max-w-4xl pb-20 pt-32">
      {loading ? (
        <div className="rounded-2xl border border-nova-200 bg-white p-8 text-center" role="status">
          <p className="text-nova-600">Confirming your order…</p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 sm:p-8" role="alert">
          <h1 className="text-2xl font-semibold text-red-900">We couldn’t load your order</h1>
          <p className="mt-2 text-red-800">{error}</p>
          {id && <button className="btn-secondary mt-5" onClick={loadOrder}>Try again</button>}
          <div className="mt-6">
            <Link to="/account" className="font-medium text-nova-900 underline underline-offset-4">
              Go to my account
            </Link>
          </div>
        </div>
      ) : order ? (
        <>
          <section className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center sm:p-10" aria-live="polite">
            <CheckCircle2 className="mx-auto h-16 w-16 text-green-700" aria-hidden="true" />
            <p className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-green-800">Order confirmed</p>
            <h1 className="mt-2 text-3xl font-semibold text-green-950 sm:text-4xl">Order placed successfully!</h1>
            <p className="mx-auto mt-3 max-w-xl text-green-900">
              Thank you for your purchase. We’ve received your order and will get it ready for delivery.
            </p>
            <div className="mx-auto mt-6 inline-flex max-w-full flex-col items-center rounded-xl border border-green-200 bg-white px-5 py-3">
              <span className="text-xs font-medium uppercase tracking-wide text-nova-500">Order number</span>
              <strong className="mt-1 break-all text-lg text-nova-950">{order.orderNumber}</strong>
            </div>
          </section>

          <section className="mt-6 grid gap-4 sm:grid-cols-2" aria-label="Order details">
            <div className="flex items-start gap-4 rounded-xl border border-nova-200 bg-white p-5">
              <PackageCheck className="mt-0.5 h-6 w-6 shrink-0 text-nova-700" aria-hidden="true" />
              <div>
                <h2 className="font-semibold text-nova-950">Delivery</h2>
                <p className="mt-1 text-sm capitalize text-nova-600">{order.fulfillment}</p>
                <p className="mt-1 text-sm text-nova-600">Standard delivery · 5–7 business days</p>
                {order.tracking && <p className="mt-2 text-sm font-medium text-nova-900">Tracking: {order.tracking}</p>}
              </div>
            </div>
            <div className="rounded-xl border border-nova-200 bg-white p-5">
              <h2 className="font-semibold text-nova-950">Payment</h2>
              <p className="mt-1 text-sm text-nova-600">Cash on delivery</p>
              <p className="mt-1 text-sm text-nova-600">Pay {money(order.total)} when your order arrives.</p>
            </div>
          </section>

          <section className="mt-8 rounded-2xl border border-nova-200 bg-white p-5 sm:p-7">
            <h2 className="text-xl font-semibold text-nova-950">{content.pages.order.title}</h2>
            <div className="mt-4 divide-y divide-nova-100">
              {order.items.map((item) => (
                <div className="flex gap-4 py-4" key={item.id}>
                  <img className="h-20 w-16 shrink-0 rounded-lg bg-nova-50 object-cover" src={item.image} alt={item.name} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-nova-950">{item.name}</p>
                    <p className="mt-1 text-sm text-nova-500">
                      {[item.color, item.size].filter(Boolean).join(' · ')}
                      {[item.color, item.size].some(Boolean) ? ' · ' : ''}Qty {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-medium text-nova-900">{money(item.unitPrice * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="ml-auto max-w-sm space-y-2 border-t border-nova-200 pt-4">
              <div className="flex justify-between text-sm text-nova-600"><span>Subtotal</span><span>{money(order.subtotal)}</span></div>
              {order.discount > 0 && <div className="flex justify-between text-sm text-green-700"><span>Discount</span><span>−{money(order.discount)}</span></div>}
              <div className="flex justify-between text-sm text-nova-600"><span>Shipping</span><span>{order.shipping ? money(order.shipping) : 'Free'}</span></div>
              <div className="flex justify-between border-t border-nova-100 pt-3 text-base font-semibold text-nova-950">
                <span>Total due on delivery</span><span>{money(order.total)}</span>
              </div>
            </div>
          </section>

          <section className="mt-4 flex items-start gap-4 rounded-xl border border-nova-200 bg-white p-5">
            <MapPin className="mt-0.5 h-6 w-6 shrink-0 text-nova-700" aria-hidden="true" />
            <div>
              <h2 className="font-semibold text-nova-950">Delivering to</h2>
              <p className="mt-1 text-sm text-nova-700">{order.address.fullName}</p>
              <p className="text-sm text-nova-600">{order.address.address}, {order.address.city}</p>
              <p className="text-sm text-nova-600">
                {[order.address.province, order.address.postalCode, order.address.country].filter(Boolean).join(', ')}
              </p>
            </div>
          </section>

          {order.history.length > 0 && (
            <section className="mt-6 rounded-xl border border-nova-200 bg-white p-5">
              <h2 className="font-semibold text-nova-950">Order updates</h2>
              <ol className="mt-3 divide-y divide-nova-100">
                {order.history.map((entry) => (
                  <li className="py-3 text-sm" key={entry.id}>
                    <p className="font-medium capitalize text-nova-800">{entry.status}</p>
                    <p className="mt-1 text-nova-600">{entry.note}</p>
                    <time className="mt-1 block text-xs text-nova-500" dateTime={entry.createdAt}>
                      {new Date(entry.createdAt).toLocaleString()}
                    </time>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <p className="mt-5 text-center text-sm text-nova-500">
            Your order is saved. Guest access is restricted to this browser session; sign in to attach it to your account.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/shop" className="btn-primary">
              {content.pages.order.continueShopping}<ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/account" className="btn-secondary">{content.pages.order.account}</Link>
          </div>
        </>
      ) : null}
    </main>
  );
}

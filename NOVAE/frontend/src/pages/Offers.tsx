import { useEffect, useState } from 'react';
import type { Product } from '@/types';
import { fetchAllProducts } from '@/lib/products';
import ProductGrid from '@/components/ProductGrid';
import { useSiteContent } from '@/context/SiteContentContext';

export default function Offers() {
  const { content } = useSiteContent();
  const offers = content.offers;
  const [saleProducts, setSaleProducts] = useState<Product[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchAllProducts(new URLSearchParams({ filter: 'sale' }))
      .then(({ items }) => {
        if (active) setSaleProducts(items);
      })
      .catch((requestError: Error) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen pt-20 lg:pt-24">
      {/* Promo Banner */}
      <div className="bg-nova-900 text-white py-16 lg:py-24">
        <div className="section-padding text-center">
          <p className="text-sm uppercase tracking-widest text-white/70 mb-4">{offers.eyebrow}</p>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">{offers.title}</h1>
          <p className="text-lg text-white/80 mb-8">{offers.description}</p>
        </div>
      </div>

      {/* Sale Products */}
      <div className="section-padding py-12">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold text-nova-900">{offers.productsTitle}</h2>
          <p className="text-sm text-nova-500">{saleProducts.length} items on sale</p>
        </div>
        {loading && <p role="status">Loading offers…</p>}
        {error && <p role="alert" className="text-red-700">{error}</p>}
        {!loading && !error && saleProducts.length === 0 && <p>No products are currently on sale.</p>}
        <ProductGrid products={saleProducts} displayMode="grid" ariaLabel="Offers" />
      </div>
    </div>
  );
}

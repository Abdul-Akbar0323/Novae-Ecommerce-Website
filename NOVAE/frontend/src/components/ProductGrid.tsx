import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Product } from '@/types';
import ProductCard from './ProductCard';
import { Link } from 'react-router-dom';

type ProductGridProps = {
  products: Product[];
  ariaLabel?: string;
  viewAll?: { to: string; label: string };
  displayMode?: 'carousel' | 'grid';
};

export default function ProductGrid({
  products,
  ariaLabel = 'Products',
  viewAll,
  displayMode = 'carousel',
}: ProductGridProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [arrowTop, setArrowTop] = useState(0);
  const productKey = products.map((product) => product.id).join('|');

  const updateScrollState = useCallback(() => {
    const track = trackRef.current;
    const shell = shellRef.current;
    if (!track || !shell) return;

    setCanScrollLeft(track.scrollLeft > 1);
    setCanScrollRight(track.scrollLeft + track.clientWidth < track.scrollWidth - 1);

    const image = track.querySelector<HTMLElement>('[data-product-image]');
    if (image) {
      const imageTop = image.getBoundingClientRect().top - shell.getBoundingClientRect().top;
      setArrowTop(imageTop + image.clientHeight / 2);
    }
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    track.scrollLeft = 0;
    updateScrollState();
    window.addEventListener('resize', updateScrollState);
    return () => window.removeEventListener('resize', updateScrollState);
  }, [productKey, updateScrollState]);

  const scroll = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const firstSlide = track.querySelector<HTMLElement>('[data-product-slide]');
    const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 12;
    const distance = (firstSlide?.getBoundingClientRect().width || track.clientWidth) + gap;
    track.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  if (products.length === 0 && !viewAll) return null;

  if (displayMode === 'grid') {
    return (
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    );
  }

  return (
    <div ref={shellRef} className="product-carousel relative">
      <div
        ref={trackRef}
        onScroll={updateScrollState}
        className="product-carousel-track"
        role="region"
        aria-label={ariaLabel}
      >
        {products.map((product) => (
          <div key={product.id} data-product-slide className="product-carousel-card">
            <ProductCard product={product} />
          </div>
        ))}
        {viewAll && (
          <div className="product-carousel-card flex items-center justify-center text-center">
            <Link to={viewAll.to} className="group inline-flex max-w-40 flex-col items-center">
              <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-stone-300 transition-colors group-hover:border-stone-900 group-hover:bg-stone-900 group-hover:text-white">
                <ChevronRight className="h-5 w-5" />
              </span>
              <span className="text-sm font-medium text-stone-700 transition-colors group-hover:text-stone-950">
                {viewAll.label}
              </span>
            </Link>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => scroll(-1)}
        disabled={!canScrollLeft}
        aria-label={`Scroll ${ariaLabel.toLowerCase()} left`}
        style={{ top: arrowTop, transform: 'translateY(-50%)' }}
        className="absolute left-0 z-10 flex h-9 w-8 items-center justify-center text-stone-600 transition-colors hover:text-stone-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-stone-800 disabled:cursor-default disabled:opacity-30"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => scroll(1)}
        disabled={!canScrollRight}
        aria-label={`Scroll ${ariaLabel.toLowerCase()} right`}
        style={{ top: arrowTop, transform: 'translateY(-50%)' }}
        className="absolute right-0 z-10 flex h-9 w-8 items-center justify-center text-stone-600 transition-colors hover:text-stone-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-stone-800 disabled:cursor-default disabled:opacity-30"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}

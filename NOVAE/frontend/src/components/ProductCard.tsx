import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useWishlist } from '@/context/WishlistContext';
import { categories } from '@/data/products';
import { getProductImageSources } from '@/lib/product-images';
import type { Product } from '@/types';
import { formatPrice } from '@/utils/helpers';

type ProductCardProps = {
  product: Product;
};

export default function ProductCard({ product }: ProductCardProps) {
  const { addToWishlist, isInWishlist, removeFromWishlist } = useWishlist();
  const saved = isInWishlist(product.id);
  const category = categories.find((item) => item.id === product.category)?.name || product.category;
  const detail = product.specifications?.find((specification) => specification.value.trim())?.value.trim();
  const productDetails = [category, detail]
    .filter((value, index, values): value is string => Boolean(value) && values.indexOf(value) === index)
    .join(' | ') || product.shortDescription;
  const [mainImage, secondImage] = product.images || [];
  const mainImageSources = mainImage ? getProductImageSources(mainImage) : null;
  const secondImageSources = secondImage ? getProductImageSources(secondImage) : null;

  return (
    <article className="group min-w-0">
      <div className="relative">
        <Link
          to={`/product/${product.slug}`}
          className="block overflow-hidden bg-stone-100"
          aria-label={`View ${product.name}`}
        >
          <div data-product-image className="relative overflow-hidden">
            {mainImage && mainImageSources && (
              <img
                src={mainImageSources.src}
                srcSet={mainImageSources.srcSet}
                sizes="(min-width: 64em) 25vw, (min-width: 40em) 33vw, 50vw"
                alt={product.name}
                loading="lazy"
                decoding="async"
                className={`block h-auto w-full object-contain transition-opacity duration-300 ${
                  secondImage ? 'group-hover:opacity-0' : ''
                }`}
              />
            )}
            {secondImage && secondImageSources && (
              <img
                src={secondImageSources.src}
                srcSet={secondImageSources.srcSet}
                sizes="(min-width: 64em) 25vw, (min-width: 40em) 33vw, 50vw"
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-contain opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
            )}
          </div>
        </Link>

        <button
          type="button"
          onClick={() => (saved ? removeFromWishlist(product.id) : addToWishlist(product))}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          aria-pressed={saved}
          className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-stone-700 transition-colors hover:text-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-800"
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-current text-red-700' : ''}`} />
        </button>
      </div>

      <Link to={`/product/${product.slug}`} className="mt-3 block">
        <p className="truncate text-xs text-stone-500">{productDetails}</p>
        <h3 className="mt-1 line-clamp-2 text-sm leading-5 text-stone-900">{product.name}</h3>
        <p className="mt-2 text-sm font-bold text-stone-950">{formatPrice(product.price)}</p>
      </Link>
    </article>
  );
}

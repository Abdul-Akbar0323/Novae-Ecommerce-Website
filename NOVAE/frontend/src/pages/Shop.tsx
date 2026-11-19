import {Product} from '@/types';
// src/pages/Shop.tsx
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  categories,
  collections,
} from '@/data/products';
import ProductGrid from '@/components/ProductGrid';
import { useMemo, useState, useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteContent } from '@/context/SiteContentContext';
import { fetchAllProducts } from '@/lib/products';

export default function Shop() {
  const { content } = useSiteContent();
  const [searchParams,setSearchParams] = useSearchParams();
  const category = searchParams.get('category');
  const collection = searchParams.get('collection');
  const filter = searchParams.get('filter');
  const selectedCategory = category
    ? categories.find((c) => c.id === category || c.name.toLowerCase() === category.toLowerCase())
    : undefined;

  const [filteredProducts,setFilteredProducts]=useState<Product[]>([]);
  const [count,setCount]=useState(0);const [error,setError]=useState('');const [loading,setLoading]=useState(false);
  const query=searchParams.toString();
  useEffect(()=>{let active=true;setLoading(true);setError('');fetchAllProducts(searchParams).then(r=>{if(active){setFilteredProducts(r.items);setCount(r.count)}}).catch(e=>{if(active)setError(e.message)}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[query]);
  const changeParam=(key:string,value:string)=>{const next=new URLSearchParams(searchParams);next.set(key,value);if(key!=='page')next.delete('page');setSearchParams(next)};

  const title = useMemo(() => {
    if (category) {
      return selectedCategory ? selectedCategory.name : 'Products';
    }
    if (collection) {
      const col = collections.find((c) => c.id === collection);
      return col ? col.name : 'Collection';
    }
    if (filter === 'new') return 'New Arrivals';
    if (filter === 'bestsellers') return 'Best Sellers';
    if (filter === 'featured') return 'Featured Products';
    if (filter === 'sale') return 'On Sale';
    return content.pages.shop.allProductsTitle;
  }, [category, collection, filter, selectedCategory, content.pages.shop.allProductsTitle]);

  const subtitle = useMemo(() => {
    if (category) {
      return selectedCategory?.description || '';
    }
    if (collection) {
      const col = collections.find((c) => c.id === collection);
      return col?.description || '';
    }
    return `${count} products`;
  }, [category, collection, count, selectedCategory]);

  return (
    <div className="bg-white min-h-screen">
      {/* Header */}
      <div className="section-padding pt-16 pb-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <p className="text-xs uppercase tracking-[0.2em] text-nova-400 font-medium mb-3">
            {category ? 'Category' : collection ? 'Collection' : filter ? 'Filter' : content.pages.shop.eyebrow}
          </p>
          <h1 className="text-4xl md:text-5xl font-bold text-nova-950 tracking-tight">
            {title}
          </h1>
          <p className="mt-3 text-sm text-nova-500 max-w-md mx-auto">{subtitle}</p>
        </motion.div>
      </div>

      {/* Active filters */}
      {(category || collection || filter) && (
        <div className="section-padding pb-8">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-nova-400">Filters:</span>
            {category && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-nova-100 text-nova-800 rounded-full">
                {selectedCategory?.name || category}
                <Link to="/shop" className="hover:text-nova-950 ml-1">×</Link>
              </span>
            )}
            {collection && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-nova-100 text-nova-800 rounded-full">
                {collections.find((c) => c.id === collection)?.name}
                <Link to="/shop" className="hover:text-nova-950 ml-1">×</Link>
              </span>
            )}
            {filter && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-nova-100 text-nova-800 rounded-full">
                {filter}
                <Link to="/shop" className="hover:text-nova-950 ml-1">×</Link>
              </span>
            )}
            <Link
              to="/shop"
              className="text-xs text-nova-400 hover:text-nova-700 underline underline-offset-4 ml-2"
            >
              Clear all
            </Link>
          </div>
        </div>
      )}

      <div className="section-padding mb-6 flex flex-wrap gap-4"><input className="field max-w-sm" aria-label="Search catalogue" placeholder={content.pages.shop.searchPlaceholder} defaultValue={searchParams.get('q')||''} onKeyDown={e=>{if(e.key==='Enter')changeParam('q',e.currentTarget.value)}}/><select className="field max-w-xs" aria-label="Sort products" value={searchParams.get('sort')||'newest'} onChange={e=>changeParam('sort',e.target.value)}><option value="newest">Newest</option><option value="name">Name</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></div>
      {loading&&<p className="section-padding" role="status">Loading products…</p>}{error&&<p role="alert" className="section-padding text-red-700">{error}</p>}
      {/* Product grid */}
      <div className="section-padding pb-24">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-24">
            <p className="text-lg text-nova-400 mb-4">{content.pages.shop.emptyTitle}</p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 text-sm font-medium text-nova-700 hover:text-nova-950"
            >
              {content.pages.shop.emptyAction} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <ProductGrid key={query} products={filteredProducts} ariaLabel={title} displayMode="grid" />
        )}
      </div>
    </div>
  );
}
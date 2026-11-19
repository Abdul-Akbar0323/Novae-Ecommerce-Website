import { useRef, useState, useEffect, type TouchEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { categories, collections, products, getBestsellers, getFeaturedProducts, getNewArrivals, getSaleProducts } from '@/data/products';
import type { Collection, Product } from '@/types';
import type { HomeTopPickSlide } from '@/context/SiteContentContext';
import ProductGrid from '@/components/ProductGrid';
import { useSiteContent } from '@/context/SiteContentContext';

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.7, ease: [0.22, 1, 0.36, 1] } })
};

type ReadyTopPickSlide = HomeTopPickSlide & {
  href: string;
  product: Product | null;
  collection: Collection | null;
};

function resolveTopPickSlides(slides: HomeTopPickSlide[]): ReadyTopPickSlide[] {
  return slides.flatMap<ReadyTopPickSlide>((slide) => {
    if (!slide.enabled) return [];
    if (slide.destinationType === 'product') {
      const product = products.find((item) => item.id === slide.productId);
      return product ? [{ ...slide, product, collection: null, href: `/product/${product.slug}` }] : [];
    }

    const collection = collections.find((item) => item.id === slide.collectionId);
    return collection
      ? [{ ...slide, product: null, collection, href: `/shop?collection=${encodeURIComponent(collection.id)}` }]
      : [];
  });
}

function TopPicksCarousel({ slides }: { slides: ReadyTopPickSlide[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [imageSource, setImageSource] = useState('');
  const touchStartX = useRef<number | null>(null);
  const safeActiveIndex = activeIndex % slides.length;
  const slide = slides[safeActiveIndex];
  const product = slide.product;
  const fallbackImage = product?.images[0] || slide.collection?.image || '';

  useEffect(() => {
    if (!paused && slides.length > 1) {
      const timer = window.setInterval(() => {
        setActiveIndex((current) => (current + 1) % slides.length);
      }, 5000);
      return () => window.clearInterval(timer);
    }
  }, [paused, slides.length]);

  useEffect(() => {
    setActiveIndex((current) => current % slides.length);
  }, [slides.length]);

  useEffect(() => {
    setImageSource(slide.image || fallbackImage);
  }, [safeActiveIndex, fallbackImage, slide.image, slide.product]);

  const changeSlide = (direction: -1 | 1) => {
    setActiveIndex((current) => (current + direction + slides.length) % slides.length);
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const endX = event.changedTouches[0]?.clientX;
    if (touchStartX.current !== null && endX !== undefined) {
      const distance = endX - touchStartX.current;
      if (Math.abs(distance) > 50) changeSlide(distance > 0 ? -1 : 1);
    }
    touchStartX.current = null;
  };

  return (
    <div
      className="relative left-1/2 w-screen max-w-none -translate-x-1/2"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="group relative block h-[78vh] min-h-[520px] max-h-[900px] overflow-hidden bg-nova-100">
        <Link
          to={slide.href}
          aria-label={`View ${product?.name || slide.title || slide.collection?.name} details`}
          className="absolute inset-0 z-0"
        >
          <AnimatePresence mode="sync" initial={false}>
            {imageSource && (
              <motion.img
                key={`${safeActiveIndex}-${imageSource}`}
                src={imageSource}
                alt={product?.name || slide.title || slide.collection?.name || 'Featured item'}
                onError={() => setImageSource((current) => current !== fallbackImage ? fallbackImage : '')}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6 }}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
              />
            )}
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/65" />
          <div className="absolute left-5 top-6 max-w-2xl text-white md:left-10 md:top-10">
            {slide.title && (
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/75 md:text-sm">
                {slide.title}
              </p>
            )}
            <h3 className="mt-2 text-2xl font-semibold md:text-4xl">
              {product?.name || slide.collection?.name || slide.title}
            </h3>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/80 md:text-base">
              {product ? (product.shortDescription || product.description) : (slide.description || slide.collection?.description)}
            </p>
            {!product && (
              <span className="mt-5 inline-flex items-center gap-2 border border-white/80 px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] transition-colors hover:bg-white hover:text-nova-950">
                {slide.buttonLabel || 'Explore collection'}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
          </div>
        </Link>

        <div className="absolute bottom-4 right-3 z-20 flex items-center gap-2 sm:right-5 md:bottom-8 md:right-8">
          <div className="mr-1 flex items-center gap-2 sm:mr-2" role="group" aria-label="Choose featured slide">
            {slides.map((item, index) => (
              <button
                key={`${item.destinationType}-${item.productId || item.collectionId}`}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Show featured slide ${index + 1}`}
                aria-pressed={safeActiveIndex === index}
                className={`h-2 rounded-full transition-all ${safeActiveIndex === index ? 'w-7 bg-white' : 'w-2 bg-white/60 hover:bg-white'}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => changeSlide(-1)}
            aria-label="Previous featured slide"
            className="flex h-10 w-10 items-center justify-center border border-white/60 text-white transition-colors hover:bg-white hover:text-nova-950"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => changeSlide(1)}
            aria-label="Next featured slide"
            className="flex h-10 w-10 items-center justify-center border border-white/60 text-white transition-colors hover:bg-white hover:text-nova-950"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { content } = useSiteContent();
  const { home } = content;
  const heroSlides = home.heroSlides;
  const topPicksSlides = resolveTopPickSlides(home.topPicks);
  const [activeHeroSlide, setActiveHeroSlide] = useState(0);
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroY = useTransform(scrollYProgress, [0, 1], ['0%', '30%']);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  const featuredItems = getFeaturedProducts();
  const bestsellers = getBestsellers().slice(0, 5);
  const newArrivals = getNewArrivals().slice(0, 6);
  const saleItems = getSaleProducts();

  useEffect(() => {
    setActiveHeroSlide((current) => current % heroSlides.length);
  }, [heroSlides.length]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveHeroSlide((current) => (current + 1) % heroSlides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="bg-white">
      {/* HERO — Cinematic three-slide carousel */}
      <section ref={heroRef} className="relative w-full h-[88vh] min-h-[600px] flex items-end overflow-hidden">
        <motion.div style={{ y: heroY }} className="absolute inset-0">
          <AnimatePresence initial={false} mode="sync">
            {heroSlides[activeHeroSlide].image && (
              <motion.img
                key={activeHeroSlide}
                src={heroSlides[activeHeroSlide].image}
                alt={heroSlides[activeHeroSlide].headline.replace(/\n/g, ' ')}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.8 }}
                className="absolute inset-0 w-full h-[120%] object-cover"
              />
            )}
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10" />
        </motion.div>

        <motion.div style={{ opacity: heroOpacity }} className="relative section-padding pb-32 md:pb-36 pt-32 w-full">
          <div className="max-w-4xl">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeHeroSlide}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35 }}
              >
                <p className="mb-5 text-xs md:text-sm uppercase tracking-[0.25em] text-white/75 font-medium">
                  {heroSlides[activeHeroSlide].eyebrow}
                </p>
                <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white leading-[0.98] tracking-tight drop-shadow-lg">
                  {heroSlides[activeHeroSlide].headline.split('\n').map((line, index) => (
                    <span className="block" key={`${index}-${line}`}>{line}</span>
                  ))}
                </h1>
                <Link
                  to={`/shop?category=${encodeURIComponent(heroSlides[activeHeroSlide].category)}`}
                  className="group mt-8 inline-flex items-center gap-3 bg-white text-nova-950 px-7 py-3.5 text-sm font-semibold tracking-wide hover:bg-nova-100 transition-colors duration-300"
                >
                  {heroSlides[activeHeroSlide].action}
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>

        <div className="absolute bottom-6 right-4 md:bottom-8 md:right-12 flex items-center gap-3 rounded-full border border-white/20 bg-black/25 px-3 py-2 backdrop-blur-md">
          <div className="flex items-center gap-2" role="group" aria-label="Choose hero slide">
            {heroSlides.map((slide, index) => (
              <button
                key={slide.eyebrow}
                type="button"
                onClick={() => setActiveHeroSlide(index)}
                aria-label={`Show slide ${index + 1}`}
                aria-pressed={activeHeroSlide === index}
                className={`h-2 rounded-full transition-all ${activeHeroSlide === index ? 'w-8 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setActiveHeroSlide((current) => (current + heroSlides.length - 1) % heroSlides.length)}
            aria-label="Previous hero slide"
            className="w-10 h-10 border border-white/50 text-white flex items-center justify-center hover:bg-white hover:text-nova-950 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveHeroSlide((current) => (current + 1) % heroSlides.length)}
            aria-label="Next hero slide"
            className="w-10 h-10 border border-white/50 text-white flex items-center justify-center hover:bg-white hover:text-nova-950 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2, duration: 1 }}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        >
          <span className="text-[10px] uppercase tracking-[0.2em] text-white/50">Scroll</span>
          <div className="w-px h-8 bg-white/30 relative overflow-hidden">
            <motion.div
              animate={{ y: ['-100%', '100%'] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
              className="absolute w-full h-1/2 bg-white/80"
            />
          </div>
        </motion.div>
      </section>

      {/* BRAND MARQUEE */}
      <section className="border-y border-nova-200 bg-nova-50 overflow-hidden py-5">
        <motion.div
          animate={{ x: ['0%', '-50%'] }}
          transition={{ repeat: Infinity, duration: 30, ease: 'linear' }}
          className="flex whitespace-nowrap gap-12"
        >
          {Array(2).fill(null).map((_, setIdx) => (
            <div key={setIdx} className="flex items-center gap-12">
              {home.marquee.map((text) => (
                <span key={text} className="text-xs uppercase tracking-[0.2em] text-nova-500 font-medium flex items-center gap-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-nova-300" />
                  {text}
                </span>
              ))}
            </div>
          ))}
        </motion.div>
      </section>

      {/* CATEGORIES — Editorial asymmetric grid */}
      <section className="section-padding py-20 lg:py-28">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12"
        >
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-nova-400 font-medium mb-3">{home.categoriesEyebrow}</p>
            <h2 className="text-3xl md:text-4xl font-bold text-nova-950 tracking-tight">{home.categoriesTitle}</h2>
          </div>
          <Link to="/shop" className="group inline-flex items-center gap-2 text-sm font-medium text-nova-700 hover:text-nova-950 transition-colors">
            {home.categoriesAction}
            <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </Link>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          {categories.map((cat, i) => (
            <motion.div
              key={cat.id}
              custom={i}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className={`group relative overflow-hidden cursor-pointer ${i === 0 ? 'md:col-span-2 md:row-span-2' : ''}`}
            >
              <Link to={`/shop?category=${encodeURIComponent(cat.name)}`} className="block h-full">
                <div className={`relative overflow-hidden bg-nova-100 ${i === 0 ? 'aspect-[4/5] md:aspect-auto md:h-full' : 'aspect-[3/4]'}`}>
                  {cat.image && (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      loading="lazy"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80 group-hover:opacity-90 transition-opacity" />
                  <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6">
                    <h3 className={`font-semibold text-white ${i === 0 ? 'text-xl md:text-2xl' : 'text-base md:text-lg'}`}>
                      {cat.name}
                    </h3>
                    <p className={`text-white/70 mt-1 ${i === 0 ? 'text-sm' : 'text-xs'}`}>{cat.description}</p>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* NEW ARRIVALS — Horizontal scroll with editorial feel */}
      <section className="py-20 lg:py-28 bg-nova-50">
        <div className="product-section-padding">
          <div className="mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-nova-400 font-medium mb-3">{home.arrivalsEyebrow}</p>
              <h2 className="text-3xl md:text-4xl font-bold text-nova-950 tracking-tight">{home.arrivalsTitle}</h2>
            </div>
          </div>
          <ProductGrid
            products={newArrivals}
            ariaLabel="New arrivals"
            viewAll={{ to: '/shop?filter=new', label: 'View all new arrivals' }}
          />
        </div>
      </section>

      {/* BESTSELLERS — Horizontal product carousel */}
      <section className="py-20 lg:py-28 bg-nova-50">
        <div className="product-section-padding">
          <div className="mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-nova-400 font-medium mb-3">Most Loved</p>
              <h2 className="text-3xl md:text-4xl font-bold text-nova-950 tracking-tight">Best Sellers</h2>
            </div>
          </div>
          <ProductGrid
            products={bestsellers}
            ariaLabel="Best sellers"
            viewAll={{ to: '/shop?filter=bestsellers', label: 'View all best sellers' }}
          />
        </div>
      </section>

      {topPicksSlides.length > 0 && (
        <section className="py-20 lg:py-28">
          <div className="section-padding mb-10 text-center">
            <h2 className="text-3xl font-bold tracking-tight text-nova-950 md:text-4xl">TOP PICKS FOR YOU</h2>
            <p className="mt-3 text-sm text-nova-500 md:text-base">A selection of exceptional styles you’ll love</p>
          </div>
          <TopPicksCarousel slides={topPicksSlides} />
        </section>
      )}

      {/* FEATURED PRODUCTS — Uses the Featured flag set in the admin */}
      {featuredItems.length > 0 && (
        <section className="py-20 lg:py-28 bg-nova-50">
          <div className="product-section-padding mb-10">
            <h2 className="text-3xl md:text-4xl font-bold text-nova-950 tracking-tight">{home.productsTitle}</h2>
          </div>
          <div className="product-section-padding">
            <ProductGrid
              products={featuredItems}
              ariaLabel="Featured products"
              viewAll={{ to: '/shop?filter=featured', label: 'View all featured' }}
            />
          </div>
        </section>
      )}

      {/* SALE SECTION */}
      {saleItems.length > 0 && (
        <section className="py-20 lg:py-28 bg-nova-50">
          <div className="product-section-padding mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-red-500 font-medium mb-3">{home.saleEyebrow}</p>
              <h2 className="text-3xl md:text-4xl font-bold text-nova-950 tracking-tight">{home.saleTitle}</h2>
            </div>
          </div>

          <div className="product-section-padding">
            <ProductGrid
              products={saleItems}
              ariaLabel="On sale products"
              viewAll={{ to: '/offers', label: home.saleAction }}
            />
          </div>
        </section>
      )}
    </div>
  );
}
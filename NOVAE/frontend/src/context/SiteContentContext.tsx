import { createContext, useContext } from 'react';
import { faqs, products } from '@/data/products';

export type HomeSlide = {
  image: string;
  eyebrow: string;
  headline: string;
  action: string;
  category: string;
};

export type HomeTopPickSlide = {
  image: string;
  title: string;
  description: string;
  buttonLabel: string;
  enabled: boolean;
  destinationType: 'product' | 'collection';
  productId: string;
  collectionId: string;
};

export type SiteContent = {
  brandName: string;
  navigation: { shop: string; offers: string; about: string; search: string; cart: string };
  footer: { copyright: string; tagline: string };
  home: {
    heroSlides: HomeSlide[];
    marquee: string[];
    topPicks: HomeTopPickSlide[];
    categoriesEyebrow: string;
    categoriesTitle: string;
    categoriesAction: string;
    arrivalsEyebrow: string;
    arrivalsTitle: string;
    productsTitle: string;
    saleEyebrow: string;
    saleTitle: string;
    saleAction: string;
    newsletterEyebrow: string;
    newsletterTitle: string;
    newsletterDescription: string;
    newsletterDisclaimer: string;
  };
  about: {
    heroImage: string;
    heroEyebrow: string;
    heroTitle: string;
    philosophyTitle: string;
    philosophyBody: string;
    valuesTitle: string;
    values: { title: string; description: string }[];
    stats: { value: string; label: string }[];
    sustainabilityTitle: string;
    sustainabilityBody: string;
    sustainabilityAction: string;
  };
  faq: {
    title: string;
    subtitle: string;
    categories: { title: string; questions: { question: string; answer: string }[] }[];
  };
  offers: { eyebrow: string; title: string; description: string; productsTitle: string };
  pages: {
    shop: { eyebrow: string; allProductsTitle: string; emptyTitle: string; emptyAction: string; searchPlaceholder: string };
    cart: { title: string; emptyTitle: string; emptyDescription: string; recommendedTitle: string };
    checkout: { emptyTitle: string; emptyDescription: string; steps: string[]; contactTitle: string; shippingTitle: string; paymentTitle: string; reviewTitle: string; summaryTitle: string };
    account: { title: string };
    wishlist: { title: string; emptyTitle: string; emptyDescription: string };
    order: { title: string; continueShopping: string; account: string };
    product: { notFound: string; backToShop: string; detailsTitle: string; shippingTitle: string; specificationsTitle: string };
  };
  contact: {
    title: string;
    subtitle: string;
    primaryEmail: string;
    supportEmail: string;
    phone: string;
    address: string;
    hours: string;
  };
};

export const defaultSiteContent: SiteContent = {
  brandName: 'NADEEM AHMAD',
  navigation: { shop: 'Shop', offers: 'Offers', about: 'About', search: 'Search', cart: 'Cart' },
  footer: {
    copyright: 'Novae. All rights reserved.',
    tagline: 'Thoughtfully selected pieces for a more considered everyday.',
  },
  home: {
    heroSlides: [
      {
        image: '/images/Product3/Gemini_Generated_Image_nej0mmnej0mmnej0-Winter%20Khaddi-Slide1.jfif',
        eyebrow: 'Find your point of view',
        headline: 'Winter\nArrivals',
        action: 'Explore the Collection',
        category: 'Winter Khaddi',
      },
      {
        image: '/images/Product3/Gemini_Generated_Image_xk2ixmxk2ixmxk2iRoyal-Khaddi-Slide2.jfif',
        eyebrow: 'Made for every season',
        headline: 'Royal Legacy\nof Khaddi',
        action: 'Explore the Collection',
        category: 'Royal Khaddi',
      },
      {
        image: '/images/Product3/Gemini_Generated_Image_1xh2061xh2061xh2-WinterGoli-slide3.jfif',
        eyebrow: 'Curated for the way you live',
        headline: 'The Essence of\nWinter Elegance',
        action: 'Explore the Collection',
        category: 'Winter Goli',
      },
    ],
    marquee: ['Timeless Design', 'Sustainable Materials', 'Artisan Crafted', 'PREMIUM KHADDAR QUALITY', 'EXCELLENCE YOU CAN FEEL'],
    topPicks: [
      { image: '/images/Product4/Gemini_Generated_Image_26ixi226ixi226ix.jfif', title: 'Essential Oversized Jacket', description: '', buttonLabel: 'Shop now', enabled: false, destinationType: 'product', productId: '', collectionId: '' },
      { image: '/images/Product4/Gemini_Generated_Image_wu6tizwu6tizwu6t.jfif', title: 'Minimal Cotton Overshirt', description: '', buttonLabel: 'Shop now', enabled: false, destinationType: 'product', productId: '', collectionId: '' },
      { image: '/images/Product4/Gemini_Generated_Image_wwtexgwwtexgwwte.jfif', title: 'Everyday Knit Sweater', description: '', buttonLabel: 'Shop now', enabled: false, destinationType: 'product', productId: '', collectionId: '' },
    ],
    categoriesEyebrow: 'Browse',
    categoriesTitle: 'The Collections',
    categoriesAction: 'Shop all products',
    arrivalsEyebrow: 'Fresh Drops',
    arrivalsTitle: 'New Arrivals',
    productsTitle: 'Featured Products',
    saleEyebrow: 'Limited Time',
    saleTitle: 'On Sale',
    saleAction: 'View all offers',
    newsletterEyebrow: 'Stay in the loop',
    newsletterTitle: 'Join the inner circle',
    newsletterDescription: 'Be the first to access new drops, exclusive offers, and stories behind the products.',
    newsletterDisclaimer: 'No spam. Unsubscribe anytime.',
  },
  about: {
    heroImage: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=1920&h=1080&fit=crop',
    heroEyebrow: 'Our Story',
    heroTitle: 'Curated for the way you live.',
    philosophyTitle: 'Our Philosophy',
    philosophyBody: 'NOVAÉ was born from a simple belief: that the objects we surround ourselves with should be thoughtful, beautiful, and built to last. We curate products that combine timeless design with everyday functionality, creating a collection that elevates modern living without excess.',
    valuesTitle: 'Our Values',
    values: [
      { title: 'Quality First', description: 'We partner with artisans and manufacturers who share our commitment to exceptional craftsmanship.' },
      { title: 'Sustainability', description: 'From materials to packaging, we prioritize environmentally responsible choices at every step.' },
      { title: 'Community', description: 'We believe in building lasting relationships with our customers and the makers behind our products.' },
      { title: 'Global Curation', description: 'We source from around the world, bringing together the best design from diverse cultures.' },
    ],
    stats: [
      { value: '36+', label: 'Curated Products' },
      { value: '15+', label: 'Partner Countries' },
      { value: '50K+', label: 'Happy Customers' },
      { value: '4.9', label: 'Average Rating' },
    ],
    sustainabilityTitle: 'Our Commitment to Sustainability',
    sustainabilityBody: 'We believe luxury and responsibility go hand in hand. That is why we work exclusively with partners who meet our rigorous standards for ethical production, fair labor practices, and environmental stewardship. From organic cotton to recycled packaging, every decision reflects our commitment to a better future.',
    sustainabilityAction: 'Shop Responsibly',
  },
  faq: {
    title: 'Frequently Asked Questions',
    subtitle: 'Find answers to common questions',
    categories: faqs.map((category) => ({
      title: category.category,
      questions: category.questions.map((question) => ({ question: question.q, answer: question.a })),
    })),
  },
  offers: {
    eyebrow: 'Limited Time',
    title: 'Summer Sale',
    description: 'Up to 25% off on selected items',
    productsTitle: 'Sale Products',
  },
  pages: {
    shop: { eyebrow: 'Shop', allProductsTitle: 'All Products', emptyTitle: 'No products found.', emptyAction: 'View all products', searchPlaceholder: 'Search products' },
    cart: { title: 'Shopping Cart', emptyTitle: 'Your cart is empty', emptyDescription: 'Discover our curated collection and find something you love.', recommendedTitle: 'Recommended for You' },
    checkout: {
      emptyTitle: 'Your cart is empty',
      emptyDescription: 'Add some items before checking out.',
      steps: ['Information', 'Shipping', 'Payment', 'Review'],
      contactTitle: 'Contact Information',
      shippingTitle: 'Shipping Method',
      paymentTitle: 'Payment Method',
      reviewTitle: 'Review Order',
      summaryTitle: 'Order Summary',
    },
    account: { title: 'My account' },
    wishlist: { title: 'My Wishlist', emptyTitle: 'Your wishlist is empty', emptyDescription: 'Save items you love for later.' },
    order: { title: 'Your order', continueShopping: 'Continue shopping', account: 'My account' },
    product: { notFound: 'Product not found.', backToShop: 'Back to Shop', detailsTitle: 'Product Details', shippingTitle: 'Shipping & Returns', specificationsTitle: 'Specifications' },
  },
  contact: {
    title: 'Get in Touch',
    subtitle: 'We would love to hear from you',
    primaryEmail: 'hello@novae.com',
    supportEmail: 'support@novae.com',
    phone: '+1 (555) 123-4567',
    address: '123 Design District\nNew York, NY 10001',
    hours: 'Mon - Fri: 9am - 6pm\nSat: 10am - 4pm',
  },
};

type SiteContentContextValue = {
  content: SiteContent;
  setContent: (content: SiteContent) => void;
};

export const SiteContentContext = createContext<SiteContentContextValue | null>(null);

export function useSiteContent() {
  const context = useContext(SiteContentContext);
  if (!context) throw new Error('useSiteContent must be used inside the site content provider.');
  return context;
}

export function mergeSiteContent(saved: Partial<SiteContent> | null): SiteContent {
  if (!saved) return defaultSiteContent;
  const savedSlides = (saved.home as any)?.topPicks;
  const topPicks = Array.isArray(savedSlides)
    ? savedSlides.map((slide: any, index: number): HomeTopPickSlide => {
        const defaults = defaultSiteContent.home.topPicks[index] ?? defaultSiteContent.home.topPicks[0];
        const legacyProduct = products.find((product) => product.slug === slide.productSlug);
        const productId = slide.productId || legacyProduct?.id || '';
        const collectionId = slide.collectionId || '';
        return {
          image: slide.image ?? defaults.image,
          title: slide.title ?? defaults.title,
          description: slide.description ?? '',
          buttonLabel: slide.buttonLabel ?? defaults.buttonLabel,
          enabled: slide.enabled ?? Boolean(productId || collectionId),
          destinationType: slide.destinationType ?? (collectionId ? 'collection' : 'product'),
          productId,
          collectionId,
        };
      })
    : defaultSiteContent.home.topPicks;
  return {
    ...defaultSiteContent,
    ...saved,
    navigation: { ...defaultSiteContent.navigation, ...saved.navigation },
    footer: { ...defaultSiteContent.footer, ...saved.footer },
    home: { ...defaultSiteContent.home, ...saved.home, topPicks },
    about: { ...defaultSiteContent.about, ...saved.about },
    faq: { ...defaultSiteContent.faq, ...saved.faq },
    offers: { ...defaultSiteContent.offers, ...saved.offers },
    pages: {
      ...defaultSiteContent.pages,
      ...saved.pages,
      shop: { ...defaultSiteContent.pages.shop, ...saved.pages?.shop },
      cart: { ...defaultSiteContent.pages.cart, ...saved.pages?.cart },
      checkout: { ...defaultSiteContent.pages.checkout, ...saved.pages?.checkout },
      account: { ...defaultSiteContent.pages.account, ...saved.pages?.account },
      wishlist: { ...defaultSiteContent.pages.wishlist, ...saved.pages?.wishlist },
      order: { ...defaultSiteContent.pages.order, ...saved.pages?.order },
      product: { ...defaultSiteContent.pages.product, ...saved.pages?.product },
    },
    contact: { ...defaultSiteContent.contact, ...saved.contact },
  };
}

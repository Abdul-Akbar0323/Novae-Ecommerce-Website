import {api} from '@/lib/api';
import { Category, Product, Review, Order } from '@/types';

export const heroImages = {
  hero: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1920&h=1080&fit=crop',
  heroAlt1: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1920&h=1080&fit=crop',
  heroAlt2: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=1920&h=1080&fit=crop',
  heroAlt3: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=1920&h=1080&fit=crop',
  promo: 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=1920&h=800&fit=crop',
  promoAlt1: 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=1920&h=800&fit=crop',
  promoAlt2: 'https://images.unsplash.com/photo-1472851294608-415522f96319?w=1920&h=800&fit=crop',
  about: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=1920&h=1080&fit=crop',
  aboutAlt1: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=1920&h=1080&fit=crop',
  aboutAlt2: 'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=1920&h=1080&fit=crop',
  lifestyle: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=1920&h=1080&fit=crop',
  lifestyleAlt1: 'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?w=1920&h=1080&fit=crop',
  lifestyleAlt2: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=1920&h=1080&fit=crop',
};

export const categories: Category[] = [];

export const collections = [
  { 
    id: 'essentials', 
    name: 'The Essentials', 
    description: 'Foundational pieces for every day', 
    image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&h=600&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1620799140408-67cf0d13bc1b?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=800&h=600&fit=crop',
    ]
  },
  { 
    id: 'urban', 
    name: 'Urban Edit', 
    description: 'City-ready style and function', 
    image: 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=800&h=600&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1514565131-fce0801e5785?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1444723121867-c61267198d6c?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1514565131-fce0801e5785?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1444723121867-c61267198d6c?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1514565131-fce0801e5785?w=800&h=600&fit=crop',
    ]
  },
  { 
    id: 'modern', 
    name: 'Modern Living', 
    description: 'Contemporary home essentials', 
    image: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&h=600&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1580301762395-21ce84d00bc6?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1602928321679-560bb453f190?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1608571423902-eed4a5ed8108?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1603006905003-be475563bc59?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1563861826100-9cb868fdbe1c?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1509048191080-d2984bad6ae5?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1513506003901-1e6a229e2d48?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1540932296774-3ed6d23f9b58?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1601049541289-9cb868fdbe19?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=800&h=600&fit=crop',
    ]
  },
  { 
    id: 'tech', 
    name: 'Everyday Tech', 
    description: 'Technology that simplifies life', 
    image: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=800&h=600&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1531297424006-db9b9ac5a7d5?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1550009158-9ebf69056955?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1588508065123-287b28e013da?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1498049860654-af1a5c5668ba?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1613040809024-b4ef7ba99bc3?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1599669454699-248893623440?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1558537348-c0f8e733989d?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1612444530582-fc66183b16f7?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1595225476474-87563907a212?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1618384887929-92ec4c1e72e1?w=800&h=600&fit=crop',
    ]
  },
  { 
    id: 'selfcare', 
    name: 'Self Care', 
    description: 'Rituals for wellbeing', 
    image: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&h=600&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1515377905703-c4788e51af15?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1544161515-4be289fbecef?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1600334089648-b0d9d3028eb2?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1601049541289-9cb868fdbe19?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1570194065650-d99fb4b38b15?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1602928321679-560bb453f190?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1608571423902-eed4a5ed8108?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1603006905003-be475563bc59?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1515377905703-c4788e51af15?w=800&h=600&fit=crop',
    ]
  },
  { 
    id: 'travel', 
    name: 'Travel Edit', 
    description: 'Adventure-ready essentials', 
    image: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800&h=600&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1503220317375-aaad61436b1b?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1530789253388-582c481c54b0?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1523906834684-a7c7b0eea44c?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1506929562872-bb421503ef21?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1499678123379-43f253293144?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1488085068223-6e93f5d8a4a2?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1503220317375-aaad61436b1b?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1530789253388-582c481c54b0?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1523906834684-a7c7b0eea44c?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1506929562872-bb421503ef21?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1499678123379-43f253293144?w=800&h=600&fit=crop',
    ]
  },
];

export let products: Product[] = [];
export let reviews: Review[] = [];
export async function loadCatalogue() {
 const data = await api('/catalogue');
 products = data.products; reviews = data.reviews;
 categories.splice(0, categories.length, ...data.categories);
 collections.splice(0, collections.length, ...data.collections);
}

export const faqs = [
  {
    category: 'Orders',
    questions: [
      { q: 'How do I place an order?', a: 'Simply browse our collection, select your desired items, choose size and color if applicable, and click "Add to Cart". When you are ready, proceed to checkout and follow the steps to complete your purchase.' },
      { q: 'Can I modify or cancel my order?', a: 'You can modify or cancel your order within 1 hour of placing it. After that, we begin processing and shipping preparations. Contact our customer service team for assistance.' },
      { q: 'How do I track my order?', a: 'Once your order ships, you will receive an email with a tracking number. You can also view order status in your account under "Orders".' },
    ],
  },
  {
    category: 'Shipping',
    questions: [
      { q: 'What shipping options are available?', a: 'We offer Standard Delivery (5-7 business days) for PKR 300. Free standard shipping is available on eligible orders.' },
      { q: 'Do you ship internationally?', a: 'Yes, we ship to over 50 countries worldwide. International shipping rates and delivery times vary by destination.' },
      { q: 'How long does shipping take?', a: 'Standard delivery takes 5-7 business days. International orders may take 7-14 business days.' },
    ],
  },
  {
    category: 'Returns',
    questions: [
      { q: 'What is your return policy?', a: 'We accept returns within 30 days of delivery. Items must be unused, in original packaging, with all tags attached. Sale items can be returned within 14 days.' },
      { q: 'How do I initiate a return?', a: 'Log into your account, go to "Orders", select the order you want to return, and click "Return Items". Follow the instructions to generate a prepaid return label.' },
      { q: 'When will I receive my refund?', a: 'Refunds are processed within 3-5 business days of receiving your return. The funds will appear in your account within 5-10 business days depending on your payment method.' },
    ],
  },
  {
    category: 'Payments',
    questions: [
      { q: 'What payment methods do you accept?', a: 'We accept all major credit cards (Visa, Mastercard, Amex), PayPal, Apple Pay, Google Pay, and Cash on Delivery in select regions.' },
      { q: 'Is my payment information secure?', a: 'Absolutely. We use industry-standard SSL encryption and never store your full credit card details. All payments are processed through secure, PCI-compliant gateways.' },
      { q: 'Can I use multiple payment methods?', a: 'Currently, we only accept one payment method per order. You cannot split payment between multiple cards or methods.' },
    ],
  },
  {
    category: 'Products',
    questions: [
      { q: 'Are your products authentic?', a: 'Yes, all products sold on NOVAÉ are 100% authentic and sourced directly from brands or authorized distributors.' },
      { q: 'How do I find my size?', a: 'Each product page includes a detailed size guide. For clothing, we provide measurements in inches and centimeters. When in doubt, we recommend sizing up.' },
      { q: 'Do products come with a warranty?', a: 'Electronics come with a 1-year manufacturer warranty. Other products are covered by our quality guarantee. Contact us if you experience any issues.' },
    ],
  },
  {
    category: 'Account',
    questions: [
      { q: 'How do I create an account?', a: 'Click the account icon in the header and select "Sign Up". Enter your email, create a password, and fill in your details. You will receive a confirmation email to verify your account.' },
      { q: 'How do I reset my password?', a: 'On the login page, click "Forgot Password". Enter your email address and we will send you a link to reset your password.' },
      { q: 'Can I save multiple addresses?', a: 'Yes, you can save multiple shipping and billing addresses in your account settings for faster checkout.' },
    ],
  },
];

export const getProductBySlug = (slug: string): Product | undefined => {
  return products.find(p => p.slug === slug);
};

export const getProductsByCategory = (category: string): Product[] => {
  return products.filter(p => p.category === category);
};

export const getProductsByCollection = (collection: string): Product[] => {
  return products.filter(p => p.collection.includes(collection));
};

export const getFeaturedProducts = (): Product[] => {
  return newestFirst(products.filter(p => p.featured));
};

export const getBestsellers = (): Product[] => {
  return newestFirst(products.filter(p => p.bestseller));
};

export const getNewArrivals = (): Product[] => {
  return newestFirst(products.filter(p => p.newArrival));
};

export const getSaleProducts = (): Product[] => {
  return newestFirst(products.filter(p => p.onSale || p.discount !== null));
};

const newestFirst = (items: Product[]): Product[] =>
  [...items].sort((a, b) => {
    const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return bTime - aTime;
  });

export const getRelatedProducts = (productId: string, limit: number = 4): Product[] => {
  const product = products.find(p => p.id === productId);
  if (!product) return [];
  return products
    .filter(p => p.id !== productId && (p.category === product.category || p.collection.some(c => product.collection.includes(c))))
    .slice(0, limit);
};

export const getProductReviews = (productId: string): Review[] => {
  return reviews.filter(r => r.productId === productId);
};
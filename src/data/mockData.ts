import type { Product, Category, Review, SiteContent, Coupon } from '@/types';

export const categories: Category[] = [
  { id: '1', name: 'ইলেকট্রনিক্স', slug: 'electronics', icon: 'Smartphone', productCount: 24, isActive: true, sortOrder: 1 },
  { id: '2', name: 'ফ্যাশন', slug: 'fashion', icon: 'Shirt', productCount: 36, isActive: true, sortOrder: 2 },
  { id: '3', name: 'হোম & কিচেন', slug: 'home-kitchen', icon: 'Home', productCount: 18, isActive: true, sortOrder: 3 },
  { id: '4', name: 'বিউটি', slug: 'beauty', icon: 'Sparkles', productCount: 15, isActive: true, sortOrder: 4 },
  { id: '5', name: 'স্পোর্টস', slug: 'sports', icon: 'Dumbbell', productCount: 12, isActive: true, sortOrder: 5 },
  { id: '6', name: 'বই', slug: 'books', icon: 'BookOpen', productCount: 30, isActive: true, sortOrder: 6 },
  { id: '7', name: 'গ্রোসারি', slug: 'grocery', icon: 'ShoppingBasket', productCount: 20, isActive: true, sortOrder: 7 },
  { id: '8', name: 'বেবি & কিডস', slug: 'baby-kids', icon: 'Baby', productCount: 22, isActive: true, sortOrder: 8 },
];

const IMG = 'https://images.unsplash.com/';

export const products: Product[] = [
  {
    id: '1', name: 'ওয়্যারলেস ব্লুটুথ ইয়ারবাড', slug: 'wireless-bluetooth-earbuds',
    description: 'উচ্চমানের সাউন্ড কোয়ালিটি, নয়েজ ক্যান্সেলেশন, ১২ ঘণ্টা ব্যাটারি লাইফ। IPX5 ওয়াটারপ্রুফ, টাচ কন্ট্রোল সহ আধুনিক ডিজাইন।',
    shortDescription: 'নয়েজ ক্যান্সেলেশন ইয়ারবাড',
    price: 899, originalPrice: 1499, images: [`${IMG}photo-1590658268037-6bf12f032f55?w=600`],
    media: [
      { type: 'image', url: `${IMG}photo-1590658268037-6bf12f032f55?w=600` },
      { type: 'youtube', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', thumbnail: `${IMG}photo-1590658268037-6bf12f032f55?w=300` },
    ],
    category: 'ইলেকট্রনিক্স', categorySlug: 'electronics',
    stock: 45, sku: 'EAR-001', isFeatured: true, isTrending: true, isBestSeller: true, isNewArrival: false, isFlashSale: true,
    flashSaleEndDate: '2026-03-15T23:59:59', rating: 4.5, reviewCount: 128, tags: ['earbuds', 'bluetooth', 'wireless'],
    specifications: [{ key: 'ব্যাটারি', value: '১২ ঘণ্টা' }, { key: 'সংযোগ', value: 'Bluetooth 5.3' }, { key: 'ওয়াটারপ্রুফ', value: 'IPX5' }],
    createdAt: '2026-01-01', updatedAt: '2026-03-01',
  },
  {
    id: '2', name: 'প্রিমিয়াম কটন পোলো শার্ট', slug: 'premium-cotton-polo',
    description: '১০০% কটন প্রিমিয়াম পোলো শার্ট। আরামদায়ক ফিটিং, দীর্ঘস্থায়ী রং। সব সিজনে পরার উপযুক্ত।',
    price: 599, originalPrice: 899, images: [`${IMG}photo-1625910513413-5fc421e0a06c?w=600`],
    category: 'ফ্যাশন', categorySlug: 'fashion',
    variants: [
      { id: 'v1', size: 'M', color: 'নেভি', colorHex: '#1a237e', stock: 10 },
      { id: 'v2', size: 'L', color: 'নেভি', colorHex: '#1a237e', stock: 8 },
      { id: 'v3', size: 'XL', color: 'সাদা', colorHex: '#ffffff', stock: 5 },
    ],
    stock: 23, isFeatured: true, isTrending: false, isBestSeller: true, isNewArrival: false, isFlashSale: false,
    rating: 4.3, reviewCount: 67, tags: ['polo', 'shirt', 'cotton'],
    specifications: [{ key: 'ম্যাটেরিয়াল', value: '১০০% কটন' }, { key: 'ফিট', value: 'রেগুলার' }],
    createdAt: '2026-01-15', updatedAt: '2026-02-20',
  },
  {
    id: '3', name: 'স্মার্ট ওয়াচ ফিটনেস ট্র্যাকার', slug: 'smart-watch-fitness-tracker',
    description: 'হার্ট রেট মনিটর, স্লিপ ট্র্যাকিং, ১০+ স্পোর্টস মোড। ওয়াটারপ্রুফ, ৭ দিন ব্যাটারি।',
    price: 1299, originalPrice: 2199, images: [`${IMG}photo-1523275335684-37898b6baf30?w=600`],
    category: 'ইলেকট্রনিক্স', categorySlug: 'electronics',
    stock: 18, isFeatured: true, isTrending: true, isBestSeller: false, isNewArrival: true, isFlashSale: true,
    flashSaleEndDate: '2026-03-15T23:59:59', rating: 4.6, reviewCount: 89, tags: ['smartwatch', 'fitness'],
    specifications: [{ key: 'ডিসপ্লে', value: '1.7" AMOLED' }, { key: 'ব্যাটারি', value: '৭ দিন' }],
    createdAt: '2026-02-01', updatedAt: '2026-03-05',
  },
  {
    id: '4', name: 'নন-স্টিক কুকওয়্যার সেট (৫ পিস)', slug: 'nonstick-cookware-set',
    description: 'প্রিমিয়াম নন-স্টিক কুকওয়্যার সেট। ৫টি পিস - ফ্রাই প্যান, সসপ্যান, কড়াই সহ।',
    price: 1899, originalPrice: 2999, images: [`${IMG}photo-1556909114-f6e7ad7d3136?w=600`],
    category: 'হোম & কিচেন', categorySlug: 'home-kitchen',
    stock: 12, isFeatured: false, isTrending: false, isBestSeller: true, isNewArrival: false, isFlashSale: false,
    rating: 4.4, reviewCount: 45, tags: ['cookware', 'kitchen'],
    createdAt: '2026-01-10', updatedAt: '2026-02-15',
  },
  {
    id: '5', name: 'ভিটামিন সি ফেস সিরাম', slug: 'vitamin-c-face-serum',
    description: '২০% ভিটামিন সি সিরাম। ব্রাইটেনিং, অ্যান্টি-এজিং, হায়ালুরোনিক অ্যাসিড সহ।',
    price: 450, originalPrice: 650, images: [`${IMG}photo-1620916566398-39f1143ab7be?w=600`],
    category: 'বিউটি', categorySlug: 'beauty',
    stock: 60, isFeatured: true, isTrending: true, isBestSeller: false, isNewArrival: true, isFlashSale: false,
    rating: 4.7, reviewCount: 210, tags: ['serum', 'skincare', 'vitamin-c'],
    createdAt: '2026-02-20', updatedAt: '2026-03-08',
  },
  {
    id: '6', name: 'যোগা ম্যাট (৬মিমি)', slug: 'yoga-mat-6mm',
    description: 'প্রিমিয়াম TPE যোগা ম্যাট, নন-স্লিপ, ইকো-ফ্রেন্ডলি। ক্যারি স্ট্র্যাপ সহ।',
    price: 799, originalPrice: 1200, images: [`${IMG}photo-1592432678016-e910b452f9a2?w=600`],
    category: 'স্পোর্টস', categorySlug: 'sports',
    stock: 3, isFeatured: false, isTrending: false, isBestSeller: false, isNewArrival: true, isFlashSale: true,
    flashSaleEndDate: '2026-03-15T23:59:59', rating: 4.2, reviewCount: 33, tags: ['yoga', 'fitness', 'mat'],
    createdAt: '2026-03-01', updatedAt: '2026-03-10',
  },
  {
    id: '7', name: 'পাওয়ার ব্যাংক ২০০০০mAh', slug: 'power-bank-20000mah',
    description: '২০০০০mAh পাওয়ার ব্যাংক, ২২.৫W ফাস্ট চার্জিং, ডুয়াল USB পোর্ট।',
    price: 1099, originalPrice: 1599, images: [`${IMG}photo-1609091839311-d5365f9ff1c5?w=600`],
    category: 'ইলেকট্রনিক্স', categorySlug: 'electronics',
    stock: 30, isFeatured: true, isTrending: false, isBestSeller: true, isNewArrival: false, isFlashSale: false,
    rating: 4.4, reviewCount: 156, tags: ['powerbank', 'charging'],
    createdAt: '2026-01-05', updatedAt: '2026-02-28',
  },
  {
    id: '8', name: 'মেনস ক্যাজুয়াল স্নিকার্স', slug: 'mens-casual-sneakers',
    description: 'আরামদায়ক ক্যাজুয়াল স্নিকার্স, লাইটওয়েট সোল, ব্রিদেবল ম্যাটেরিয়াল।',
    price: 1299, originalPrice: 1899, images: [`${IMG}photo-1542291026-7eec264c27ff?w=600`],
    category: 'ফ্যাশন', categorySlug: 'fashion',
    variants: [
      { id: 'v4', size: '40', stock: 6 },
      { id: 'v5', size: '41', stock: 8 },
      { id: 'v6', size: '42', stock: 4 },
      { id: 'v7', size: '43', stock: 2 },
    ],
    stock: 20, isFeatured: false, isTrending: true, isBestSeller: false, isNewArrival: true, isFlashSale: false,
    rating: 4.1, reviewCount: 42, tags: ['sneakers', 'shoes', 'casual'],
    createdAt: '2026-02-10', updatedAt: '2026-03-05',
  },
  {
    id: '9', name: 'LED ডেস্ক ল্যাম্প', slug: 'led-desk-lamp',
    description: 'আই-কেয়ার LED ডেস্ক ল্যাম্প, ৩ কালার মোড, ১০ ব্রাইটনেস লেভেল। USB চার্জিং পোর্ট সহ।',
    price: 699, originalPrice: 999, images: [`${IMG}photo-1507473885765-e6ed057ab6fe?w=600`],
    category: 'হোম & কিচেন', categorySlug: 'home-kitchen',
    stock: 25, isFeatured: false, isTrending: false, isBestSeller: false, isNewArrival: true, isFlashSale: false,
    rating: 4.3, reviewCount: 28, tags: ['lamp', 'led', 'desk'],
    createdAt: '2026-02-25', updatedAt: '2026-03-07',
  },
  {
    id: '10', name: 'ন্যাচারাল হানি (৫০০গ্রাম)', slug: 'natural-honey-500g',
    description: 'সুন্দরবনের খাঁটি মধু। ১০০% প্রাকৃতিক, কোনো ভেজাল নেই।',
    price: 399, originalPrice: 550, images: [`${IMG}photo-1587049352846-4a222e784d38?w=600`],
    category: 'গ্রোসারি', categorySlug: 'grocery',
    stock: 50, isFeatured: false, isTrending: true, isBestSeller: true, isNewArrival: false, isFlashSale: true,
    flashSaleEndDate: '2026-03-15T23:59:59', rating: 4.8, reviewCount: 312, tags: ['honey', 'organic', 'natural'],
    createdAt: '2026-01-20', updatedAt: '2026-03-01',
  },
  {
    id: '11', name: 'বেবি সফট ব্ল্যাংকেট', slug: 'baby-soft-blanket',
    description: 'অতি নরম মাইক্রোফাইবার বেবি ব্ল্যাংকেট। হাইপোঅ্যালার্জেনিক, মেশিন ওয়াশেবল।',
    price: 499, originalPrice: 799, images: [`${IMG}photo-1555252333-9f8e92e65df9?w=600`],
    category: 'বেবি & কিডস', categorySlug: 'baby-kids',
    stock: 35, isFeatured: false, isTrending: false, isBestSeller: false, isNewArrival: true, isFlashSale: false,
    rating: 4.6, reviewCount: 54, tags: ['baby', 'blanket', 'soft'],
    createdAt: '2026-02-15', updatedAt: '2026-03-05',
  },
  {
    id: '12', name: 'স্টেইনলেস স্টিল ওয়াটার বটল', slug: 'stainless-steel-water-bottle',
    description: 'ডাবল ওয়াল ইনসুলেটেড, ২৪ ঘণ্টা ঠান্ডা / ১২ ঘণ্টা গরম রাখে। ৭৫০ml।',
    price: 549, originalPrice: 799, images: [`${IMG}photo-1602143407151-7111542de6e8?w=600`],
    category: 'স্পোর্টস', categorySlug: 'sports',
    stock: 40, isFeatured: true, isTrending: false, isBestSeller: false, isNewArrival: false, isFlashSale: false,
    rating: 4.5, reviewCount: 76, tags: ['bottle', 'water', 'steel'],
    createdAt: '2026-01-25', updatedAt: '2026-02-20',
  },
];

export const reviews: Review[] = [
  { id: '1', productId: '1', customerName: 'রাহুল আহমেদ', rating: 5, comment: 'অসাধারণ সাউন্ড কোয়ালিটি! দামের তুলনায় অনেক ভালো।', isVerified: true, createdAt: '2026-02-15' },
  { id: '2', productId: '1', customerName: 'সাবরিনা খান', rating: 4, comment: 'ব্যাটারি লাইফ চমৎকার। নয়েজ ক্যান্সেলেশনও ভালো কাজ করে।', isVerified: true, createdAt: '2026-02-20' },
  { id: '3', productId: '2', customerName: 'তানভীর হাসান', rating: 5, comment: 'কাপড়ের মান খুবই ভালো। ফিটিংও পারফেক্ট।', isVerified: true, createdAt: '2026-03-01' },
  { id: '4', productId: '5', customerName: 'ফারহানা ইসলাম', rating: 5, comment: 'স্কিনে অনেক ভালো কাজ করেছে। ২ সপ্তাহে পার্থক্য দেখা গেছে।', isVerified: true, createdAt: '2026-03-05' },
  { id: '5', productId: '10', customerName: 'আমিনুল হক', rating: 5, comment: 'আসল সুন্দরবনের মধু। স্বাদ অসাধারণ!', isVerified: true, createdAt: '2026-02-28' },
  { id: '6', productId: '3', customerName: 'নাফিসা বেগম', rating: 4, comment: 'ফিটনেস ট্র্যাকিং ফিচার খুবই ভালো। দেখতেও সুন্দর।', isVerified: true, createdAt: '2026-03-08' },
];

export const coupons: Coupon[] = [
  { id: '1', code: 'WELCOME10', type: 'percentage', value: 10, minOrderAmount: 500, maxDiscount: 200, usageLimit: 100, usedCount: 23, validFrom: '2026-01-01', validTo: '2026-12-31', isActive: true },
  { id: '2', code: 'SAVE50', type: 'fixed', value: 50, minOrderAmount: 1000, usageLimit: 50, usedCount: 12, validFrom: '2026-03-01', validTo: '2026-03-31', isActive: true },
];

export const siteContent: SiteContent = {
  heroSlides: [
    { id: '1', image: `${IMG}photo-1607082348824-0a96f2a4b9da?w=1200`, title: 'সেরা দামে সেরা পণ্য', subtitle: 'সব ক্যাটাগরিতে ৫০% পর্যন্ত ছাড়', ctaText: 'এখনই কিনুন', ctaLink: '/shop', isActive: true },
    { id: '2', image: `${IMG}photo-1556742049-0cfed4f6a45d?w=1200`, title: 'নতুন কালেকশন এসেছে', subtitle: 'ফ্যাশনে নতুন ট্রেন্ড', ctaText: 'দেখুন', ctaLink: '/shop?cat=fashion', isActive: true },
    { id: '3', image: `${IMG}photo-1505740420928-5e560c06d30e?w=1200`, title: 'ফ্ল্যাশ সেল চলছে!', subtitle: 'সীমিত সময়ের অফার', ctaText: 'অফার দেখুন', ctaLink: '/shop', isActive: true },
  ],
  trustBarItems: [
    { icon: 'Truck', text: 'দ্রুত ডেলিভারি' },
    { icon: 'Banknote', text: 'ক্যাশ অন ডেলিভারি' },
    { icon: 'RefreshCw', text: 'সহজ রিটার্ন' },
    { icon: 'Star', text: '৪.৮+ রেটিং' },
  ],
  contactInfo: {
    phone: '+880 1700-000000',
    email: 'info@immbd.com',
    address: 'ঢাকা, বাংলাদেশ',
    whatsapp: '8801700000000',
    facebook: 'https://facebook.com/imegamart',
    instagram: 'https://instagram.com/imegamart',
  },
  deliveryCharges: {
    insideDhaka: 60,
    outsideDhaka: 120,
    freeDeliveryMinAmount: 2000,
  },
  flashSale: {
    title: '⚡ ফ্ল্যাশ সেল',
    endDate: '2026-03-15T23:59:59',
    isActive: true,
  },
};

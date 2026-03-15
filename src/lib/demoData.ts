/**
 * Fallback demo data for when the PHP backend is unavailable (e.g. Lovable preview).
 * All entries have is_demo: true so admins can identify/remove them.
 */

import type { Product, Category, Review, HeroSlide } from '@/types';

export const demoProducts: Product[] = [
  {
    id: '1', name: 'প্রিমিয়াম ওয়্যারলেস ইয়ারবাড', slug: 'premium-wireless-earbuds',
    description: 'হাই-কোয়ালিটি সাউন্ড, লং ব্যাটারি লাইফ, নয়েজ ক্যান্সেলিং সাপোর্ট।',
    price: 1299, originalPrice: 2499, images: ['https://images.unsplash.com/photo-1590658268037-6bf12f032f55?w=400'],
    media: [], category: 'ইলেকট্রনিক্স', categorySlug: 'electronics',
    stock: 50, isFeatured: true, isTrending: true, isBestSeller: false, isNewArrival: false, isFlashSale: true,
    flashSaleEndDate: new Date(Date.now() + 3 * 86400000).toISOString(),
    rating: 4.8, reviewCount: 125, tags: ['earbuds', 'wireless'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: '2', name: 'স্মার্ট ওয়াচ ফিটনেস ট্র্যাকার', slug: 'smart-watch-fitness',
    description: 'হার্ট রেট মনিটর, স্লিপ ট্র্যাকার, ওয়াটারপ্রুফ।',
    price: 1999, originalPrice: 3500, images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400'],
    media: [], category: 'ইলেকট্রনিক্স', categorySlug: 'electronics',
    stock: 30, isFeatured: true, isTrending: false, isBestSeller: true, isNewArrival: false, isFlashSale: true,
    flashSaleEndDate: new Date(Date.now() + 3 * 86400000).toISOString(),
    rating: 4.5, reviewCount: 89, tags: ['watch', 'fitness'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: '3', name: 'কটন ক্যাজুয়াল টি-শার্ট', slug: 'cotton-casual-tshirt',
    description: '১০০% কটন, কমফোর্টেবল ফিট, একাধিক রঙে পাওয়া যায়।',
    price: 450, originalPrice: 799, images: ['https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400'],
    media: [], category: 'ফ্যাশন', categorySlug: 'fashion',
    stock: 100, isFeatured: true, isTrending: true, isBestSeller: false, isNewArrival: true, isFlashSale: false,
    rating: 4.3, reviewCount: 56, tags: ['tshirt', 'cotton'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: '4', name: 'পোর্টেবল ব্লুটুথ স্পিকার', slug: 'portable-bluetooth-speaker',
    description: '৩৬০° সাউন্ড, ১২ ঘণ্টা ব্যাটারি, ওয়াটারপ্রুফ ডিজাইন।',
    price: 899, originalPrice: 1599, images: ['https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400'],
    media: [], category: 'ইলেকট্রনিক্স', categorySlug: 'electronics',
    stock: 45, isFeatured: false, isTrending: true, isBestSeller: true, isNewArrival: false, isFlashSale: false,
    rating: 4.6, reviewCount: 73, tags: ['speaker', 'bluetooth'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: '5', name: 'LED ডেস্ক ল্যাম্প', slug: 'led-desk-lamp',
    description: 'আই-কেয়ার টেকনোলজি, ৩ ব্রাইটনেস লেভেল, USB চার্জিং পোর্ট।',
    price: 699, originalPrice: 1200, images: ['https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400'],
    media: [], category: 'হোম ও লাইফস্টাইল', categorySlug: 'home-lifestyle',
    stock: 60, isFeatured: true, isTrending: false, isBestSeller: false, isNewArrival: true, isFlashSale: false,
    rating: 4.4, reviewCount: 41, tags: ['lamp', 'led'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: '6', name: 'স্কিনকেয়ার সেট (৫ পিস)', slug: 'skincare-set-5pcs',
    description: 'ক্লিনজার, টোনার, সিরাম, ময়েশ্চারাইজার ও সানস্ক্রিন।',
    price: 1499, originalPrice: 2800, images: ['https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=400'],
    media: [], category: 'বিউটি ও হেলথ', categorySlug: 'beauty-health',
    stock: 35, isFeatured: false, isTrending: false, isBestSeller: true, isNewArrival: true, isFlashSale: true,
    flashSaleEndDate: new Date(Date.now() + 3 * 86400000).toISOString(),
    rating: 4.7, reviewCount: 98, tags: ['skincare', 'beauty'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: '7', name: 'যোগা ম্যাট (৬mm)', slug: 'yoga-mat-6mm',
    description: 'অ্যান্টি-স্লিপ, ইকো-ফ্রেন্ডলি, ক্যারি স্ট্র্যাপসহ।',
    price: 599, originalPrice: 999, images: ['https://images.unsplash.com/photo-1592432678016-e910b452f9a2?w=400'],
    media: [], category: 'স্পোর্টস ও ফিটনেস', categorySlug: 'sports-fitness',
    stock: 80, isFeatured: false, isTrending: true, isBestSeller: false, isNewArrival: false, isFlashSale: false,
    rating: 4.2, reviewCount: 34, tags: ['yoga', 'fitness'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  {
    id: '8', name: 'বেবি কেয়ার গিফট বক্স', slug: 'baby-care-gift-box',
    description: 'নবজাতকের জন্য সম্পূর্ণ কেয়ার সেট, অর্গানিক প্রোডাক্ট।',
    price: 1799, originalPrice: 3200, images: ['https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=400'],
    media: [], category: 'মা ও শিশু', categorySlug: 'mom-baby',
    stock: 25, isFeatured: true, isTrending: false, isBestSeller: false, isNewArrival: true, isFlashSale: false,
    rating: 4.9, reviewCount: 67, tags: ['baby', 'gift'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
];

export const demoCategories: Category[] = [
  { id: '1', name: 'ইলেকট্রনিক্স', slug: 'electronics', icon: 'Smartphone', productCount: 24, isActive: true, sortOrder: 1 },
  { id: '2', name: 'ফ্যাশন', slug: 'fashion', icon: 'Shirt', productCount: 36, isActive: true, sortOrder: 2 },
  { id: '3', name: 'হোম ও লাইফস্টাইল', slug: 'home-lifestyle', icon: 'Home', productCount: 18, isActive: true, sortOrder: 3 },
  { id: '4', name: 'বিউটি ও হেলথ', slug: 'beauty-health', icon: 'Sparkles', productCount: 29, isActive: true, sortOrder: 4 },
  { id: '5', name: 'স্পোর্টস ও ফিটনেস', slug: 'sports-fitness', icon: 'Dumbbell', productCount: 15, isActive: true, sortOrder: 5 },
  { id: '6', name: 'বই ও স্টেশনারি', slug: 'books-stationery', icon: 'BookOpen', productCount: 42, isActive: true, sortOrder: 6 },
  { id: '7', name: 'গ্রোসারি', slug: 'grocery', icon: 'ShoppingBasket', productCount: 55, isActive: true, sortOrder: 7 },
  { id: '8', name: 'মা ও শিশু', slug: 'mom-baby', icon: 'Baby', productCount: 20, isActive: true, sortOrder: 8 },
];

export const demoHeroSlides: HeroSlide[] = [
  {
    id: '1', image: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1200&h=500&fit=crop',
    title: 'মেগা সেল শুরু হয়েছে!', subtitle: '৫০% পর্যন্ত ছাড় সব পণ্যে',
    ctaText: 'এখনই কিনুন', ctaLink: '/shop', isActive: true,
  },
  {
    id: '2', image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200&h=500&fit=crop',
    title: 'নতুন ফ্যাশন কালেকশন', subtitle: 'ট্রেন্ডি পোশাক সেরা দামে',
    ctaText: 'দেখুন', ctaLink: '/shop?cat=fashion', isActive: true,
  },
  {
    id: '3', image: 'https://images.unsplash.com/photo-1468495244123-6c6c332eeece?w=1200&h=500&fit=crop',
    title: 'গ্যাজেট ফেস্ট', subtitle: 'সেরা ইলেকট্রনিক্স পণ্য',
    ctaText: 'অফার দেখুন', ctaLink: '/shop?cat=electronics', isActive: true,
  },
];

export const demoReviews: Review[] = [
  {
    id: '1', productId: '1', customerName: 'রহিম আহমেদ', rating: 5,
    comment: 'অসাধারণ প্রোডাক্ট! দাম অনুযায়ী কোয়ালিটি খুবই ভালো। ডেলিভারি ও খুব দ্রুত ছিল।',
    isVerified: true, createdAt: new Date().toISOString(),
  },
  {
    id: '2', productId: '2', customerName: 'ফাতেমা খাতুন', rating: 5,
    comment: 'আমি অনেক সন্তুষ্ট। প্যাকেজিং সুন্দর ছিল এবং প্রোডাক্ট ছবির মতোই। আবার অর্ডার করব।',
    isVerified: true, createdAt: new Date().toISOString(),
  },
  {
    id: '3', productId: '3', customerName: 'কামাল হোসেন', rating: 4,
    comment: 'ভালো কোয়ালিটি, দ্রুত ডেলিভারি। কাস্টমার সার্ভিস অনেক ফ্রেন্ডলি। রিকমেন্ড করছি সবাইকে।',
    isVerified: true, createdAt: new Date().toISOString(),
  },
];

export const demoTrustBar = [
  { icon: 'Truck', text: 'দ্রুত ডেলিভারি' },
  { icon: 'Banknote', text: 'ক্যাশ অন ডেলিভারি' },
  { icon: 'RefreshCw', text: 'সহজ রিটার্ন' },
  { icon: 'Star', text: '৪.৮+ রেটিং' },
];

export const demoFlashSaleConfig = {
  title: '⚡ ফ্ল্যাশ সেল',
  endDate: new Date(Date.now() + 3 * 86400000).toISOString(),
  isActive: true,
};

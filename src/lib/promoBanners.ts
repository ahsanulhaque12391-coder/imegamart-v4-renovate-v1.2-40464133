import type { PromoBanner } from '@/types';

export const defaultPromoBanners: PromoBanner[] = [
  {
    id: 'promo-1',
    image: '/images/promo-banner-1.jpg',
    alt: '৩০% পর্যন্ত ছাড়',
    eyebrow: 'সীমিত সময়',
    title: '৩০% পর্যন্ত ছাড়',
    subtitle: 'বেবি এসেনশিয়ালস এ বিশেষ অফার',
    ctaText: 'Shop Now',
    ctaLink: '/shop',
    isActive: true,
  },
  {
    id: 'promo-2',
    image: '/images/promo-banner-2.jpg',
    alt: 'নিরাপদ ও স্টাইলিশ',
    eyebrow: 'প্রিমিয়াম কোয়ালিটি',
    title: 'নিরাপদ ও স্টাইলিশ',
    subtitle: 'আপনার শিশুর জন্য সেরা পণ্য',
    ctaText: 'Shop Now',
    ctaLink: '/shop',
    isActive: true,
  },
];

export function mergePromoBanners(value: unknown): PromoBanner[] {
  if (!Array.isArray(value)) {
    return defaultPromoBanners.map((banner) => ({ ...banner }));
  }

  const bannerMap = new Map(
    value
      .filter(
        (item): item is Partial<PromoBanner> & { id: string } =>
          !!item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string',
      )
      .map((item) => [item.id, item]),
  );

  return defaultPromoBanners.map((banner) => {
    const override = bannerMap.get(banner.id);
    return {
      ...banner,
      ...override,
      isActive: typeof override?.isActive === 'boolean' ? override.isActive : banner.isActive,
    };
  });
}
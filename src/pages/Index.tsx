import { Helmet } from 'react-helmet-async';
import HeroCarousel from '@/components/home/HeroCarousel';
import TrustBar from '@/components/home/TrustBar';
import CategorySlider from '@/components/home/CategorySlider';
import FlashSale from '@/components/home/FlashSale';
import ProductSection from '@/components/home/ProductSection';
import CustomerReviews from '@/components/home/CustomerReviews';
import Newsletter from '@/components/home/Newsletter';
import { products } from '@/data/mockData';
import { WebsiteJsonLd, OrganizationJsonLd } from '@/components/seo/JsonLd';
import { memo } from 'react';
import LazySection from '@/components/ui/lazy-section';
// These don't receive props so memo prevents any re-render
const MemoizedFlashSale = memo(FlashSale);
const MemoizedCustomerReviews = memo(CustomerReviews);
const MemoizedNewsletter = memo(Newsletter);

export default function HomePage() {
  const featured = products.filter(p => p.isFeatured);
  const trending = products.filter(p => p.isTrending);
  const bestSellers = products.filter(p => p.isBestSeller);
  const newArrivals = products.filter(p => p.isNewArrival);

  return (
    <>
      <Helmet>
        <title>I Mega Mart — বাংলাদেশের সেরা অনলাইন শপ</title>
        <meta name="description" content="বাংলাদেশের বিশ্বস্ত অনলাইন শপ। সেরা দামে পণ্য কিনুন, ক্যাশ অন ডেলিভারি, দ্রুত ডেলিভারি।" />
        <link rel="canonical" href="https://immbd.com" />
      </Helmet>
      <WebsiteJsonLd name="I Mega Mart" url="https://immbd.com" description="বাংলাদেশের বিশ্বস্ত অনলাইন শপ" />
      <OrganizationJsonLd />

      <main>
        {/* Above the fold — load immediately */}
        <HeroCarousel />
        <TrustBar />
        <CategorySlider />

        {/* Below the fold — lazy load when near viewport */}
        <LazySection minHeight="300px">
          <MemoizedFlashSale />
        </LazySection>

        <LazySection minHeight="400px">
          <ProductSection title="⭐ ফিচার্ড পণ্য" products={featured} viewAllLink="/shop" />
        </LazySection>

        <LazySection minHeight="300px">
          <ProductSection title="🔥 ট্রেন্ডিং" products={trending} viewAllLink="/shop" scrollable />
        </LazySection>

        <LazySection minHeight="400px">
          <ProductSection title="🏆 বেস্ট সেলার" products={bestSellers} viewAllLink="/shop" />
        </LazySection>

        <LazySection minHeight="400px">
          <ProductSection title="🆕 নতুন এসেছে" products={newArrivals} viewAllLink="/shop" />
        </LazySection>

        <LazySection minHeight="200px">
          <MemoizedCustomerReviews />
        </LazySection>

        <LazySection minHeight="200px">
          <MemoizedNewsletter />
        </LazySection>
      </main>
    </>
  );
}

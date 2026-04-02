import { Helmet } from 'react-helmet-async';
import HeroCarousel from '@/components/home/HeroCarousel';
import TrustBar from '@/components/home/TrustBar';
import CategorySlider from '@/components/home/CategorySlider';
import FlashSale from '@/components/home/FlashSale';
import ProductSection from '@/components/home/ProductSection';
import CustomerReviews from '@/components/home/CustomerReviews';
import Newsletter from '@/components/home/Newsletter';
import PromoBanners from '@/components/home/PromoBanners';
import { useFeaturedProducts, useTrendingProducts, useBestSellers, useNewArrivals } from '@/hooks/useProducts';
import { WebsiteJsonLd, OrganizationJsonLd } from '@/components/seo/JsonLd';
import LazySection from '@/components/ui/lazy-section';
import { useI18n } from '@/lib/i18n';

export default function HomePage() {
  const { data: featured = [] } = useFeaturedProducts();
  const { data: trending = [] } = useTrendingProducts();
  const { data: bestSellers = [] } = useBestSellers();
  const { data: newArrivals = [] } = useNewArrivals();
  const { t } = useI18n();

  return (
    <>
      <Helmet>
        <title>I Mega Mart — বাংলাদেশের সেরা অনলাইন শপ | ক্যাশ অন ডেলিভারি</title>
        <meta name="description" content="বাংলাদেশের বিশ্বস্ত অনলাইন শপ। সেরা দামে পণ্য কিনুন, ক্যাশ অন ডেলিভারি, দ্রুত ডেলিভারি। ইলেকট্রনিক্স, ফ্যাশন, হোম।" />
        <link rel="canonical" href="https://imegamartbd.com" />
        <meta property="og:title" content="I Mega Mart — বাংলাদেশের সেরা অনলাইন শপ" />
        <meta property="og:description" content="বাংলাদেশের বিশ্বস্ত অনলাইন শপ। সেরা দামে পণ্য কিনুন।" />
        <meta property="og:url" content="https://imegamartbd.com" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="I Mega Mart" />
        <meta property="og:image" content="https://imegamartbd.com/og-image.jpg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="I Mega Mart অনলাইন শপ" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="I Mega Mart — বাংলাদেশের সেরা অনলাইন শপ" />
        <meta name="twitter:description" content="বাংলাদেশের বিশ্বস্ত অনলাইন শপ। সেরা দামে পণ্য কিনুন।" />
        <meta name="twitter:image" content="https://imegamartbd.com/og-image.jpg" />
      </Helmet>
      <WebsiteJsonLd name="I Mega Mart" url="https://imegamartbd.com" description="বাংলাদেশের বিশ্বস্ত অনলাইন শপ" />
      <OrganizationJsonLd />

      <main id="main-content">
        <HeroCarousel />
        <TrustBar />
        <CategorySlider />

        <LazySection minHeight="300px">
          <FlashSale />
        </LazySection>

        <LazySection minHeight="400px">
          <ProductSection title={t('home.featured')} products={featured} viewAllLink="/shop" scrollable />
        </LazySection>

        <LazySection minHeight="200px">
          <PromoBanners />
        </LazySection>

        <LazySection minHeight="300px">
          <ProductSection title={t('home.trending')} products={trending} viewAllLink="/shop" scrollable />
        </LazySection>

        <LazySection minHeight="400px">
          <ProductSection title={t('home.bestSellers')} products={bestSellers} viewAllLink="/shop" scrollable />
        </LazySection>

        <LazySection minHeight="400px">
          <ProductSection title={t('home.newArrivals')} products={newArrivals} viewAllLink="/shop" scrollable />
        </LazySection>

        <LazySection minHeight="200px">
          <CustomerReviews />
        </LazySection>

        <LazySection minHeight="200px">
          <Newsletter />
        </LazySection>
      </main>
    </>
  );
}

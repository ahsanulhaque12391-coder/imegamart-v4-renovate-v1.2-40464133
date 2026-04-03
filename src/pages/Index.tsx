import { lazy, Suspense } from 'react';
import { Helmet } from 'react-helmet-async';
import TrustBar from '@/components/home/TrustBar';
import CategorySlider from '@/components/home/CategorySlider';
import { useProducts } from '@/hooks/useProducts';
import { WebsiteJsonLd, OrganizationJsonLd } from '@/components/seo/JsonLd';
import LazySection from '@/components/ui/lazy-section';
import { useSectionManager, InlineSectionControls, AddSectionButton } from '@/components/home/SectionEditor';
import type { Product } from '@/types';
import type { SectionFilterType } from '@/lib/siteSettings';

// Lazy-load below-the-fold heavy components
const HeroCarousel = lazy(() => import('@/components/home/HeroCarousel'));
const FlashSale = lazy(() => import('@/components/home/FlashSale'));
const ProductSection = lazy(() => import('@/components/home/ProductSection'));
const CustomerReviews = lazy(() => import('@/components/home/CustomerReviews'));
const Newsletter = lazy(() => import('@/components/home/Newsletter'));
const PromoBanners = lazy(() => import('@/components/home/PromoBanners'));

const HeroFallback = () => <div className="w-full aspect-[21/9] bg-secondary animate-pulse rounded-xl" />;

function filterProducts(products: Product[], filter: SectionFilterType): Product[] {
  let filtered: Product[];
  switch (filter) {
    case 'featured': filtered = products.filter(p => p.isFeatured); break;
    case 'trending': filtered = products.filter(p => p.isTrending); break;
    case 'bestSeller': filtered = products.filter(p => p.isBestSeller); break;
    case 'newArrival': filtered = products.filter(p => p.isNewArrival); break;
    case 'flashSale': filtered = products.filter(p => p.isFlashSale); break;
    case 'all': filtered = products; break;
    default: filtered = products;
  }
  // If very few products exist and none match the filter, show all products
  // so the homepage isn't empty during initial setup
  if (filtered.length === 0 && products.length > 0 && products.length <= 20 && filter !== 'flashSale') {
    return products;
  }
  return filtered;
}

export default function HomePage() {
  const { data: products = [] } = useProducts();
  const { sections, isAdmin, updateSection, deleteSection, addSection } = useSectionManager();

  const visibleSections = sections
    .filter(s => s.visible || isAdmin)
    .sort((a, b) => a.sortOrder - b.sortOrder);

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
        <Suspense fallback={<HeroFallback />}>
          <HeroCarousel />
        </Suspense>
        <TrustBar />
        <CategorySlider />

        <LazySection minHeight="300px">
          <FlashSale />
        </LazySection>

        {visibleSections.map((section, idx) => {
          const sectionProducts = filterProducts(products, section.filter);

          // Insert promo banners after 1st section
          const showPromoBanner = idx === 1;

          return (
            <div key={section.id}>
              {showPromoBanner && (
                <LazySection minHeight="200px">
                  <PromoBanners />
                </LazySection>
              )}
              <LazySection minHeight="400px">
                <div className={`group relative ${!section.visible ? 'opacity-50' : ''}`}>
                  {isAdmin && (
                    <div className="absolute top-2 right-4 z-10 flex items-center">
                      <InlineSectionControls
                        section={section}
                        onUpdate={updateSection}
                        onDelete={deleteSection}
                      />
                    </div>
                  )}
                  <ProductSection
                    title={section.title}
                    products={sectionProducts}
                    viewAllLink="/shop"
                    scrollable={section.scrollable}
                  />
                </div>
              </LazySection>
            </div>
          );
        })}

        {/* If no promo banner was inserted (less than 2 sections), show it here */}
        {visibleSections.length < 2 && (
          <LazySection minHeight="200px">
            <PromoBanners />
          </LazySection>
        )}

        {isAdmin && <AddSectionButton onAdd={addSection} />}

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

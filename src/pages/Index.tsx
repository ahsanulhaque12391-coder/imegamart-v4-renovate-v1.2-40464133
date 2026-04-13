import { lazy, Suspense } from 'react';
import { Helmet } from 'react-helmet-async';
import { useProducts } from '@/hooks/useProducts';
import LazySection from '@/components/ui/lazy-section';
import type { Product } from '@/types';
import type { SectionFilterType } from '@/lib/siteSettings';

// Lazy-load ALL home components for maximum code splitting
const HeroCarousel = lazy(() => import('@/components/home/HeroCarousel'));
const TrustBar = lazy(() => import('@/components/home/TrustBar'));
const CategorySlider = lazy(() => import('@/components/home/CategorySlider'));
const FlashSale = lazy(() => import('@/components/home/FlashSale'));
const ProductSection = lazy(() => import('@/components/home/ProductSection'));
const CustomerReviews = lazy(() => import('@/components/home/CustomerReviews'));
const Newsletter = lazy(() => import('@/components/home/Newsletter'));
const PromoBanners = lazy(() => import('@/components/home/PromoBanners'));
const WhyChooseUs = lazy(() => import('@/components/home/WhyChooseUs'));
const JsonLdSection = lazy(() => import('@/components/seo/JsonLd').then(m => ({
  default: () => (
    <>
      <m.WebsiteJsonLd name="I Mega Mart" url="https://imegamartbd.com" description="বাংলাদেশের বিশ্বস্ত অনলাইন শপ" />
      <m.OrganizationJsonLd />
    </>
  )
})));

// Lazy-load SectionEditor (admin-only, heavy)
const SectionEditorModule = lazy(() => import('@/components/home/SectionEditor'));

const HeroFallback = () => <div className="w-full aspect-[21/9] bg-secondary/30 animate-pulse" />;
const InlineFallback = () => null;

function filterProducts(products: Product[], filter: SectionFilterType): Product[] {
  switch (filter) {
    case 'featured': return products.filter(p => p.isFeatured);
    case 'trending': return products.filter(p => p.isTrending);
    case 'bestSeller': return products.filter(p => p.isBestSeller);
    case 'newArrival': return products.filter(p => p.isNewArrival);
    case 'flashSale': return products.filter(p => p.isFlashSale);
    case 'all': return products;
    default: return products;
  }
}

// Wrapper to use SectionEditor hooks lazily
function SectionManagerWrapper({ products }: { products: Product[] }) {
  const { useSectionManager, InlineSectionControls, AddSectionButton } = require('@/components/home/SectionEditor');
  const { sections, isAdmin, updateSection, deleteSection, addSection } = useSectionManager();

  const visibleSections = sections
    .filter((s: any) => s.visible || isAdmin)
    .sort((a: any, b: any) => a.sortOrder - b.sortOrder);

  return (
    <>
      {visibleSections.map((section: any, idx: number) => {
        const sectionProducts = filterProducts(products, section.filter);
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
                  maxProducts={section.productCount}
                />
              </div>
            </LazySection>
          </div>
        );
      })}

      {visibleSections.length < 2 && (
        <LazySection minHeight="200px">
          <PromoBanners />
        </LazySection>
      )}

      {isAdmin && <AddSectionButton onAdd={addSection} />}
    </>
  );
}

export default function HomePage() {
  const { data: products = [] } = useProducts();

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
      <Suspense fallback={<InlineFallback />}>
        <JsonLdSection />
      </Suspense>

      <div>
        <Suspense fallback={<HeroFallback />}>
          <HeroCarousel />
        </Suspense>
        <Suspense fallback={<div className="h-12 bg-secondary/20 animate-pulse" />}>
          <TrustBar />
        </Suspense>
        <Suspense fallback={<div className="h-24 bg-secondary/10 animate-pulse" />}>
          <CategorySlider />
        </Suspense>

        <LazySection minHeight="300px">
          <FlashSale />
        </LazySection>

        <SectionManagerWrapper products={products} />

        <LazySection minHeight="300px">
          <WhyChooseUs />
        </LazySection>

        <LazySection minHeight="200px">
          <CustomerReviews />
        </LazySection>

        <LazySection minHeight="200px">
          <Newsletter />
        </LazySection>
      </div>
    </>
  );
}

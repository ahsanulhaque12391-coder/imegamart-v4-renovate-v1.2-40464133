import { useEffect, useRef } from 'react';
import { useSiteSettings } from '@/lib/siteSettings';
import { Link } from 'react-router-dom';
import ProductCard from '@/components/product/ProductCard';
import ProductGrid, { buildGridClass, type PaginationStyle } from '@/components/product/ProductGrid';
import { ChevronRight } from 'lucide-react';
import type { Product } from '@/types';
import { trackViewItemList } from '@/lib/pixelEvents';

interface ProductSectionProps {
  title: string;
  products: Product[];
  viewAllLink?: string;
  scrollable?: boolean;
  /** Hide the "Show All" link entirely */
  hideShowAll?: boolean;
  /** Total cap on rendered products (admin) */
  maxProducts?: number;
  /** Initial visible count for cumulative pagination (default = colsDesktop) */
  initialCount?: number;
  /** Increment per "Load More" click (default 4) */
  loadMoreCount?: number;
  /** Per-breakpoint columns (mobile/tablet/desktop) */
  colsMobile?: 1 | 2;
  colsTablet?: 2 | 3 | 4;
  colsDesktop?: 3 | 4 | 5 | 6;
  /** Override pagination behaviour for this section */
  paginationMode?: 'loadmore' | 'numbered' | 'none';
}

export default function ProductSection({
  title,
  products,
  viewAllLink,
  scrollable,
  hideShowAll,
  maxProducts,
  initialCount,
  loadMoreCount = 4,
  colsMobile = 2,
  colsTablet = 3,
  colsDesktop = 6,
  paginationMode = 'loadmore',
}: ProductSectionProps) {
  const { paginationStyle: globalStyle } = useSiteSettings();
  const tracked = useRef(false);
  const listId = title.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();

  useEffect(() => {
    if (products.length > 0 && !tracked.current) {
      trackViewItemList(listId, title, products.slice(0, 12));
      tracked.current = true;
    }
  }, [products.length, listId, title]);

  // Apply maxProducts cap
  const limitedProducts = maxProducts ? products.slice(0, maxProducts) : products;

  if (limitedProducts.length === 0) return null;

  // Resolve initial visible count → fallback to one full desktop row
  const resolvedInitial = initialCount ?? colsDesktop;

  // Map section pagination mode → ProductGrid pagination style
  let style: PaginationStyle = globalStyle;
  let disablePagination = false;
  if (paginationMode === 'loadmore') style = 'loadmore';
  else if (paginationMode === 'numbered') style = 'numbered';
  else if (paginationMode === 'none') {
    disablePagination = true;
  }

  const gridClassName = buildGridClass(colsMobile, colsTablet, colsDesktop);

  return (
    <section className="py-10 md:py-16">
      <div className="container">
        {/* Section header */}
        <div className="flex items-end justify-between mb-8 md:mb-12">
          <div>
            <h2 className="!mb-0 text-xl md:text-3xl tracking-tight">{title}</h2>
            <div className="w-10 h-0.5 bg-primary/40 rounded-full mt-3" />
          </div>
          {viewAllLink && !hideShowAll && (
            <Link
              to={viewAllLink}
              className="inline-flex items-center gap-1.5 text-xs md:text-sm font-medium text-muted-foreground hover:text-primary transition-all duration-500 group"
            >
              সব দেখুন
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-500" />
            </Link>
          )}
        </div>

        {scrollable ? (
          <div className="flex gap-4 md:gap-6 overflow-x-auto overflow-y-visible scrollbar-hide pb-2 snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0">
            {limitedProducts.map((p, idx) => (
              <div key={p.id} className="shrink-0 w-[170px] md:w-[260px] snap-start overflow-visible">
                <ProductCard product={p} compact listId={listId} listName={title} index={idx} />
              </div>
            ))}
          </div>
        ) : (
          <ProductGrid
            products={limitedProducts}
            pageSize={resolvedInitial}
            initialCount={resolvedInitial}
            loadMoreCount={loadMoreCount}
            listId={listId}
            listName={title}
            paginationStyle={style}
            gridClassName={gridClassName}
            disablePagination={disablePagination}
          />
        )}
      </div>
    </section>
  );
}

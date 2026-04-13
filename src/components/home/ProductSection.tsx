import { useEffect, useRef, useState, useCallback } from 'react';
import { useSiteSettings } from '@/lib/siteSettings';
import { Link } from 'react-router-dom';
import ProductCard from '@/components/product/ProductCard';
import ProductGrid from '@/components/product/ProductGrid';
import { ChevronRight } from 'lucide-react';
import type { Product } from '@/types';
import { trackViewItemList } from '@/lib/pixelEvents';

interface ProductSectionProps {
  title: string;
  products: Product[];
  viewAllLink?: string;
  scrollable?: boolean;
  /** Max products to show in grid mode before "Load More" (default 12) */
  pageSize?: number;
  /** Total max products to display (admin controlled) */
  maxProducts?: number;
}

export default function ProductSection({ title, products, viewAllLink, scrollable, pageSize = 12, maxProducts }: ProductSectionProps) {
  const { paginationStyle } = useSiteSettings();
  const tracked = useRef(false);
  const listId = title.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();

  useEffect(() => {
    if (products.length > 0 && !tracked.current) {
      trackViewItemList(listId, title, products.slice(0, 12));
      tracked.current = true;
    }
  }, [products.length, listId, title]);

  // Apply maxProducts limit
  const limitedProducts = maxProducts ? products.slice(0, maxProducts) : products;

  if (limitedProducts.length === 0) return null;

  return (
    <section className="py-10 md:py-16">
      <div className="container">
        {/* Section header */}
        <div className="flex items-end justify-between mb-8 md:mb-12">
          <div>
            <h2 className="!mb-0 text-xl md:text-3xl tracking-tight">{title}</h2>
            <div className="w-10 h-0.5 bg-primary/40 rounded-full mt-3" />
          </div>
          {viewAllLink && (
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
            pageSize={pageSize}
            listId={listId}
            listName={title}
            paginationStyle={paginationStyle}
          />
        )}
      </div>
    </section>
  );
}

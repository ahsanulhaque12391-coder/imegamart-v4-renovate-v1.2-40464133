import { useState, useCallback, useRef, useEffect } from 'react';
import { Loader2, ChevronRight, Package } from 'lucide-react';
import ProductCard from '@/components/product/ProductCard';
import type { Product } from '@/types';
import { useI18n } from '@/lib/i18n';

interface ProductGridProps {
  /** Full list of products (client-side pagination) */
  products: Product[];
  /** Items per page (default 12) */
  pageSize?: number;
  /** Analytics list identifiers */
  listId?: string;
  listName?: string;
  /** Show compact cards */
  compact?: boolean;
  /** Empty state message */
  emptyTitle?: string;
  emptyDescription?: string;
  /** Optional action when empty */
  emptyAction?: React.ReactNode;
  /** Custom grid columns class override */
  gridClassName?: string;
}

export default function ProductGrid({
  products,
  pageSize = 12,
  listId = 'product_grid',
  listName = 'Product Grid',
  compact,
  emptyTitle,
  emptyDescription,
  emptyAction,
  gridClassName,
}: ProductGridProps) {
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [isLoading, setIsLoading] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const { t } = useI18n();

  const visibleProducts = products.slice(0, visibleCount);
  const hasMore = visibleCount < products.length;
  const remaining = products.length - visibleCount;

  // Reset visible count when products change (e.g. filter/category switch)
  useEffect(() => {
    setVisibleCount(pageSize);
  }, [products.length, pageSize]);

  const handleLoadMore = useCallback(() => {
    setIsLoading(true);
    // Small delay for smooth UX + prevent double-click
    setTimeout(() => {
      setVisibleCount(prev => Math.min(prev + pageSize, products.length));
      setIsLoading(false);
    }, 400);
  }, [pageSize, products.length]);

  if (products.length === 0) {
    return (
      <div className="text-center py-20 md:py-24">
        <div className="w-20 h-20 rounded-full bg-secondary/30 flex items-center justify-center mx-auto mb-5">
          <Package className="w-8 h-8 text-muted-foreground/30" />
        </div>
        <p className="text-lg font-heading font-bold mb-2">{emptyTitle || 'কোনো পণ্য পাওয়া যায়নি'}</p>
        {emptyDescription && (
          <p className="text-sm text-muted-foreground/60 mb-6">{emptyDescription}</p>
        )}
        {emptyAction}
      </div>
    );
  }

  return (
    <div>
      {/* Responsive Grid with floating arrow */}
      <div className="relative">
        <div className={gridClassName || 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6 lg:gap-7'}>
          {visibleProducts.map((product, idx) => (
            <div
              key={product.id}
              className="animate-in fade-in slide-in-from-bottom-3 duration-500"
              style={{ animationDelay: idx >= visibleCount - pageSize ? `${(idx % pageSize) * 50}ms` : '0ms' }}
            >
              <ProductCard
                product={product}
                compact={compact}
                listId={listId}
                listName={listName}
                index={idx}
              />
            </div>
          ))}
        </div>

        {/* Floating arrow – overlaps grid edge on md+ , below grid on mobile */}
        {hasMore && (
          <div ref={loadMoreRef} className="flex justify-center mt-4 md:mt-0 md:absolute md:-right-5 lg:-right-6 md:bottom-1/3 md:z-10">
            <button
              onClick={handleLoadMore}
              disabled={isLoading}
              className="group w-10 h-10 md:w-11 md:h-11 rounded-full bg-card shadow-[0_2px_12px_-2px_hsl(0_0%_0%/0.18)] flex items-center justify-center hover:shadow-[0_4px_18px_-2px_hsl(0_0%_0%/0.25)] active:scale-95 transition-all duration-300 disabled:opacity-40 border border-border/10"
              aria-label="আরো পণ্য লোড করুন"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
              ) : (
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all duration-300" />
              )}
            </button>
          </div>
        )}
      </div>

      {/* All loaded indicator */}
      {!hasMore && products.length > pageSize && (
        <p className="text-center text-xs text-muted-foreground/40 mt-8 md:mt-10">
          সব পণ্য দেখানো হয়েছে ({products.length} টি)
        </p>
      )}
    </div>
  );
}

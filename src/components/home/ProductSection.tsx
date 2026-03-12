import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '@/components/product/ProductCard';
import { ChevronRight } from 'lucide-react';
import type { Product } from '@/types';
import { dlViewItemList, toGA4Item } from '@/lib/pixelEvents';

interface ProductSectionProps {
  title: string;
  products: Product[];
  viewAllLink?: string;
  scrollable?: boolean;
}

export default function ProductSection({ title, products, viewAllLink, scrollable }: ProductSectionProps) {
  const tracked = useRef(false);
  const listId = title.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();

  useEffect(() => {
    if (products.length > 0 && !tracked.current) {
      const ga4Items = products.slice(0, 12).map((p, idx) => toGA4Item(p, 1, { index: idx }));
      dlViewItemList(listId, title, ga4Items);
      tracked.current = true;
    }
  }, [products.length, listId, title]);

  if (products.length === 0) return null;

  return (
    <section className="py-5 md:py-8">
      <div className="container">
        {/* Header */}
        <div className="flex items-center justify-between mb-3 md:mb-5">
          <h2 className="text-base md:text-xl font-heading font-bold">{title}</h2>
          {viewAllLink && (
            <Link to={viewAllLink} className="flex items-center gap-0.5 text-xs md:text-sm font-medium text-primary hover:underline">
              সব দেখুন <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {scrollable ? (
          /* Scrollable: snap-scroll on mobile */
          <div className="flex gap-3 md:gap-4 overflow-x-auto scrollbar-hide pb-2 snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0">
            {products.map((p, idx) => (
              <div key={p.id} className="shrink-0 w-[160px] md:w-[220px] snap-start">
                <ProductCard product={p} compact listId={listId} listName={title} index={idx} />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 md:gap-4">
            {products.map((p, idx) => (
              <ProductCard key={p.id} product={p} listId={listId} listName={title} index={idx} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

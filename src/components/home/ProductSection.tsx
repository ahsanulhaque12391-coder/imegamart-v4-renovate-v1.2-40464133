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
            {products.map((p, idx) => (
              <div key={p.id} className="shrink-0 w-[170px] md:w-[260px] snap-start overflow-visible">
                <ProductCard product={p} compact listId={listId} listName={title} index={idx} />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-7">
            {products.map((p, idx) => (
              <ProductCard key={p.id} product={p} listId={listId} listName={title} index={idx} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

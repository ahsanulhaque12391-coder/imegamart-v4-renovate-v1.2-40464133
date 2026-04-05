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
    <section className="section-padding">
      <div className="container">
        {/* Section header — premium style */}
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <div className="flex items-center gap-3">
            <div className="w-1 h-7 md:h-8 rounded-full bg-gradient-to-b from-primary to-primary/50" />
            <h2 className="!mb-0 text-lg md:text-2xl">{title}</h2>
          </div>
          {viewAllLink && (
            <Link
              to={viewAllLink}
              className="inline-flex items-center gap-1.5 text-xs md:text-sm font-medium text-primary hover:text-primary/80 transition-all duration-300 group px-3 py-1.5 rounded-2xl hover:bg-primary/5"
            >
              সব দেখুন
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-300" />
            </Link>
          )}
        </div>

        {scrollable ? (
          <div className="flex gap-4 md:gap-5 overflow-x-auto overflow-y-visible scrollbar-hide pb-2 snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0">
            {products.map((p, idx) => (
              <div key={p.id} className="shrink-0 w-[170px] md:w-[240px] snap-start overflow-visible">
                <ProductCard product={p} compact listId={listId} listName={title} index={idx} />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {products.map((p, idx) => (
              <ProductCard key={p.id} product={p} listId={listId} listName={title} index={idx} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

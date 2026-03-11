import { Link } from 'react-router-dom';
import ProductCard from '@/components/product/ProductCard';
import type { Product } from '@/types';

interface ProductSectionProps {
  title: string;
  products: Product[];
  viewAllLink?: string;
  scrollable?: boolean;
}

export default function ProductSection({ title, products, viewAllLink, scrollable }: ProductSectionProps) {
  if (products.length === 0) return null;

  return (
    <section className="py-6 md:py-8">
      <div className="container">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg md:text-xl font-heading font-bold">{title}</h2>
          {viewAllLink && (
            <Link to={viewAllLink} className="text-sm font-medium text-primary hover:underline">সব দেখুন →</Link>
          )}
        </div>
        {scrollable ? (
          <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2">
            {products.map(p => (
              <div key={p.id} className="shrink-0 w-[180px] md:w-[220px]">
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
            {products.map(p => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

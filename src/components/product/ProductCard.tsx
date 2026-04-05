import { useState, useMemo, memo, forwardRef, lazy, Suspense, useCallback } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '@/types';
import { Star, ShoppingCart, Zap } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
const BuyNowCheckout = lazy(() => import('@/components/checkout/BuyNowCheckout'));
import OptimizedImage from '@/components/ui/optimized-image';
import { dlSelectItem, toGA4Item } from '@/lib/pixelEvents';
import { useI18n } from '@/lib/i18n';

interface ProductCardProps {
  product: Product;
  compact?: boolean;
  listId?: string;
  listName?: string;
  index?: number;
}

/** Collect all displayable images: main images + variant images (deduplicated) */
function getAllImages(product: Product): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  const add = (url: string) => {
    if (url && !seen.has(url)) { seen.add(url); result.push(url); }
  };
  product.images.forEach(add);
  product.variants?.forEach(v => {
    if (v.image) add(v.image);
    v.images?.forEach(add);
  });
  return result;
}

const ProductCard = forwardRef<HTMLDivElement, ProductCardProps>(function ProductCard({ product, compact, listId, listName, index }, ref) {
  const { addToCart } = useCart();
  const [buyNowOpen, setBuyNowOpen] = useState(false);
  const [activeImg, setActiveImg] = useState(0);
  const { t } = useI18n();
  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;
  const outOfStock = product.stock === 0;

  const allImages = useMemo(() => getAllImages(product), [product]);
  const hasMultiple = allImages.length > 1;

  const handleSelectItem = () => {
    if (listId && listName) {
      const item = toGA4Item(product, 1, { index, item_list_id: listId, item_list_name: listName });
      dlSelectItem(listId, listName, item);
    }
  };

  const handleMouseLeave = useCallback(() => setActiveImg(0), []);

  return (
    <>
      <article
        ref={ref}
        className="group relative rounded-3xl overflow-hidden bg-card border border-border/40 hover:border-primary/15 flex flex-col h-full transition-all duration-500 ease-out hover:shadow-[var(--shadow-xl)] hover:-translate-y-1"
      >
        {/* Image */}
        <Link
          to={`/product/${product.slug}`}
          onClick={handleSelectItem}
          className="block relative overflow-hidden bg-secondary/30 aspect-[4/5]"
          tabIndex={-1}
          aria-hidden="true"
          onMouseLeave={hasMultiple ? handleMouseLeave : undefined}
        >
          {/* All images stacked — active one visible */}
          {allImages.map((src, i) => (
            <div
              key={src}
              className={`absolute inset-0 transition-opacity duration-500 ${i === activeImg ? 'opacity-100 z-[1]' : 'opacity-0 z-0'}`}
            >
              {(i === 0 || i === activeImg) && (
                <OptimizedImage
                  src={src}
                  alt={`${product.name}${i > 0 ? ` - ${i + 1}` : ''}`}
                  widths={[300, 600]}
                  className="w-full h-full group-hover:scale-[1.06] transition-transform duration-700 ease-out"
                />
              )}
            </div>
          ))}

          {/* Hover zones to switch images */}
          {hasMultiple && (
            <div className="absolute inset-0 z-[2] hidden group-hover:flex">
              {allImages.slice(0, 5).map((_, i) => (
                <div
                  key={i}
                  className="flex-1 h-full"
                  onMouseEnter={() => setActiveImg(i)}
                />
              ))}
            </div>
          )}

          {/* Image indicator dots */}
          {hasMultiple && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-[3] hidden group-hover:flex gap-1.5">
              {allImages.slice(0, 5).map((_, i) => (
                <span
                  key={i}
                  className={`rounded-full transition-all duration-300 ${i === activeImg ? 'bg-primary w-5 h-1.5' : 'bg-foreground/25 w-1.5 h-1.5'}`}
                />
              ))}
            </div>
          )}

          {outOfStock && (
            <div className="absolute inset-0 z-[4] bg-foreground/50 backdrop-blur-[3px] flex items-center justify-center">
              <span className="text-background font-heading font-bold text-xs md:text-sm px-4 py-1.5 rounded-2xl bg-foreground/30 backdrop-blur-sm">{t('card.outOfStock')}</span>
            </div>
          )}
          {discount > 0 && !outOfStock && (
            <span className="absolute top-3 left-3 z-[4] bg-primary text-primary-foreground text-[10px] md:text-[11px] font-bold px-2.5 py-1 rounded-xl shadow-md" aria-label={`${discount}% ${t('product.discount')}`}>
              -{discount}%
            </span>
          )}
        </Link>

        {/* Content */}
        <div className={`flex flex-col flex-1 ${compact ? 'p-3 md:p-4' : 'p-4 md:p-5'}`}>
          <Link to={`/product/${product.slug}`} onClick={handleSelectItem}>
            <h3 className={`font-medium line-clamp-2 hover:text-primary transition-colors duration-300 leading-snug mb-2 min-h-[2.5em] ${compact ? 'text-xs' : 'text-xs md:text-sm'}`}>
              {product.name}
            </h3>
          </Link>

          {!compact && product.rating > 0 && (
            <div className="flex items-center gap-1 mb-2.5" aria-label={`${product.rating} / 5, ${product.reviewCount} ${t('product.reviews')}`}>
              <Star className="w-3.5 h-3.5 fill-accent text-accent shrink-0" aria-hidden="true" />
              <span className="text-[11px] md:text-xs font-semibold">{product.rating}</span>
              <span className="text-[11px] md:text-xs text-muted-foreground">({product.reviewCount})</span>
            </div>
          )}

          <div className="mt-auto">
            {/* Price */}
            <div className="flex items-baseline gap-2 mb-3">
              <span className={`font-bold text-primary ${compact ? 'text-sm' : 'text-base md:text-lg'}`}>
                ৳{product.price.toLocaleString()}
              </span>
              {product.originalPrice && (
                <span className="text-[10px] md:text-xs text-muted-foreground/70 line-through">
                  ৳{product.originalPrice.toLocaleString()}
                </span>
              )}
            </div>

            {/* Action buttons — visible always on mobile, reveal on hover desktop */}
            <div className="flex gap-2 md:opacity-0 md:translate-y-2 md:group-hover:opacity-100 md:group-hover:translate-y-0 transition-all duration-400 ease-out">
              <button
                disabled={outOfStock}
                onClick={(e) => { e.preventDefault(); addToCart(product); }}
                aria-label={`${product.name} ${t('product.addToCart')}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 md:h-10 text-[11px] md:text-xs font-medium border border-border/60 rounded-2xl hover:bg-secondary/80 hover:border-primary/20 active:scale-[0.97] transition-all duration-300 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none"
              >
                <ShoppingCart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{t('card.cart')}</span>
              </button>
              <button
                disabled={outOfStock}
                onClick={(e) => { e.preventDefault(); setBuyNowOpen(true); }}
                aria-label={`${product.name} ${t('product.buyNow')}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 md:h-10 text-[11px] md:text-xs font-semibold bg-primary text-primary-foreground rounded-2xl hover:bg-primary/90 active:scale-[0.97] transition-all duration-300 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none shadow-sm btn-glow"
              >
                <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {t('card.buy')}
              </button>
            </div>
          </div>
        </div>
      </article>
      {buyNowOpen && (
        <Suspense fallback={null}>
          <BuyNowCheckout open={buyNowOpen} onClose={() => setBuyNowOpen(false)} product={product} layout="quick" />
        </Suspense>
      )}
    </>
  );
});
export default memo(ProductCard);

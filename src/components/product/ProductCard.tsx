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
        className="group relative border border-border/60 rounded-2xl overflow-hidden bg-card hover-lift flex flex-col h-full card-shine"
      >
        {/* Image */}
        <Link
          to={`/product/${product.slug}`}
          onClick={handleSelectItem}
          className="block relative overflow-hidden bg-secondary/50 aspect-[4/5]"
          tabIndex={-1}
          aria-hidden="true"
          onMouseLeave={hasMultiple ? handleMouseLeave : undefined}
        >
          {/* All images stacked — active one visible */}
          {allImages.map((src, i) => (
            <div
              key={src}
              className={`absolute inset-0 transition-opacity duration-300 ${i === activeImg ? 'opacity-100 z-[1]' : 'opacity-0 z-0'}`}
            >
              {(i === 0 || i === activeImg) && (
                <OptimizedImage
                  src={src}
                  alt={`${product.name}${i > 0 ? ` - ${i + 1}` : ''}`}
                  widths={[300, 600]}
                  className="w-full h-full group-hover:scale-105 transition-transform duration-500 ease-out"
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
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-[3] hidden group-hover:flex gap-1">
              {allImages.slice(0, 5).map((_, i) => (
                <span
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full transition-all duration-200 ${i === activeImg ? 'bg-primary scale-125' : 'bg-foreground/30'}`}
                />
              ))}
            </div>
          )}

          {outOfStock && (
            <div className="absolute inset-0 z-[4] bg-foreground/60 backdrop-blur-[2px] flex items-center justify-center">
              <span className="text-background font-heading font-bold text-xs md:text-sm px-3 py-1 rounded-lg bg-foreground/40">{t('card.outOfStock')}</span>
            </div>
          )}
          {discount > 0 && !outOfStock && (
            <span className="absolute top-2.5 left-2.5 z-[4] bg-primary text-primary-foreground text-[10px] md:text-[11px] font-bold px-2 py-0.5 rounded-lg shadow-sm" aria-label={`${discount}% ${t('product.discount')}`}>
              -{discount}%
            </span>
          )}
        </Link>

        {/* Content */}
        <div className={`flex flex-col flex-1 ${compact ? 'p-2.5 md:p-3' : 'p-3 md:p-4'}`}>
          <Link to={`/product/${product.slug}`} onClick={handleSelectItem}>
            <h3 className={`font-medium line-clamp-2 hover:text-primary transition-colors duration-200 leading-snug mb-1.5 min-h-[2.5em] ${compact ? 'text-xs' : 'text-xs md:text-sm'}`}>
              {product.name}
            </h3>
          </Link>

          {!compact && product.rating > 0 && (
            <div className="flex items-center gap-1 mb-2" aria-label={`${product.rating} / 5, ${product.reviewCount} ${t('product.reviews')}`}>
              <Star className="w-3.5 h-3.5 fill-accent text-accent shrink-0" aria-hidden="true" />
              <span className="text-[11px] md:text-xs font-semibold">{product.rating}</span>
              <span className="text-[11px] md:text-xs text-muted-foreground">({product.reviewCount})</span>
            </div>
          )}

          <div className="mt-auto">
            {/* Price */}
            <div className="flex items-baseline gap-1.5 mb-3">
              <span className={`font-bold text-primary ${compact ? 'text-sm' : 'text-base md:text-lg'}`}>
                ৳{product.price.toLocaleString()}
              </span>
              {product.originalPrice && (
                <span className="text-[10px] md:text-xs text-muted-foreground line-through">
                  ৳{product.originalPrice.toLocaleString()}
                </span>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex gap-2">
              <button
                disabled={outOfStock}
                onClick={(e) => { e.preventDefault(); addToCart(product); }}
                aria-label={`${product.name} ${t('product.addToCart')}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 md:h-10 text-[11px] md:text-xs font-medium border border-border/80 rounded-xl hover:bg-secondary hover:border-primary/20 active:scale-[0.97] transition-all duration-200 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
              >
                <ShoppingCart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{t('card.cart')}</span>
              </button>
              <button
                disabled={outOfStock}
                onClick={(e) => { e.preventDefault(); setBuyNowOpen(true); }}
                aria-label={`${product.name} ${t('product.buyNow')}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 md:h-10 text-[11px] md:text-xs font-semibold bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 active:scale-[0.97] transition-all duration-200 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none shadow-sm"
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

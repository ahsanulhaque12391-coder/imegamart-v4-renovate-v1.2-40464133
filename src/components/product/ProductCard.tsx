import { useState, memo, forwardRef } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '@/types';
import { Star, ShoppingCart, Zap } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import BuyNowCheckout from '@/components/checkout/BuyNowCheckout';
import OptimizedImage from '@/components/ui/optimized-image';
import { dlSelectItem, toGA4Item } from '@/lib/pixelEvents';

interface ProductCardProps {
  product: Product;
  compact?: boolean;
  listId?: string;
  listName?: string;
  index?: number;
}

const ProductCard = forwardRef<HTMLDivElement, ProductCardProps>(function ProductCard({ product, compact, listId, listName, index }, ref) {
  const { addToCart } = useCart();
  const [buyNowOpen, setBuyNowOpen] = useState(false);
  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;
  const outOfStock = product.stock === 0;

  const handleSelectItem = () => {
    if (listId && listName) {
      const item = toGA4Item(product, 1, { index, item_list_id: listId, item_list_name: listName });
      dlSelectItem(listId, listName, item);
    }
  };

  return (
    <>
      <article ref={ref} className="group relative border rounded-xl overflow-hidden bg-card hover:shadow-md transition-shadow duration-200 flex flex-col h-full">
        {/* Image */}
        <Link to={`/product/${product.slug}`} onClick={handleSelectItem} className="block relative overflow-hidden bg-secondary aspect-square" tabIndex={-1} aria-hidden="true">
          <OptimizedImage src={product.images[0]} alt="" widths={[300, 600]} className="w-full h-full" />
          {outOfStock && (
            <div className="absolute inset-0 bg-foreground/50 flex items-center justify-center">
              <span className="text-background font-heading font-bold text-xs md:text-sm">স্টক শেষ</span>
            </div>
          )}
          {discount > 0 && !outOfStock && (
            <span className="absolute top-2 left-2 bg-primary text-primary-foreground text-[10px] md:text-[11px] font-bold px-2 py-0.5 rounded-md" aria-label={`${discount}% ছাড়`}>
              -{discount}%
            </span>
          )}
        </Link>

        {/* Info */}
        <div className={`flex flex-col flex-1 ${compact ? 'p-2.5' : 'p-3'}`}>
          <Link to={`/product/${product.slug}`} onClick={handleSelectItem}>
            <h3 className={`font-medium line-clamp-2 hover:text-primary transition-colors leading-snug mb-1.5 min-h-[2.5em] ${compact ? 'text-xs' : 'text-xs md:text-sm'}`}>
              {product.name}
            </h3>
          </Link>
          
          {/* Rating */}
          {!compact && product.rating > 0 && (
            <div className="flex items-center gap-1 mb-1.5" aria-label={`রেটিং ${product.rating} / ৫, ${product.reviewCount} রিভিউ`}>
              <Star className="w-3.5 h-3.5 fill-accent text-accent shrink-0" aria-hidden="true" />
              <span className="text-[11px] md:text-xs font-medium">{product.rating}</span>
              <span className="text-[11px] md:text-xs text-muted-foreground">({product.reviewCount})</span>
            </div>
          )}
          
          {/* Price — pushed down with mt-auto to align across cards */}
          <div className="mt-auto">
            <div className="flex items-baseline gap-1.5 mb-2.5">
              <span className={`font-bold text-primary ${compact ? 'text-sm' : 'text-sm md:text-base'}`}>
                ৳{product.price.toLocaleString()}
              </span>
              {product.originalPrice && (
                <span className="text-[10px] md:text-xs text-muted-foreground line-through" aria-label={`আগের দাম ৳${product.originalPrice.toLocaleString()}`}>
                  ৳{product.originalPrice.toLocaleString()}
                </span>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-1.5">
              <button
                disabled={outOfStock}
                onClick={(e) => { e.preventDefault(); addToCart(product); }}
                aria-label={`${product.name} কার্টে যোগ করুন`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 md:h-10 text-[11px] md:text-xs font-medium border rounded-lg hover:bg-secondary active:scale-[0.97] transition-all disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
              >
                <ShoppingCart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">কার্ট</span>
              </button>
              <button
                disabled={outOfStock}
                onClick={(e) => { e.preventDefault(); setBuyNowOpen(true); }}
                aria-label={`${product.name} এখনই কিনুন`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 md:h-10 text-[11px] md:text-xs font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 active:scale-[0.97] transition-all disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
              >
                <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                কিনুন
              </button>
            </div>
          </div>
        </div>
      </article>

      <BuyNowCheckout open={buyNowOpen} onClose={() => setBuyNowOpen(false)} product={product} />
    </>
  );
});

export default memo(ProductCard);
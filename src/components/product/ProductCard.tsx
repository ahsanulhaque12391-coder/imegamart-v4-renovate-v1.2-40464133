import { useState, memo } from 'react';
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

function ProductCard({ product, compact, listId, listName, index }: ProductCardProps) {
  const { addToCart } = useCart();
  const [buyNowOpen, setBuyNowOpen] = useState(false);
  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;
  const outOfStock = product.stock === 0;

  const handleSelectItem = () => {
    if (listId && listName) {
      const item = toGA4Item(product, 1, {
        index,
        item_list_id: listId,
        item_list_name: listName,
      });
      dlSelectItem(listId, listName, item);
    }
  };

  return (
    <>
      <div className="group relative border rounded-xl overflow-hidden bg-card hover:shadow-md transition-shadow duration-200">
        {/* Image */}
        <Link to={`/product/${product.slug}`} onClick={handleSelectItem} className="block relative overflow-hidden bg-secondary">
          <OptimizedImage src={product.images[0]} alt={product.name} widths={[300, 600]} aspectRatio="aspect-square" />
          {outOfStock && (
            <div className="absolute inset-0 bg-foreground/50 flex items-center justify-center">
              <span className="text-background font-heading font-bold text-xs md:text-sm">স্টক শেষ</span>
            </div>
          )}
          {discount > 0 && !outOfStock && (
            <span className="absolute top-1.5 left-1.5 md:top-2 md:left-2 bg-primary text-primary-foreground text-[10px] md:text-[11px] font-bold px-1.5 md:px-2 py-0.5 rounded-md">
              -{discount}%
            </span>
          )}
        </Link>

        {/* Info */}
        <div className={compact ? 'p-2' : 'p-2.5 md:p-3'}>
          <Link to={`/product/${product.slug}`} onClick={handleSelectItem}>
            <h3 className={`font-medium line-clamp-2 hover:text-primary transition-colors leading-snug mb-1 ${compact ? 'text-xs' : 'text-xs md:text-sm'}`}>
              {product.name}
            </h3>
          </Link>
          
          {/* Rating - hide on compact */}
          {!compact && (
            <div className="flex items-center gap-1 mb-1.5">
              <Star className="w-3 h-3 fill-accent text-accent" />
              <span className="text-[10px] md:text-xs font-medium">{product.rating}</span>
              <span className="text-[10px] md:text-xs text-muted-foreground">({product.reviewCount})</span>
            </div>
          )}
          
          {/* Price */}
          <div className="flex items-baseline gap-1.5 mb-2">
            <span className={`font-bold text-primary ${compact ? 'text-sm' : 'text-sm md:text-base'}`}>
              ৳{product.price.toLocaleString()}
            </span>
            {product.originalPrice && (
              <span className="text-[10px] md:text-xs text-muted-foreground line-through">
                ৳{product.originalPrice.toLocaleString()}
              </span>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-1.5">
            <button
              disabled={outOfStock}
              onClick={(e) => { e.preventDefault(); addToCart(product); }}
              className="flex-1 flex items-center justify-center gap-1 h-8 md:h-9 text-[10px] md:text-xs font-medium border rounded-lg hover:bg-secondary transition-colors disabled:opacity-40"
            >
              <ShoppingCart className="w-3 h-3 md:w-3.5 md:h-3.5" />
              <span className="hidden md:inline">কার্ট</span>
            </button>
            <button
              disabled={outOfStock}
              onClick={(e) => { e.preventDefault(); setBuyNowOpen(true); }}
              className="flex-1 flex items-center justify-center gap-1 h-8 md:h-9 text-[10px] md:text-xs font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-40"
            >
              <Zap className="w-3 h-3 md:w-3.5 md:h-3.5" />
              কিনুন
            </button>
          </div>
        </div>
      </div>

      <BuyNowCheckout open={buyNowOpen} onClose={() => setBuyNowOpen(false)} product={product} />
    </>
  );
}

export default memo(ProductCard);

import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '@/types';
import { Heart, Star, ShoppingCart, Zap } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import BuyNowCheckout from '@/components/checkout/BuyNowCheckout';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const [buyNowOpen, setBuyNowOpen] = useState(false);
  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;
  const outOfStock = product.stock === 0;

  return (
    <>
      <div className="group relative border rounded-lg overflow-hidden bg-card transition-transform duration-200 hover:scale-[1.02]">
        {/* Image */}
        <Link to={`/product/${product.slug}`} className="block relative aspect-square overflow-hidden bg-secondary">
          <img src={product.images[0]} alt={product.name} loading="lazy" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
          {outOfStock && (
            <div className="absolute inset-0 bg-foreground/50 flex items-center justify-center">
              <span className="text-background font-heading font-bold text-sm">স্টক শেষ</span>
            </div>
          )}
          {discount > 0 && !outOfStock && (
            <span className="absolute top-2 left-2 bg-primary text-primary-foreground text-[11px] font-bold px-2 py-0.5 rounded">-{discount}%</span>
          )}
        </Link>

        {/* Wishlist */}
        <button className="absolute top-2 right-2 w-8 h-8 rounded-full bg-background/80 flex items-center justify-center hover:bg-background transition-colors" aria-label="Wishlist">
          <Heart className="w-4 h-4 text-muted-foreground" />
        </button>

        {/* Info */}
        <div className="p-3">
          <p className="text-[11px] text-muted-foreground mb-1">{product.category}</p>
          <Link to={`/product/${product.slug}`}>
            <h3 className="text-sm font-medium line-clamp-2 mb-1.5 hover:text-primary transition-colors leading-snug">{product.name}</h3>
          </Link>
          <div className="flex items-center gap-1 mb-2">
            <Star className="w-3.5 h-3.5 fill-accent text-accent" />
            <span className="text-xs font-medium">{product.rating}</span>
            <span className="text-xs text-muted-foreground">({product.reviewCount})</span>
          </div>
          <div className="flex items-center gap-2 mb-3">
            <span className="text-base font-bold text-primary">৳{product.price.toLocaleString()}</span>
            {product.originalPrice && (
              <span className="text-xs text-muted-foreground line-through">৳{product.originalPrice.toLocaleString()}</span>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="flex-1 text-xs h-9"
              disabled={outOfStock}
              onClick={(e) => { e.preventDefault(); addToCart(product); }}
            >
              <ShoppingCart className="w-3.5 h-3.5 mr-1" />
              কার্ট
            </Button>
            <Button
              size="sm"
              className="flex-1 text-xs h-9"
              disabled={outOfStock}
              onClick={(e) => { e.preventDefault(); setBuyNowOpen(true); }}
            >
              <Zap className="w-3.5 h-3.5 mr-1" />
              এখনই কিনুন
            </Button>
          </div>
        </div>
      </div>

      <BuyNowCheckout open={buyNowOpen} onClose={() => setBuyNowOpen(false)} product={product} />
    </>
  );
}

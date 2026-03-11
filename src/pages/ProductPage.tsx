import { useMemo, useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Star, ShoppingCart, Zap, Truck, ChevronRight, Minus, Plus, Share2, AlertTriangle } from 'lucide-react';
import { products, reviews as allReviews } from '@/data/mockData';
import { useCart } from '@/contexts/CartContext';
import ProductCard from '@/components/product/ProductCard';
import { Button } from '@/components/ui/button';
import BuyNowCheckout from '@/components/checkout/BuyNowCheckout';
import { trackViewContent, trackAddToCart } from '@/lib/pixelEvents';

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const product = products.find(p => p.slug === slug);
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<string>();
  const [selectedColor, setSelectedColor] = useState<string>();
  const [activeTab, setActiveTab] = useState<'desc' | 'spec' | 'reviews'>('desc');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [mainImage, setMainImage] = useState(0);

  const productReviews = useMemo(() => product ? allReviews.filter(r => r.productId === product.id) : [], [product]);
  const related = useMemo(() => product ? products.filter(p => p.categorySlug === product.categorySlug && p.id !== product.id).slice(0, 4) : [], [product]);

  useEffect(() => {
    if (product) {
      trackViewContent({ id: product.id, name: product.name, price: product.price, category: product.category });
    }
  }, [product]);

  if (!product) {
    return (
      <div className="container py-16 text-center">
        <h1 className="text-xl font-heading font-bold mb-2">পণ্য পাওয়া যায়নি</h1>
        <Link to="/shop" className="text-primary hover:underline text-sm">শপে ফিরে যান</Link>
      </div>
    );
  }

  const discount = product.originalPrice ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0;
  const sizes = [...new Set(product.variants?.map(v => v.size).filter(Boolean))];
  const colors = product.variants?.filter(v => v.color).reduce((acc, v) => {
    if (v.color && !acc.find(a => a.color === v.color)) acc.push({ color: v.color, hex: v.colorHex || '#000' });
    return acc;
  }, [] as { color: string; hex: string }[]) || [];

  const handleAddToCart = () => {
    addToCart(product, quantity, { size: selectedSize, color: selectedColor });
    trackAddToCart({ id: product.id, name: product.name, price: product.price, category: product.category }, quantity);
  };

  const handleBuyNow = () => {
    trackAddToCart({ id: product.id, name: product.name, price: product.price, category: product.category }, quantity);
    setCheckoutOpen(true);
  };

  return (
    <>
      <Helmet>
        <title>{`${product.name} | I Mega Mart`}</title>
        <meta name="description" content={product.shortDescription || product.description.slice(0, 155)} />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org", "@type": "Product", name: product.name,
          image: product.images[0], description: product.description,
          offers: { "@type": "Offer", price: product.price, priceCurrency: "BDT", availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" },
          aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviewCount }
        })}</script>
      </Helmet>

      <main className="container py-4 md:py-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1 text-xs text-muted-foreground mb-4">
          <Link to="/" className="hover:text-primary">হোম</Link><ChevronRight className="w-3 h-3" />
          <Link to="/shop" className="hover:text-primary">শপ</Link><ChevronRight className="w-3 h-3" />
          <span className="text-foreground font-medium line-clamp-1">{product.name}</span>
        </nav>

        <div className="grid md:grid-cols-2 gap-6 md:gap-10">
          {/* Images */}
          <div>
            <div className="aspect-square rounded-lg overflow-hidden border bg-secondary mb-3">
              <img src={product.images[mainImage]} alt={product.name} className="w-full h-full object-cover" />
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-2">
                {product.images.map((img, i) => (
                  <button key={i} onClick={() => setMainImage(i)} className={`w-16 h-16 rounded-md overflow-hidden border-2 ${i === mainImage ? 'border-primary' : 'border-transparent'}`}>
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            <Link to={`/shop?cat=${product.categorySlug}`} className="text-xs text-primary font-medium hover:underline">{product.category}</Link>
            <h1 className="text-xl md:text-2xl font-heading font-bold mt-1 mb-2">{product.name}</h1>
            
            <div className="flex items-center gap-2 mb-3">
              <div className="flex items-center gap-0.5">
                {[...Array(5)].map((_, i) => <Star key={i} className={`w-4 h-4 ${i < Math.round(product.rating) ? 'fill-accent text-accent' : 'text-border'}`} />)}
              </div>
              <span className="text-sm font-medium">{product.rating}</span>
              <span className="text-sm text-muted-foreground">({product.reviewCount} রিভিউ)</span>
            </div>

            <div className="flex items-baseline gap-3 mb-4">
              <span className="text-2xl font-heading font-extrabold text-primary">৳{product.price.toLocaleString()}</span>
              {product.originalPrice && (
                <>
                  <span className="text-lg text-muted-foreground line-through">৳{product.originalPrice.toLocaleString()}</span>
                  <span className="text-sm font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">-{discount}%</span>
                </>
              )}
            </div>

            {/* Stock */}
            <div className="mb-4">
              {product.stock > 0 ? (
                <span className="text-sm text-success font-medium">✅ {product.stock < 5 ? `মাত্র ${product.stock}টি বাকি!` : `${product.stock}টি আছে`}</span>
              ) : (
                <span className="text-sm text-destructive font-medium">❌ স্টক শেষ</span>
              )}
            </div>

            {/* Social proof */}
            {product.reviewCount > 50 && (
              <p className="text-xs text-muted-foreground mb-4 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 text-accent" /> এই সপ্তাহে {Math.floor(product.reviewCount * 1.2)}+ জন কিনেছেন
              </p>
            )}

            {/* Variants */}
            {sizes.length > 0 && (
              <div className="mb-4">
                <p className="text-sm font-medium mb-2">সাইজ:</p>
                <div className="flex gap-2">
                  {sizes.map(s => (
                    <button key={s} onClick={() => setSelectedSize(s)} className={`px-3 py-1.5 border rounded-md text-sm font-medium transition-colors ${selectedSize === s ? 'border-primary bg-primary/10 text-primary' : 'hover:border-foreground/30'}`}>{s}</button>
                  ))}
                </div>
              </div>
            )}
            {colors.length > 0 && (
              <div className="mb-4">
                <p className="text-sm font-medium mb-2">রং:</p>
                <div className="flex gap-2">
                  {colors.map(c => (
                    <button key={c.color} onClick={() => setSelectedColor(c.color)} title={c.color}
                      className={`w-8 h-8 rounded-full border-2 transition-all ${selectedColor === c.color ? 'border-primary scale-110' : 'border-border'}`}
                      style={{ backgroundColor: c.hex }} />
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="mb-5">
              <p className="text-sm font-medium mb-2">পরিমাণ:</p>
              <div className="flex items-center gap-0 border rounded-lg w-fit">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="px-3 py-2 hover:bg-secondary transition-colors"><Minus className="w-4 h-4" /></button>
                <span className="px-4 py-2 text-sm font-medium border-x min-w-[40px] text-center">{quantity}</span>
                <button onClick={() => setQuantity(q => Math.min(product.stock, q + 1))} className="px-3 py-2 hover:bg-secondary transition-colors"><Plus className="w-4 h-4" /></button>
              </div>
            </div>

            {/* CTA */}
            <div className="flex gap-3 mb-5">
              <Button className="flex-1 h-11" onClick={handleAddToCart} disabled={product.stock === 0}>
                <ShoppingCart className="w-4 h-4 mr-2" /> কার্টে যোগ করুন
              </Button>
              <Button variant="outline" className="flex-1 h-11 border-primary text-primary hover:bg-primary hover:text-primary-foreground" onClick={handleBuyNow} disabled={product.stock === 0}>
                <Zap className="w-4 h-4 mr-2" /> এখনই কিনুন
              </Button>
            </div>

            {/* Delivery */}
            <div className="space-y-2 text-sm text-muted-foreground border-t pt-4">
              <p className="flex items-center gap-2"><Truck className="w-4 h-4" /> ঢাকায় ২-৩ দিনে ডেলিভারি</p>
              <p className="flex items-center gap-2"><Truck className="w-4 h-4" /> ঢাকার বাইরে ৩-৫ দিনে ডেলিভারি</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-8 border-t pt-6">
          <div className="flex gap-6 border-b mb-4">
            {([['desc', 'বিবরণ'], ['spec', 'স্পেসিফিকেশন'], ['reviews', 'রিভিউ']] as const).map(([key, label]) => (
              <button key={key} onClick={() => setActiveTab(key)} className={`pb-2 text-sm font-medium border-b-2 transition-colors ${activeTab === key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
                {label} {key === 'reviews' && `(${productReviews.length})`}
              </button>
            ))}
          </div>
          {activeTab === 'desc' && <p className="text-sm text-foreground/80 leading-relaxed max-w-2xl">{product.description}</p>}
          {activeTab === 'spec' && product.specifications && (
            <div className="max-w-md">
              {product.specifications.map((s, i) => (
                <div key={i} className={`flex py-2.5 text-sm ${i > 0 ? 'border-t' : ''}`}>
                  <span className="font-medium w-1/3">{s.key}</span>
                  <span className="text-muted-foreground">{s.value}</span>
                </div>
              ))}
            </div>
          )}
          {activeTab === 'reviews' && (
            <div className="space-y-4 max-w-2xl">
              {productReviews.length > 0 ? productReviews.map(r => (
                <div key={r.id} className="border rounded-lg p-4">
                  <div className="flex items-center gap-1 mb-1">
                    {[...Array(5)].map((_, i) => <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-accent text-accent' : 'text-border'}`} />)}
                  </div>
                  <p className="text-sm mb-2">{r.comment}</p>
                  <p className="text-xs text-muted-foreground">{r.customerName} • {r.createdAt}</p>
                </div>
              )) : <p className="text-sm text-muted-foreground">এখনো কোনো রিভিউ নেই</p>}
            </div>
          )}
        </div>

        {/* Related */}
        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="text-lg font-heading font-bold mb-4">🔗 সম্পর্কিত পণ্য</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
              {related.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </section>
        )}
      </main>

      {/* Mobile sticky bar */}
      <div className="fixed bottom-14 left-0 right-0 z-30 bg-background border-t p-3 flex gap-2 md:hidden">
        <Button className="flex-1 h-10 text-sm" onClick={handleAddToCart} disabled={product.stock === 0}>
          <ShoppingCart className="w-4 h-4 mr-1" /> কার্টে
        </Button>
        <Button variant="outline" className="flex-1 h-10 text-sm border-primary text-primary" onClick={handleBuyNow} disabled={product.stock === 0}>
          <Zap className="w-4 h-4 mr-1" /> এখনই কিনুন
        </Button>
      </div>

      <BuyNowCheckout open={checkoutOpen} onClose={() => setCheckoutOpen(false)} product={product} quantity={quantity} selectedVariant={{ size: selectedSize, color: selectedColor }} />
    </>
  );
}

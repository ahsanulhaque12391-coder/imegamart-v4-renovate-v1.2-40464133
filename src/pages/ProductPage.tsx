import { useMemo, useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Star, ShoppingCart, Zap, Truck, ChevronRight, Minus, Plus, Share2, AlertTriangle, Shield, RotateCcw, ArrowLeft } from 'lucide-react';
import { products, reviews as allReviews } from '@/data/mockData';
import { useCart } from '@/contexts/CartContext';
import ProductCard from '@/components/product/ProductCard';
import { Button } from '@/components/ui/button';
import BuyNowCheckout from '@/components/checkout/BuyNowCheckout';
import { trackViewContent, trackAddToCart } from '@/lib/pixelEvents';
import { ProductJsonLd } from '@/components/seo/JsonLd';
import ProductMediaGallery from '@/components/product/ProductMediaGallery';

export default function ProductPage() {
  const navigate = useNavigate();
  const { slug } = useParams<{ slug: string }>();
  const product = products.find(p => p.slug === slug);
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<string>();
  const [selectedColor, setSelectedColor] = useState<string>();
  const [activeTab, setActiveTab] = useState<'desc' | 'spec' | 'reviews'>('desc');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  // mainImage state removed — handled by ProductMediaGallery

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

  const productUrl = `https://immbd.com/product/${product.slug}`;
  const discount = product.originalPrice ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0;
  const sizes = [...new Set(product.variants?.map(v => v.size).filter(Boolean))];
  const colors = product.variants?.filter(v => v.color).reduce((acc, v) => {
    if (v.color && !acc.find(a => a.color === v.color)) acc.push({ color: v.color, hex: v.colorHex || '#000' });
    return acc;
  }, [] as { color: string; hex: string }[]) || [];

  const variantLabel = [selectedSize, selectedColor].filter(Boolean).join('/') || undefined;

  const handleAddToCart = () => {
    addToCart(product, quantity, { size: selectedSize, color: selectedColor });
    trackAddToCart({ id: product.id, name: product.name, price: product.price, category: product.category }, quantity, variantLabel);
  };

  const handleBuyNow = () => {
    trackAddToCart({ id: product.id, name: product.name, price: product.price, category: product.category }, quantity, variantLabel);
    setCheckoutOpen(true);
  };

  const nextImage = () => setMainImage(i => (i + 1) % product.images.length);
  const prevImage = () => setMainImage(i => (i - 1 + product.images.length) % product.images.length);

  return (
    <>
      <Helmet>
        <title>{`${product.name} | I Mega Mart`}</title>
        <meta name="description" content={product.shortDescription || product.description.slice(0, 155)} />
        <link rel="canonical" href={productUrl} />
        <meta property="og:title" content={product.name} />
        <meta property="og:description" content={product.shortDescription || product.description.slice(0, 155)} />
        <meta property="og:image" content={product.images[0]} />
        <meta property="og:url" content={productUrl} />
        <meta property="og:type" content="product" />
        <meta property="product:price:amount" content={String(product.price)} />
        <meta property="product:price:currency" content="BDT" />
      </Helmet>
      <ProductJsonLd
        name={product.name}
        description={product.description}
        image={product.images[0]}
        price={product.price}
        sku={product.sku}
        rating={product.rating}
        reviewCount={product.reviewCount}
        inStock={product.stock > 0}
        url={productUrl}
      />

      <main className="pb-24 md:pb-6 animate-fade-in">
        {/* Mobile: Edge-to-edge image gallery */}
        <div className="md:hidden">
          {/* Image Gallery */}
          <div className="relative aspect-square bg-secondary">
            {/* Back button - top left */}
            <button onClick={() => navigate(-1)} className="absolute top-3 left-3 z-10 w-9 h-9 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center shadow-md active:scale-95 transition-transform">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <OptimizedImage src={product.images[mainImage]} alt={product.name} loading="eager" widths={[400, 600, 800]} className="w-full h-full" />

            {/* Swipe arrows */}
            {product.images.length > 1 && (
              <>
                <button onClick={prevImage} className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-background/70 backdrop-blur-sm flex items-center justify-center shadow-sm">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button onClick={nextImage} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-background/70 backdrop-blur-sm flex items-center justify-center shadow-sm">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            {/* Discount badge */}
            {discount > 0 && (
              <span className="absolute top-3 right-3 bg-primary text-primary-foreground text-xs font-bold px-2.5 py-1 rounded-full shadow">
                -{discount}%
              </span>
            )}

            {/* Image dots */}
            {product.images.length > 1 && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                {product.images.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setMainImage(i)}
                    className={`h-1.5 rounded-full transition-all duration-300 ${i === mainImage ? 'bg-background w-5' : 'bg-background/50 w-1.5'}`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Thumbnail strip */}
          {product.images.length > 1 && (
            <div className="flex gap-2 px-4 py-2.5 overflow-x-auto">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setMainImage(i)}
                  className={`w-14 h-14 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${i === mainImage ? 'border-primary shadow-sm' : 'border-transparent opacity-60'}`}
                >
                  <OptimizedImage src={img} alt={`${product.name} thumbnail`} widths={[56, 112]} placeholder={false} className="w-full h-full" />
                </button>
              ))}
            </div>
          )}

          {/* Product Info Card */}
          <div className="px-4 pt-3 space-y-3">
            {/* Category */}
            <Link to={`/shop?cat=${product.categorySlug}`} className="text-[11px] text-primary font-semibold uppercase tracking-wide hover:underline">
              {product.category}
            </Link>

            {/* Title */}
            <h1 className="text-lg font-heading font-bold leading-snug">{product.name}</h1>

            {/* Rating */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className={`w-3.5 h-3.5 ${i < Math.round(product.rating) ? 'fill-accent text-accent' : 'text-border'}`} />
                ))}
              </div>
              <span className="text-xs font-medium">{product.rating}</span>
              <span className="text-xs text-muted-foreground">({product.reviewCount} রিভিউ)</span>
            </div>

            {/* Price */}
            <div className="flex items-center gap-2.5 bg-secondary/50 rounded-xl px-3 py-2.5">
              <span className="text-2xl font-heading font-extrabold text-primary">৳{product.price.toLocaleString()}</span>
              {product.originalPrice && (
                <>
                  <span className="text-sm text-muted-foreground line-through">৳{product.originalPrice.toLocaleString()}</span>
                  <span className="text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">-{discount}% ছাড়</span>
                </>
              )}
            </div>

            {/* Stock & Social Proof */}
            <div className="flex items-center justify-between">
              {product.stock > 0 ? (
                <span className="text-xs font-medium text-success bg-success/10 px-2.5 py-1 rounded-full">
                  ✅ {product.stock < 5 ? `মাত্র ${product.stock}টি বাকি!` : `স্টকে আছে`}
                </span>
              ) : (
                <span className="text-xs font-medium text-destructive bg-destructive/10 px-2.5 py-1 rounded-full">❌ স্টক শেষ</span>
              )}
              {product.reviewCount > 50 && (
                <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                  🔥 {Math.floor(product.reviewCount * 1.2)}+ বিক্রি
                </span>
              )}
            </div>

            {/* Variants */}
            {sizes.length > 0 && (
              <div>
                <p className="text-xs font-semibold mb-2 text-muted-foreground uppercase tracking-wide">সাইজ</p>
                <div className="flex gap-2 flex-wrap">
                  {sizes.map(s => (
                    <button
                      key={s}
                      onClick={() => setSelectedSize(s)}
                      className={`px-4 py-2 border rounded-xl text-sm font-medium transition-all ${
                        selectedSize === s
                          ? 'border-primary bg-primary/10 text-primary shadow-sm'
                          : 'border-border hover:border-foreground/30'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {colors.length > 0 && (
              <div>
                <p className="text-xs font-semibold mb-2 text-muted-foreground uppercase tracking-wide">
                  রং {selectedColor && <span className="normal-case font-normal">— {selectedColor}</span>}
                </p>
                <div className="flex gap-2.5">
                  {colors.map(c => (
                    <button
                      key={c.color}
                      onClick={() => setSelectedColor(c.color)}
                      title={c.color}
                      className={`w-9 h-9 rounded-full border-2 transition-all ${
                        selectedColor === c.color ? 'border-primary ring-2 ring-primary/20 scale-110' : 'border-border'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div>
              <p className="text-xs font-semibold mb-2 text-muted-foreground uppercase tracking-wide">পরিমাণ</p>
              <div className="flex items-center gap-0 border rounded-xl w-fit overflow-hidden">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="px-3.5 py-2.5 hover:bg-secondary transition-colors active:bg-secondary">
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-5 py-2.5 text-sm font-bold border-x min-w-[48px] text-center bg-secondary/30">{quantity}</span>
                <button onClick={() => setQuantity(q => Math.min(product.stock, q + 1))} className="px-3.5 py-2.5 hover:bg-secondary transition-colors active:bg-secondary">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Trust badges */}
            <div className="grid grid-cols-3 gap-2 py-2">
              <div className="flex flex-col items-center gap-1 text-center p-2 rounded-xl bg-secondary/40">
                <Truck className="w-4 h-4 text-primary" />
                <span className="text-[10px] font-medium text-muted-foreground leading-tight">দ্রুত ডেলিভারি</span>
              </div>
              <div className="flex flex-col items-center gap-1 text-center p-2 rounded-xl bg-secondary/40">
                <Shield className="w-4 h-4 text-primary" />
                <span className="text-[10px] font-medium text-muted-foreground leading-tight">নিরাপদ পেমেন্ট</span>
              </div>
              <div className="flex flex-col items-center gap-1 text-center p-2 rounded-xl bg-secondary/40">
                <RotateCcw className="w-4 h-4 text-primary" />
                <span className="text-[10px] font-medium text-muted-foreground leading-tight">সহজ রিটার্ন</span>
              </div>
            </div>
          </div>
        </div>

        {/* Desktop layout */}
        <div className="container hidden md:block py-6">
          <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-5">
            <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-foreground hover:text-primary transition-colors font-medium">
              <ArrowLeft className="w-4 h-4" /> ফিরে যান
            </button>
            <span className="text-border">|</span>
            <Link to="/" className="hover:text-primary transition-colors">হোম</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link to="/shop" className="hover:text-primary transition-colors">শপ</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-foreground font-medium line-clamp-1">{product.name}</span>
          </nav>

          <div className="grid md:grid-cols-2 gap-10">
            {/* Images */}
            <div>
              <div className="aspect-square rounded-lg overflow-hidden border bg-secondary mb-3">
                <OptimizedImage src={product.images[mainImage]} alt={product.name} loading="eager" widths={[400, 640, 960]} className="w-full h-full" />
              </div>
              {product.images.length > 1 && (
                <div className="flex gap-2">
                  {product.images.map((img, i) => (
                    <button key={i} onClick={() => setMainImage(i)} className={`w-16 h-16 rounded-md overflow-hidden border-2 ${i === mainImage ? 'border-primary' : 'border-transparent'}`}>
                      <OptimizedImage src={img} alt={`${product.name} thumbnail`} widths={[64, 128]} placeholder={false} className="w-full h-full" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Info */}
            <div>
              <Link to={`/shop?cat=${product.categorySlug}`} className="text-xs text-primary font-medium hover:underline">{product.category}</Link>
              <h1 className="text-2xl font-heading font-bold mt-1 mb-2">{product.name}</h1>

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

              <div className="mb-4">
                {product.stock > 0 ? (
                  <span className="text-sm text-success font-medium">✅ {product.stock < 5 ? `মাত্র ${product.stock}টি বাকি!` : `${product.stock}টি আছে`}</span>
                ) : (
                  <span className="text-sm text-destructive font-medium">❌ স্টক শেষ</span>
                )}
              </div>

              {product.reviewCount > 50 && (
                <p className="text-xs text-muted-foreground mb-4 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 text-accent" /> এই সপ্তাহে {Math.floor(product.reviewCount * 1.2)}+ জন কিনেছেন
                </p>
              )}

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

              <div className="mb-5">
                <p className="text-sm font-medium mb-2">পরিমাণ:</p>
                <div className="flex items-center gap-0 border rounded-lg w-fit">
                  <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="px-3 py-2 hover:bg-secondary transition-colors"><Minus className="w-4 h-4" /></button>
                  <span className="px-4 py-2 text-sm font-medium border-x min-w-[40px] text-center">{quantity}</span>
                  <button onClick={() => setQuantity(q => Math.min(product.stock, q + 1))} className="px-3 py-2 hover:bg-secondary transition-colors"><Plus className="w-4 h-4" /></button>
                </div>
              </div>

              <div className="flex gap-3 mb-5">
                <Button className="flex-1 h-11" onClick={handleAddToCart} disabled={product.stock === 0}>
                  <ShoppingCart className="w-4 h-4 mr-2" /> কার্টে যোগ করুন
                </Button>
                <Button variant="outline" className="flex-1 h-11 border-primary text-primary hover:bg-primary hover:text-primary-foreground" onClick={handleBuyNow} disabled={product.stock === 0}>
                  <Zap className="w-4 h-4 mr-2" /> এখনই কিনুন
                </Button>
              </div>

              <div className="space-y-2 text-sm text-muted-foreground border-t pt-4">
                <p className="flex items-center gap-2"><Truck className="w-4 h-4" /> ঢাকায় ২-৩ দিনে ডেলিভারি</p>
                <p className="flex items-center gap-2"><Truck className="w-4 h-4" /> ঢাকার বাইরে ৩-৫ দিনে ডেলিভারি</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="container mt-6 md:mt-8 border-t pt-5">
          <div className="flex gap-0 overflow-x-auto border-b mb-4 -mx-4 px-4 md:mx-0 md:px-0">
            {([['desc', 'বিবরণ'], ['spec', 'স্পেসিফিকেশন'], ['reviews', `রিভিউ (${productReviews.length})`]] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setActiveTab(key as any)}
                className={`pb-2.5 px-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === key
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {activeTab === 'desc' && (
            <p className="text-sm text-foreground/80 leading-relaxed max-w-2xl px-4 md:px-0">{product.description}</p>
          )}
          {activeTab === 'spec' && product.specifications && (
            <div className="max-w-md px-4 md:px-0">
              {product.specifications.map((s, i) => (
                <div key={i} className={`flex py-3 text-sm ${i % 2 === 0 ? 'bg-secondary/30' : ''} ${i > 0 ? '' : ''} px-3 rounded-lg`}>
                  <span className="font-medium w-2/5 text-muted-foreground">{s.key}</span>
                  <span className="text-foreground">{s.value}</span>
                </div>
              ))}
            </div>
          )}
          {activeTab === 'reviews' && (
            <div className="space-y-3 max-w-2xl px-4 md:px-0">
              {productReviews.length > 0 ? productReviews.map(r => (
                <div key={r.id} className="border rounded-xl p-3.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-accent text-accent' : 'text-border'}`} />)}
                    </div>
                    <span className="text-[10px] text-muted-foreground">{r.createdAt}</span>
                  </div>
                  <p className="text-sm mb-1.5 leading-relaxed">{r.comment}</p>
                  <p className="text-xs font-medium text-muted-foreground">{r.customerName}</p>
                </div>
              )) : <p className="text-sm text-muted-foreground">এখনো কোনো রিভিউ নেই</p>}
            </div>
          )}
        </div>

        {/* Related */}
        {related.length > 0 && (
          <section className="container mt-8 md:mt-10">
            <h2 className="text-lg font-heading font-bold mb-4">সম্পর্কিত পণ্য</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
              {related.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </section>
        )}
      </main>

      {/* Mobile sticky CTA bar */}
      <div className="fixed bottom-16 left-0 right-0 z-30 md:hidden">
        <div className="bg-background/95 backdrop-blur-md border-t shadow-[0_-2px_10px_rgba(0,0,0,0.06)] px-4 py-2.5 flex gap-2.5">
          <Button className="flex-1 h-11 rounded-xl text-sm font-semibold shadow-sm" onClick={handleAddToCart} disabled={product.stock === 0}>
            <ShoppingCart className="w-4 h-4 mr-1.5" /> কার্টে যোগ করুন
          </Button>
          <Button
            variant="outline"
            className="flex-1 h-11 rounded-xl text-sm font-semibold border-primary text-primary hover:bg-primary hover:text-primary-foreground"
            onClick={handleBuyNow}
            disabled={product.stock === 0}
          >
            <Zap className="w-4 h-4 mr-1.5" /> এখনই কিনুন
          </Button>
        </div>
      </div>

      <BuyNowCheckout open={checkoutOpen} onClose={() => setCheckoutOpen(false)} product={product} quantity={quantity} selectedVariant={{ size: selectedSize, color: selectedColor }} />
    </>
  );
}

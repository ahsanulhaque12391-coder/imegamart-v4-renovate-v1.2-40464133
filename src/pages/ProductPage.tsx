import { useMemo, useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Star, ShoppingCart, Zap, Truck, ChevronRight, Minus, Plus, Shield, RotateCcw, ArrowLeft, Tag, Package, AlertTriangle } from 'lucide-react';
import { useProduct, useProducts } from '@/hooks/useProducts';
import { useReviews } from '@/hooks/useSettings';
import { useCart } from '@/contexts/CartContext';
import ProductCard from '@/components/product/ProductCard';
import { Button } from '@/components/ui/button';
import BuyNowCheckout from '@/components/checkout/BuyNowCheckout';
import { trackViewContent, trackAddToCart } from '@/lib/pixelEvents';
import { ProductJsonLd, BreadcrumbJsonLd } from '@/components/seo/JsonLd';
import ProductMediaGallery from '@/components/product/ProductMediaGallery';
import ReviewForm from '@/components/product/ReviewForm';
import { useI18n } from '@/lib/i18n';
import type { Review } from '@/types';

export default function ProductPage() {
  const navigate = useNavigate();
  const { slug } = useParams<{ slug: string }>();
  const { data: product, isLoading } = useProduct(slug || '');
  const { data: allProducts = [] } = useProducts();
  const { data: allReviews = [] } = useReviews();
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<string>();
  const [selectedColor, setSelectedColor] = useState<string>();
  const [activeTab, setActiveTab] = useState<'desc' | 'spec' | 'reviews' | 'attributes'>('desc');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const { t } = useI18n();

  const productReviews = useMemo(() => product ? allReviews.filter((r: Review) => r.productId === product.id) : [], [product, allReviews]);
  const related = useMemo(() => product ? allProducts.filter(p => p.categorySlug === product.categorySlug && p.id !== product.id).slice(0, 4) : [], [product, allProducts]);

  // Collect variant images for selected color (must be before early returns)
  const variantImages = useMemo(() => {
    if (!selectedColor || !product?.variants) return undefined;
    const imgs: string[] = [];
    product.variants
      .filter(v => v.color === selectedColor)
      .forEach(v => {
        if (v.images && v.images.length > 0) {
          imgs.push(...v.images);
        } else if (v.image) {
          imgs.push(v.image);
        }
      });
    return imgs.length > 0 ? imgs : undefined;
  }, [selectedColor, product?.variants]);

  useEffect(() => {
    if (product) {
      trackViewContent({ id: product.id, name: product.name, price: product.price, category: product.category });
    }
  }, [product]);

  if (isLoading) {
    return (
      <div className="container py-16 text-center">
        <div className="animate-pulse space-y-4">
          <div className="h-64 bg-secondary rounded-xl" />
          <div className="h-8 bg-secondary rounded-lg w-1/3" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container py-16 text-center">
        <h1 className="text-xl font-heading font-bold mb-2">{t('product.notFound')}</h1>
        <Link to="/shop" className="text-primary hover:underline text-sm">{t('product.backToShop')}</Link>
      </div>
    );
  }

  const productUrl = `https://imegamartbd.com/product/${product.slug}`;
  const discount = product.originalPrice ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0;
  const sizes = [...new Set(product.variants?.map(v => v.size).filter(Boolean))];
  const colors = product.variants?.filter(v => v.color).reduce((acc, v) => {
    if (v.color && !acc.find(a => a.color === v.color)) acc.push({ color: v.color, hex: v.colorHex || '#000' });
    return acc;
  }, [] as { color: string; hex: string }[]) || [];
  const attributes = product.attributes ?? [];
  const hasAttributes = attributes.length > 0;

  // Get variant-specific price
  const selectedVariantData = product.variants?.find(v =>
    (!selectedSize || v.size === selectedSize) && (!selectedColor || v.color === selectedColor)
  );
  const displayPrice = selectedVariantData?.price ?? product.price;
  const availableStock = selectedVariantData?.stock ?? product.stock;
  const outOfStock = availableStock <= 0;

  useEffect(() => {
    if (availableStock > 0) {
      setQuantity(q => Math.min(q, availableStock));
    }
  }, [availableStock]);

  const variantLabel = [selectedSize, selectedColor].filter(Boolean).join('/') || undefined;

  const handleAddToCart = () => {
    addToCart(product, quantity, { size: selectedSize, color: selectedColor });
    trackAddToCart({ id: product.id, name: product.name, price: displayPrice, category: product.category }, quantity, variantLabel);
  };

  const handleBuyNow = () => {
    trackAddToCart({ id: product.id, name: product.name, price: displayPrice, category: product.category }, quantity, variantLabel);
    setCheckoutOpen(true);
  };

  const stockLabel = availableStock > 0
    ? (availableStock < 5 ? `✅ ${t('product.onlyLeft', { count: availableStock })}` : `✅ ${t('product.inStock')}`)
    : `❌ ${t('product.outOfStock')}`;
  const stockLabelDesktop = availableStock > 0
    ? (availableStock < 5 ? `✅ ${t('product.onlyLeft', { count: availableStock })}` : `✅ ${t('product.inStockCount', { count: availableStock })}`)
    : `❌ ${t('product.outOfStock')}`;

  const tabItems = [
    { id: 'desc' as const, label: t('product.description') },
    ...(product.specifications?.length ? [{ id: 'spec' as const, label: t('product.specifications') }] : []),
    ...(hasAttributes ? [{ id: 'attributes' as const, label: `Attributes (${attributes.length})` }] : []),
    { id: 'reviews' as const, label: `${t('product.reviews')} (${productReviews.length})` },
  ];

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
        <meta property="og:site_name" content="I Mega Mart" />
        <meta property="product:price:amount" content={String(displayPrice)} />
        <meta property="product:price:currency" content="BDT" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={product.name} />
        <meta name="twitter:description" content={product.shortDescription || product.description.slice(0, 155)} />
        <meta name="twitter:image" content={product.images[0]} />
      </Helmet>
      <ProductJsonLd name={product.name} description={product.description} image={product.images[0]} price={displayPrice} sku={product.sku} rating={product.rating} reviewCount={product.reviewCount} inStock={product.stock > 0} url={productUrl} />
      <BreadcrumbJsonLd items={[
        { name: t('nav.home'), url: 'https://immbd.com' },
        { name: t('nav.shop'), url: 'https://immbd.com/shop' },
        { name: product.category, url: `https://immbd.com/shop?cat=${product.categorySlug}` },
        { name: product.name, url: productUrl },
      ]} />

      <main className="pb-[calc(9rem+env(safe-area-inset-bottom))] md:pb-6 animate-fade-in">
        {/* ═══ Mobile Layout ═══ */}
        <div className="md:hidden">
          <div className="relative">
            <button onClick={() => navigate(-1)} className="absolute top-3 left-3 z-20 w-9 h-9 rounded-xl bg-background/80 backdrop-blur-sm flex items-center justify-center shadow-md active:scale-95 transition-transform">
              <ArrowLeft className="w-4 h-4" />
            </button>
            {discount > 0 && <span className="absolute top-3 right-3 z-20 bg-primary text-primary-foreground text-xs font-bold px-2.5 py-1 rounded-xl shadow">-{discount}%</span>}
            <ProductMediaGallery images={product.images} media={product.media} productName={product.name} eager variantImages={variantImages} />
          </div>
          <div className="px-4 pt-4 space-y-3.5">
            <Link to={`/shop?cat=${product.categorySlug}`} className="text-[11px] text-primary font-semibold uppercase tracking-wide hover:underline">{product.category}</Link>
            <h1 className="text-lg font-heading font-bold leading-snug">{product.name}</h1>

            {/* Rating */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-0.5">
                {[...Array(5)].map((_, i) => <Star key={i} className={`w-3.5 h-3.5 ${i < Math.round(product.rating) ? 'fill-accent text-accent' : 'text-border'}`} />)}
              </div>
              <span className="text-xs font-medium">{product.rating}</span>
              <span className="text-xs text-muted-foreground">({product.reviewCount} {t('product.reviews')})</span>
            </div>

            {/* Price */}
            <div className="flex items-center gap-2.5 bg-secondary/50 rounded-2xl px-4 py-3">
              <span className="text-2xl font-heading font-extrabold text-primary">৳{displayPrice.toLocaleString()}</span>
              {product.originalPrice && (
                <>
                  <span className="text-sm text-muted-foreground line-through">৳{product.originalPrice.toLocaleString()}</span>
                  <span className="text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-lg">-{discount}%</span>
                </>
              )}
            </div>

            {/* Stock + Brand */}
            <div className="flex items-center justify-between">
              <span className={`text-xs font-medium px-2.5 py-1 rounded-lg ${product.stock > 0 ? 'text-success bg-success/10' : 'text-destructive bg-destructive/10'}`}>{stockLabel}</span>
              {product.brand && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Tag className="w-3 h-3" /> {product.brand}
                </span>
              )}
            </div>

            {/* Quick attributes display */}
            {hasAttributes && (
              <div className="flex flex-wrap gap-2">
                {attributes.slice(0, 4).map((attr, i) => (
                  <span key={i} className="inline-flex items-center gap-1 text-[11px] bg-secondary/60 px-2.5 py-1 rounded-lg">
                    <span className="text-muted-foreground">{attr.name}:</span>
                    <span className="font-medium">{attr.value}</span>
                  </span>
                ))}
              </div>
            )}

            {/* Size selector */}
            {sizes.length > 0 && (
              <div>
                <p className="text-xs font-semibold mb-2 text-muted-foreground uppercase tracking-wide">{t('product.size')}</p>
                <div className="flex gap-2 flex-wrap">
                  {sizes.map(s => (
                      <button key={s} onClick={() => setSelectedSize(selectedSize === s ? undefined : s)}
                      className={`px-4 py-2 border rounded-xl text-sm font-medium transition-all duration-200 ${selectedSize === s ? 'border-primary bg-primary/10 text-primary shadow-sm' : 'border-border hover:border-foreground/30'}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Color selector */}
            {colors.length > 0 && (
              <div>
                <p className="text-xs font-semibold mb-2 text-muted-foreground uppercase tracking-wide">
                  {t('product.color')} {selectedColor && <span className="normal-case font-normal">— {selectedColor}</span>}
                </p>
                <div className="flex gap-2.5">
                  {colors.map(c => (
                      <button key={c.color} onClick={() => setSelectedColor(selectedColor === c.color ? undefined : c.color)} title={c.color}
                      className={`w-9 h-9 rounded-xl border-2 transition-all duration-200 ${selectedColor === c.color ? 'border-primary ring-2 ring-primary/20 scale-110' : 'border-border'}`}
                      style={{ backgroundColor: c.hex }} />
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div>
              <p className="text-xs font-semibold mb-2 text-muted-foreground uppercase tracking-wide">{t('product.quantity')}</p>
              <div className="flex items-center gap-0 border rounded-xl w-fit overflow-hidden">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="px-3.5 py-2.5 hover:bg-secondary transition-colors"><Minus className="w-4 h-4" /></button>
                <span className="px-5 py-2.5 text-sm font-bold border-x min-w-[48px] text-center bg-secondary/30">{quantity}</span>
                 <button onClick={() => setQuantity(q => Math.min(availableStock, q + 1))} className="px-3.5 py-2.5 hover:bg-secondary transition-colors" disabled={outOfStock}><Plus className="w-4 h-4" /></button>
              </div>
            </div>

            {/* Trust badges */}
            <div className="grid grid-cols-3 gap-2 py-2">
              <div className="flex flex-col items-center gap-1.5 text-center p-2.5 rounded-2xl bg-secondary/40">
                <Truck className="w-4 h-4 text-primary" />
                <span className="text-[10px] font-medium text-muted-foreground leading-tight">{t('product.fastDelivery')}</span>
              </div>
              <div className="flex flex-col items-center gap-1.5 text-center p-2.5 rounded-2xl bg-secondary/40">
                <Shield className="w-4 h-4 text-primary" />
                <span className="text-[10px] font-medium text-muted-foreground leading-tight">{t('product.safePayment')}</span>
              </div>
              <div className="flex flex-col items-center gap-1.5 text-center p-2.5 rounded-2xl bg-secondary/40">
                <RotateCcw className="w-4 h-4 text-primary" />
                <span className="text-[10px] font-medium text-muted-foreground leading-tight">{t('product.easyReturn')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ═══ Desktop Layout ═══ */}
        <div className="container hidden md:block py-6">
          <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
            <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-foreground hover:text-primary transition-colors duration-200 font-medium">
              <ArrowLeft className="w-4 h-4" /> {t('product.goBack')}
            </button>
            <span className="text-border">|</span>
            <Link to="/" className="hover:text-primary transition-colors">{t('nav.home')}</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link to="/shop" className="hover:text-primary transition-colors">{t('nav.shop')}</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-foreground font-medium line-clamp-1">{product.name}</span>
          </nav>

          <div className="grid md:grid-cols-2 gap-10">
            <ProductMediaGallery images={product.images} media={product.media} productName={product.name} eager variantImages={variantImages} />
            <div>
              <Link to={`/shop?cat=${product.categorySlug}`} className="text-xs text-primary font-medium hover:underline">{product.category}</Link>
              <h1 className="text-2xl font-heading font-bold mt-1.5 mb-2.5">{product.name}</h1>

              {/* Rating */}
              <div className="flex items-center gap-2 mb-4">
                <div className="flex items-center gap-0.5">
                  {[...Array(5)].map((_, i) => <Star key={i} className={`w-4 h-4 ${i < Math.round(product.rating) ? 'fill-accent text-accent' : 'text-border'}`} />)}
                </div>
                <span className="text-sm font-medium">{product.rating}</span>
                <span className="text-sm text-muted-foreground">({product.reviewCount} {t('product.reviews')})</span>
                {product.brand && (
                  <span className="text-xs text-muted-foreground ml-2 flex items-center gap-1 border-l pl-2 border-border">
                    <Tag className="w-3 h-3" /> {product.brand}
                  </span>
                )}
              </div>

              {/* Price */}
              <div className="flex items-baseline gap-3 mb-4 p-4 bg-secondary/30 rounded-2xl">
                <span className="text-3xl font-heading font-extrabold text-primary">৳{displayPrice.toLocaleString()}</span>
                {product.originalPrice && (
                  <>
                    <span className="text-lg text-muted-foreground line-through">৳{product.originalPrice.toLocaleString()}</span>
                    <span className="text-sm font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-lg">-{discount}%</span>
                  </>
                )}
              </div>

              {/* Stock */}
              <div className="mb-4">
                <span className={`text-sm font-medium ${product.stock > 0 ? 'text-success' : 'text-destructive'}`}>{stockLabelDesktop}</span>
              </div>

              {product.reviewCount > 50 && (
                <p className="text-xs text-muted-foreground mb-4 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 text-accent" /> {t('product.boughtThisWeek', { count: Math.floor(product.reviewCount * 1.2) })}
                </p>
              )}

              {/* Quick attributes on desktop */}
              {hasAttributes && (
                <div className="mb-4 p-3 border rounded-xl bg-secondary/20">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Package className="w-3.5 h-3.5 text-primary" />
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Product Details</span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                    {attributes.map((attr, i) => (
                      <div key={i} className="flex items-center justify-between text-sm py-1">
                        <span className="text-muted-foreground">{attr.name}</span>
                        <span className="font-medium">{attr.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Size selector */}
              {sizes.length > 0 && (
                <div className="mb-4">
                  <p className="text-sm font-medium mb-2">{t('product.size')}:</p>
                  <div className="flex gap-2 flex-wrap">
                    {sizes.map(s => (
                      <button key={s} onClick={() => setSelectedSize(selectedSize === s ? undefined : s)}
                        className={`px-4 py-2 border rounded-xl text-sm font-medium transition-all duration-200 ${selectedSize === s ? 'border-primary bg-primary/10 text-primary' : 'hover:border-foreground/30'}`}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Color selector */}
              {colors.length > 0 && (
                <div className="mb-4">
                  <p className="text-sm font-medium mb-2">{t('product.color')}: {selectedColor && <span className="font-normal text-muted-foreground">{selectedColor}</span>}</p>
                  <div className="flex gap-2.5">
                    {colors.map(c => (
                      <button key={c.color} onClick={() => setSelectedColor(selectedColor === c.color ? undefined : c.color)} title={c.color}
                        className={`w-9 h-9 rounded-xl border-2 transition-all duration-200 ${selectedColor === c.color ? 'border-primary ring-2 ring-primary/20 scale-110' : 'border-border hover:border-foreground/30'}`}
                        style={{ backgroundColor: c.hex }} />
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity */}
              <div className="mb-5">
                <p className="text-sm font-medium mb-2">{t('product.quantity')}:</p>
                <div className="flex items-center gap-0 border rounded-xl w-fit overflow-hidden">
                  <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="px-3.5 py-2.5 hover:bg-secondary transition-colors"><Minus className="w-4 h-4" /></button>
                  <span className="px-5 py-2.5 text-sm font-bold border-x min-w-[48px] text-center bg-secondary/30">{quantity}</span>
                  <button onClick={() => setQuantity(q => Math.min(product.stock, q + 1))} className="px-3.5 py-2.5 hover:bg-secondary transition-colors"><Plus className="w-4 h-4" /></button>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 mb-5">
                 <Button className="flex-1 h-12 rounded-xl text-sm gap-2 shadow-sm" onClick={handleAddToCart} disabled={outOfStock}>
                  <ShoppingCart className="w-4 h-4" /> {t('product.addToCart')}
                </Button>
                 <Button variant="outline" className="flex-1 h-12 rounded-xl text-sm border-primary text-primary hover:bg-primary hover:text-primary-foreground gap-2" onClick={handleBuyNow} disabled={outOfStock}>
                  <Zap className="w-4 h-4" /> {t('product.buyNow')}
                </Button>
              </div>

              {/* Delivery info */}
              <div className="space-y-2.5 text-sm text-muted-foreground border-t pt-4">
                <p className="flex items-center gap-2.5"><Truck className="w-4 h-4 text-primary" /> {t('product.dhakaDelivery')}</p>
                <p className="flex items-center gap-2.5"><Truck className="w-4 h-4 text-primary" /> {t('product.outsideDhakaDelivery')}</p>
                {product.weight && <p className="flex items-center gap-2.5"><Package className="w-4 h-4 text-primary" /> Weight: {product.weight}</p>}
              </div>
            </div>
          </div>
        </div>

        {/* ═══ Tabs Section ═══ */}
        <div className="container mt-6 md:mt-10 border-t pt-5">
          <div className="flex gap-0 overflow-x-auto border-b mb-5 -mx-4 px-4 md:mx-0 md:px-0">
            {tabItems.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors duration-200 shrink-0 ${activeTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Description */}
          {activeTab === 'desc' && (
            <div className="prose prose-sm max-w-none text-foreground/80">
              <p className="whitespace-pre-line">{product.description}</p>
            </div>
          )}

          {/* Specifications */}
          {activeTab === 'spec' && product.specifications && (
            <div className="max-w-xl">
              {product.specifications.map((s, i) => (
                <div key={i} className="flex justify-between py-3 border-b border-border/50 text-sm last:border-0">
                  <span className="text-muted-foreground">{s.key}</span>
                  <span className="font-medium">{s.value}</span>
                </div>
              ))}
            </div>
          )}

          {/* Attributes */}
          {activeTab === 'attributes' && hasAttributes && (
            <div className="max-w-xl">
              {attributes.map((attr, i) => (
                <div key={i} className="flex justify-between py-3 border-b border-border/50 text-sm last:border-0">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <Tag className="w-3.5 h-3.5 text-primary" /> {attr.name}
                  </span>
                  <span className="font-medium">{attr.value}</span>
                </div>
              ))}
            </div>
          )}

          {/* Reviews */}
          {activeTab === 'reviews' && (
            <div className="space-y-4">
              {productReviews.length > 0 ? productReviews.map((r: Review) => (
                <div key={r.id} className="border border-border/50 rounded-2xl p-4">
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="w-8 h-8 rounded-xl bg-primary/8 flex items-center justify-center">
                      <span className="text-xs font-bold text-primary">{r.customerName.charAt(0)}</span>
                    </div>
                    <span className="text-sm font-medium">{r.customerName}</span>
                    <div className="flex gap-0.5">
                      {[...Array(5)].map((_, i) => <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-accent text-accent' : 'text-border'}`} />)}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{r.comment}</p>
                </div>
              )) : <p className="text-sm text-muted-foreground py-4">{t('product.noReviews')}</p>}
              
              <ReviewForm productId={product.id} />
            </div>
          )}
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <div className="container mt-10">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-1 h-6 rounded-full bg-primary" />
              <h2 className="!mb-0">{t('product.related')}</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-5">
              {related.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        )}

        {/* Sticky CTA Mobile */}
        <div className="fixed left-0 right-0 bottom-[calc(60px+env(safe-area-inset-bottom))] bg-background/95 backdrop-blur-xl border-t p-3 flex gap-2 md:hidden z-50 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
          <Button className="flex-1 h-11 rounded-xl gap-2 shadow-sm" onClick={handleAddToCart} disabled={outOfStock}>
            <ShoppingCart className="w-4 h-4" /> {t('product.addToCartShort')}
          </Button>
          <Button variant="outline" className="flex-1 h-11 rounded-xl border-primary text-primary gap-2" onClick={handleBuyNow} disabled={outOfStock}>
            <Zap className="w-4 h-4" /> {t('product.buyNow')}
          </Button>
        </div>
      </main>

      <BuyNowCheckout open={checkoutOpen} onClose={() => setCheckoutOpen(false)} product={product} quantity={quantity} selectedVariant={{ size: selectedSize, color: selectedColor }} />
    </>
  );
}

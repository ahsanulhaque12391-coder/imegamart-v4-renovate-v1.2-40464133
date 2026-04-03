import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import BackButton from '@/components/ui/back-button';
import { Trash2, Minus, Plus, ShoppingBag, ChevronRight, ArrowRight } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import { useState, useEffect, useRef } from 'react';
import CheckoutModal from '@/components/checkout/CheckoutModal';
import { trackViewCart, toGA4Item } from '@/lib/pixelEvents';
import { useI18n } from '@/lib/i18n';

export default function CartPage() {
  const { items, removeFromCart, updateQuantity, subtotal, couponDiscount, appliedCoupon, applyCoupon, removeCoupon, itemCount } = useCart();
  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const trackedView = useRef(false);
  const { t } = useI18n();

  useEffect(() => {
    if (items.length > 0 && !trackedView.current) {
      const ga4Items = items.map(i => toGA4Item({ id: i.product.id, name: i.product.name, price: i.product.price, category: i.product.category }, i.quantity));
      trackViewCart(ga4Items, subtotal);
      trackedView.current = true;
    }
  }, [items, subtotal]);

  const handleApplyCoupon = async () => {
    const error = await applyCoupon(couponCode);
    if (error) setCouponError(error);
    else { setCouponError(''); setCouponCode(''); }
  };

  if (items.length === 0) {
    return (
      <>
        <Helmet>
          <title>{`${t('nav.cart')} | I Mega Mart`}</title>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>
        <main className="container py-16 text-center">
          <ShoppingBag className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
          <h1 className="text-xl font-heading font-bold mb-2">{t('cart.empty')}</h1>
          <p className="text-sm text-muted-foreground mb-4">{t('cart.emptyDesc')}</p>
          <Link to="/shop"><Button>{t('cart.startShopping')}</Button></Link>
        </main>
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>{`${t('nav.cart')} (${itemCount}) | I Mega Mart`}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <main className="container py-4 md:py-6">
        <nav className="flex items-center gap-1 text-xs text-muted-foreground mb-4">
          <BackButton className="md:hidden mr-1" fallback="/" />
          <Link to="/" className="hover:text-primary hidden md:inline">{t('nav.home')}</Link><ChevronRight className="w-3 h-3 hidden md:inline" />
          <span className="text-foreground font-medium">{t('nav.cart')}</span>
        </nav>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            <h1 className="text-lg font-heading font-bold mb-2">{t('nav.cart')} ({t('cart.items', { count: itemCount })})</h1>
            {items.map((item, idx) => (
              <div key={`${item.product.id}-${item.selectedVariant?.size || ''}-${item.selectedVariant?.color || ''}-${idx}`} className="flex gap-3 border rounded-lg p-3">
                <Link to={`/product/${item.product.slug}`} className="shrink-0">
                  <img src={item.product.images[0]} alt={item.product.name} className="w-20 h-20 rounded-md object-cover" />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/product/${item.product.slug}`} className="text-sm font-medium hover:text-primary line-clamp-2">{item.product.name}</Link>
                  {item.selectedVariant?.size && <p className="text-xs text-muted-foreground mt-0.5">{t('cart.size')}: {item.selectedVariant.size}</p>}
                  <p className="text-sm font-bold text-primary mt-1">৳{item.product.price.toLocaleString()}</p>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-0 border rounded">
                      <button onClick={() => updateQuantity(item.product.id, item.quantity - 1, item.selectedVariant)} className="px-2 py-1 hover:bg-secondary"><Minus className="w-3 h-3" /></button>
                      <span className="px-3 py-1 text-xs font-medium border-x">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.product.id, item.quantity + 1, item.selectedVariant)} className="px-2 py-1 hover:bg-secondary"><Plus className="w-3 h-3" /></button>
                    </div>
                    <button onClick={() => removeFromCart(item.product.id, item.selectedVariant)} className="p-1 text-muted-foreground hover:text-destructive transition-colors"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold">৳{(item.product.price * item.quantity).toLocaleString()}</p>
                </div>
              </div>
            ))}
            <Link to="/shop" className="text-sm text-primary hover:underline inline-block mt-2">{t('cart.continueShopping')}</Link>
          </div>

          <div className="lg:sticky lg:top-20 h-fit">
            <div className="border rounded-lg p-4">
              <h2 className="font-heading font-bold mb-3">{t('cart.orderSummary')}</h2>
              <div className="mb-4">
                {appliedCoupon ? (
                  <div className="flex items-center justify-between bg-success/10 rounded-lg px-3 py-2">
                    <span className="text-sm text-success font-medium">✅ {appliedCoupon.code}</span>
                    <button onClick={removeCoupon} className="text-xs text-destructive hover:underline">{t('cart.removeCoupon')}</button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input value={couponCode} onChange={e => { setCouponCode(e.target.value); setCouponError(''); }} placeholder={t('cart.couponPlaceholder')}
                      className="flex-1 px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" />
                    <Button variant="outline" size="sm" onClick={handleApplyCoupon} disabled={!couponCode}>{t('cart.applyCoupon')}</Button>
                  </div>
                )}
                {couponError && <p className="text-xs text-destructive mt-1">{couponError}</p>}
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">{t('cart.subtotal')}</span><span>৳{subtotal.toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">{t('cart.deliveryCharge')}</span><span className="text-muted-foreground">{t('cart.atCheckout')}</span></div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-success"><span>{t('cart.discount')}</span><span>-৳{couponDiscount.toLocaleString()}</span></div>
                )}
                <div className="border-t pt-2 flex justify-between font-heading font-bold text-base">
                  <span>{t('cart.total')}</span><span className="text-primary">৳{(subtotal - couponDiscount).toLocaleString()}</span>
                </div>
              </div>
              <Button className="w-full mt-4 h-12 text-base gap-2" onClick={() => setCheckoutOpen(true)}>
                {t('cart.placeOrder')} <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </main>

      {/* Mobile sticky checkout bar */}
      <div className="fixed bottom-16 md:bottom-0 left-0 right-0 bg-background border-t p-3 z-50 lg:hidden">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">{t('cart.total')}: <span className="text-primary font-bold">৳{(subtotal - couponDiscount).toLocaleString()}</span></span>
          <span className="text-xs text-muted-foreground">{t('cart.items', { count: itemCount })}</span>
        </div>
        <Button className="w-full h-12 text-base gap-2" onClick={() => setCheckoutOpen(true)}>
          {t('cart.placeOrder')} <ArrowRight className="w-4 h-4" />
        </Button>
      </div>

      <CheckoutModal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} />
    </>
  );
}

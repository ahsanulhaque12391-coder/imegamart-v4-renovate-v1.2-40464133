import { useLocation, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { CheckCircle, Package, MapPin, Phone, User, CreditCard, ShoppingBag, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n';
import confetti from '@/lib/confetti';
import { useEffect } from 'react';

interface OrderDetails {
  orderId: string;
  customerName: string;
  customerPhone: string;
  district: string;
  address: string;
  items: { productName: string; quantity: number; price: number; variant?: string; image?: string }[];
  subtotal: number;
  delivery: number;
  discount?: number;
  total: number;
  payment: string;
}

export default function OrderConfirmation() {
  const location = useLocation();
  const order = location.state as OrderDetails | null;
  const { t } = useI18n();

  useEffect(() => {
    confetti();
  }, []);

  if (!order) {
    return (
      <main className="container py-16 text-center">
        <ShoppingBag className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
        <h1 className="text-xl font-heading font-bold mb-2">কোনো অর্ডার পাওয়া যায়নি</h1>
        <Link to="/shop"><Button>শপিং করুন</Button></Link>
      </main>
    );
  }

  const paymentLabel = order.payment === 'cod' ? 'ক্যাশ অন ডেলিভারি' : order.payment === 'bkash' ? 'bKash' : 'Nagad';

  return (
    <>
      <Helmet>
        <title>অর্ডার সফল! | I Mega Mart</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <main className="container max-w-2xl py-6 md:py-10 px-4">
        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4 animate-bounce">
            <CheckCircle className="w-10 h-10 text-success" />
          </div>
          <h1 className="text-2xl md:text-3xl font-heading font-bold text-foreground mb-2">
            🎉 অর্ডার সফল হয়েছে!
          </h1>
          <p className="text-muted-foreground">
            ধন্যবাদ আপনার অর্ডারের জন্য। আমরা শীঘ্রই আপনার সাথে যোগাযোগ করবো।
          </p>
        </div>

        {/* Order ID Card */}
        <div className="bg-primary/5 border border-primary/20 rounded-2xl p-5 text-center mb-6">
          <p className="text-sm text-muted-foreground mb-1">অর্ডার আইডি</p>
          <p className="text-2xl font-mono font-bold text-primary tracking-wider">{order.orderId}</p>
        </div>

        {/* Order Items */}
        <div className="border rounded-2xl overflow-hidden mb-6">
          <div className="bg-secondary/50 px-4 py-3 border-b">
            <h2 className="font-heading font-bold text-sm flex items-center gap-2">
              <Package className="w-4 h-4" /> অর্ডারকৃত পণ্য
            </h2>
          </div>
          <div className="divide-y">
            {order.items.map((item, i) => (
              <div key={i} className="flex items-center gap-3 p-4">
                {item.image && (
                  <img src={item.image} alt={item.productName} className="w-14 h-14 rounded-lg object-cover border" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium line-clamp-1">{item.productName}</p>
                  {item.variant && <p className="text-xs text-muted-foreground">{item.variant}</p>}
                  <p className="text-xs text-muted-foreground">পরিমাণ: {item.quantity}</p>
                </div>
                <p className="text-sm font-bold shrink-0">৳{(item.price * item.quantity).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Delivery & Payment Info */}
        <div className="grid md:grid-cols-2 gap-4 mb-6">
          <div className="border rounded-2xl p-4 space-y-3">
            <h3 className="font-heading font-bold text-sm mb-2">ডেলিভারি তথ্য</h3>
            <div className="flex items-start gap-2 text-sm">
              <User className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <span>{order.customerName}</span>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <Phone className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <span>{order.customerPhone}</span>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <MapPin className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <span>{order.address}, {order.district}</span>
            </div>
          </div>
          <div className="border rounded-2xl p-4">
            <h3 className="font-heading font-bold text-sm mb-3">পেমেন্ট সারাংশ</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">সাবটোটাল</span>
                <span>৳{order.subtotal.toLocaleString()}</span>
              </div>
              {(order.discount ?? 0) > 0 && (
                <div className="flex justify-between text-success">
                  <span>ডিসকাউন্ট</span>
                  <span>-৳{order.discount!.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">ডেলিভারি</span>
                <span>{order.delivery === 0 ? 'ফ্রি!' : `৳${order.delivery}`}</span>
              </div>
              <div className="flex justify-between font-bold text-base border-t pt-2">
                <span>মোট</span>
                <span className="text-primary">৳{order.total.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-2 mt-2 pt-2 border-t">
                <CreditCard className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm">{paymentLabel}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Link to={`/track-order?oid=${order.orderId}`} className="flex-1">
            <Button variant="outline" className="w-full h-12 gap-2">
              <Package className="w-4 h-4" /> অর্ডার ট্র্যাক করুন
            </Button>
          </Link>
          <Link to="/shop" className="flex-1">
            <Button className="w-full h-12 gap-2">
              শপিং চালিয়ে যান <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </main>
    </>
  );
}

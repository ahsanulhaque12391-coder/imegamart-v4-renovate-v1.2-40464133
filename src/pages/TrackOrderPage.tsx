import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Package, Truck, CheckCircle, Clock, XCircle, MapPin, CreditCard, ChevronRight, Loader2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface TrackedOrder {
  orderId: string;
  customerName: string;
  district: string;
  status: string;
  trackingNumber: string | null;
  courierName: string | null;
  subtotal: number;
  delivery: number;
  discount: number;
  total: number;
  payment: string;
  createdAt: string;
  items: { product_name: string; variant: string | null; quantity: number; price: number; total: number }[];
}

const STATUS_CONFIG: Record<string, { label: string; icon: React.ReactNode; color: string; step: number }> = {
  pending: { label: 'পেন্ডিং', icon: <Clock className="w-5 h-5" />, color: 'text-yellow-600 bg-yellow-50 border-yellow-200', step: 1 },
  confirmed: { label: 'কনফার্মড', icon: <CheckCircle className="w-5 h-5" />, color: 'text-blue-600 bg-blue-50 border-blue-200', step: 2 },
  processing: { label: 'প্রসেসিং', icon: <Package className="w-5 h-5" />, color: 'text-purple-600 bg-purple-50 border-purple-200', step: 3 },
  shipped: { label: 'শিপড', icon: <Truck className="w-5 h-5" />, color: 'text-indigo-600 bg-indigo-50 border-indigo-200', step: 4 },
  delivered: { label: 'ডেলিভার্ড', icon: <CheckCircle className="w-5 h-5" />, color: 'text-green-600 bg-green-50 border-green-200', step: 5 },
  cancelled: { label: 'বাতিল', icon: <XCircle className="w-5 h-5" />, color: 'text-red-600 bg-red-50 border-red-200', step: 0 },
  returned: { label: 'রিটার্ন', icon: <XCircle className="w-5 h-5" />, color: 'text-orange-600 bg-orange-50 border-orange-200', step: 0 },
};

const STEPS = [
  { key: 'pending', label: 'অর্ডার গৃহীত', icon: Clock },
  { key: 'confirmed', label: 'কনফার্মড', icon: CheckCircle },
  { key: 'processing', label: 'প্রসেসিং', icon: Package },
  { key: 'shipped', label: 'শিপড', icon: Truck },
  { key: 'delivered', label: 'ডেলিভার্ড', icon: CheckCircle },
];

export default function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const [orderId, setOrderId] = useState(searchParams.get('oid') || '');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [searched, setSearched] = useState(false);

  const [orders, setOrders] = useState<TrackedOrder[]>([]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) {
      setError('ফোন নম্বর দিন');
      return;
    }
    setLoading(true);
    setError('');
    setOrder(null);
    setOrders([]);
    setSearched(true);

    try {
      const params = new URLSearchParams({ phone: phone.trim() });
      if (orderId.trim()) params.set('order_id', orderId.trim());
      const res = await fetch(`/api/track-order.php?${params}`);
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'অর্ডার খুঁজে পাওয়া যায়নি');
      } else if (data.order) {
        setOrder(data.order);
      } else if (data.orders) {
        setOrders(data.orders);
      }
    } catch {
      setError('সার্ভারে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  };

  const selectOrder = (o: TrackedOrder) => {
    setOrder(o);
    setOrders([]);
    setOrderId(o.orderId);
  };

  const statusConfig = order ? (STATUS_CONFIG[order.status] || STATUS_CONFIG.pending) : null;
  const currentStep = statusConfig?.step ?? 0;
  const isCancelled = order?.status === 'cancelled' || order?.status === 'returned';
  const paymentLabel = order?.payment === 'cod' ? 'ক্যাশ অন ডেলিভারি' : order?.payment === 'bkash' ? 'bKash' : order?.payment === 'nagad' ? 'Nagad' : order?.payment;

  return (
    <>
      <Helmet>
        <title>অর্ডার ট্র্যাক করুন | I Mega Mart</title>
        <meta name="description" content="আপনার অর্ডারের স্ট্যাটাস ট্র্যাক করুন। অর্ডার আইডি ও ফোন নম্বর দিয়ে খুঁজুন।" />
      </Helmet>
      <main className="container max-w-2xl py-6 md:py-10 px-4">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1 text-xs text-muted-foreground mb-6">
          <Link to="/" className="hover:text-primary">হোম</Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-foreground font-medium">অর্ডার ট্র্যাক</span>
        </nav>

        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Truck className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl md:text-3xl font-heading font-bold mb-2">অর্ডার ট্র্যাক করুন</h1>
          <p className="text-muted-foreground text-sm">আপনার অর্ডার আইডি এবং ফোন নম্বর দিয়ে অর্ডারের বর্তমান অবস্থা জানুন</p>
        </div>

        {/* Search Form */}
        <form onSubmit={handleTrack} className="border rounded-2xl p-5 mb-6 space-y-3">
          <div>
            <label htmlFor="track-phone" className="text-sm font-medium mb-1 block">ফোন নম্বর <span className="text-destructive">*</span></label>
            <input id="track-phone" type="tel" value={phone} onChange={e => { setPhone(e.target.value); setError(''); }}
              className="w-full px-4 py-3 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="01XXXXXXXXX" />
          </div>
          <div>
            <label htmlFor="track-oid" className="text-sm font-medium mb-1 block">অর্ডার আইডি <span className="text-muted-foreground text-xs">(ঐচ্ছিক)</span></label>
            <input id="track-oid" value={orderId} onChange={e => { setOrderId(e.target.value); setError(''); }}
              className="w-full px-4 py-3 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 font-mono"
              placeholder="যেমন: IM12345678" />
          </div>
          {error && (
            <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/5 border border-destructive/20 rounded-xl p-3">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <Button type="submit" className="w-full h-12 text-base gap-2" disabled={loading}>
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> খোঁজা হচ্ছে...</> : <><Search className="w-4 h-4" /> ট্র্যাক করুন</>}
          </Button>
        </form>

        {/* Order Result */}
        {order && statusConfig && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Status Badge */}
            <div className={`flex items-center gap-3 border rounded-2xl p-4 ${statusConfig.color}`}>
              {statusConfig.icon}
              <div>
                <p className="font-bold text-base">অর্ডার #{order.orderId}</p>
                <p className="text-sm font-medium">স্ট্যাটাস: {statusConfig.label}</p>
              </div>
            </div>

            {/* Progress Steps */}
            {!isCancelled && (
              <div className="border rounded-2xl p-5">
                <h3 className="font-heading font-bold text-sm mb-4">ডেলিভারি প্রগ্রেস</h3>
                <div className="flex items-center justify-between relative">
                  {/* Line */}
                  <div className="absolute top-5 left-[10%] right-[10%] h-0.5 bg-border" />
                  <div className="absolute top-5 left-[10%] h-0.5 bg-primary transition-all duration-500" style={{ width: `${Math.max(0, (currentStep - 1) / 4) * 80}%` }} />
                  
                  {STEPS.map((step, i) => {
                    const StepIcon = step.icon;
                    const isActive = currentStep >= i + 1;
                    const isCurrent = currentStep === i + 1;
                    return (
                      <div key={step.key} className="flex flex-col items-center relative z-10">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                          isCurrent ? 'bg-primary text-primary-foreground border-primary scale-110 shadow-md' :
                          isActive ? 'bg-primary text-primary-foreground border-primary' :
                          'bg-background text-muted-foreground border-border'
                        }`}>
                          <StepIcon className="w-4 h-4" />
                        </div>
                        <span className={`text-[10px] md:text-xs mt-2 font-medium text-center ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Courier Info */}
            {order.trackingNumber && (
              <div className="border rounded-2xl p-4 flex items-center gap-3 bg-secondary/30">
                <Truck className="w-5 h-5 text-primary shrink-0" />
                <div>
                  <p className="text-sm font-medium">{order.courierName || 'কুরিয়ার'}</p>
                  <p className="text-xs text-muted-foreground">ট্র্যাকিং: <span className="font-mono font-bold text-foreground">{order.trackingNumber}</span></p>
                </div>
              </div>
            )}

            {/* Order Items */}
            <div className="border rounded-2xl overflow-hidden">
              <div className="bg-secondary/50 px-4 py-3 border-b">
                <h3 className="font-heading font-bold text-sm flex items-center gap-2">
                  <Package className="w-4 h-4" /> অর্ডারকৃত পণ্য
                </h3>
              </div>
              <div className="divide-y">
                {order.items.map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-4">
                    <div>
                      <p className="text-sm font-medium">{item.product_name}</p>
                      {item.variant && <p className="text-xs text-muted-foreground">{item.variant}</p>}
                      <p className="text-xs text-muted-foreground">পরিমাণ: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-bold">৳{Number(item.total).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Summary */}
            <div className="border rounded-2xl p-4">
              <h3 className="font-heading font-bold text-sm mb-3">পেমেন্ট সারাংশ</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">সাবটোটাল</span><span>৳{order.subtotal.toLocaleString()}</span></div>
                {order.discount > 0 && <div className="flex justify-between text-green-600"><span>ডিসকাউন্ট</span><span>-৳{order.discount.toLocaleString()}</span></div>}
                <div className="flex justify-between"><span className="text-muted-foreground">ডেলিভারি</span><span>{order.delivery === 0 ? 'ফ্রি!' : `৳${order.delivery}`}</span></div>
                <div className="flex justify-between font-bold text-base border-t pt-2"><span>মোট</span><span className="text-primary">৳{order.total.toLocaleString()}</span></div>
                <div className="flex items-center gap-2 mt-2 pt-2 border-t text-muted-foreground">
                  <CreditCard className="w-4 h-4" /><span>{paymentLabel}</span>
                </div>
              </div>
            </div>

            {/* Info */}
            <div className="flex items-start gap-3 text-sm text-muted-foreground border rounded-2xl p-4">
              <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p><span className="font-medium text-foreground">{order.customerName}</span></p>
                <p>{order.district}</p>
                <p className="text-xs mt-1">অর্ডার তারিখ: {new Date(order.createdAt).toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
              </div>
            </div>
          </div>
        )}

        {/* Multiple orders list */}
        {orders.length > 0 && (
          <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h3 className="font-heading font-bold text-sm text-muted-foreground">আপনার {orders.length}টি অর্ডার পাওয়া গেছে — বিস্তারিত দেখতে ক্লিক করুন:</h3>
            {orders.map(o => {
              const sc = STATUS_CONFIG[o.status] || STATUS_CONFIG.pending;
              return (
                <button key={o.orderId} onClick={() => selectOrder(o)}
                  className="w-full text-left border rounded-2xl p-4 hover:border-primary/40 hover:shadow-sm transition-all flex items-center justify-between">
                  <div>
                    <p className="text-sm font-mono font-bold">#{o.orderId}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(o.createdAt).toLocaleDateString('bn-BD')} — ৳{o.total.toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${sc.color}`}>{sc.label}</span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* No result */}
        {searched && !loading && !order && orders.length === 0 && !error && (
          <div className="text-center py-8 text-muted-foreground">
            <Search className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>কোনো অর্ডার পাওয়া যায়নি</p>
          </div>
        )}
      </main>
    </>
  );
}

import { useState, useEffect, useRef } from 'react';
import { createOrder as createOrderApi } from '@/services/api';
import { useCart } from '@/contexts/CartContext';
import { ALL_DISTRICTS } from '@/lib/districts';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, X, AlertTriangle, ShieldAlert, ShieldCheck, Loader2 } from 'lucide-react';
import type { CourierFraudResult } from '@/lib/courierFraudCheck';
import { z } from 'zod';
import { trackPurchase, trackInitiateCheckout, trackAddPaymentInfo, trackAddShippingInfo, toGA4Item } from '@/lib/pixelEvents';
import { sanitizeHTML, sanitizePhone, isHoneypotFilled } from '@/lib/security';
import { checkPhone, shouldBlockCOD, getRiskLevel, recordOrder, type FraudRecord } from '@/lib/fraudChecker';
import { toast } from 'sonner';
import { createBkashPayment, storePendingOrder } from '@/services/bkashService';
import { getBkashPaymentType } from '@/services/paymentConfig';
import bkashIcon from '@/assets/bkash.png';
import nagadIcon from '@/assets/nagad.png';

const schema = z.object({
  name: z.string().trim().min(1, 'নাম দিন').max(100),
  phone: z.string().regex(/^01[3-9]\d{8}$/, 'সঠিক ফোন নম্বর দিন (01XXXXXXXXX)'),
  district: z.string().min(1, 'জেলা নির্বাচন করুন'),
  address: z.string().trim().min(1, 'ঠিকানা লিখুন').max(500),
});

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
}

export default function CheckoutModal({ open, onClose }: CheckoutModalProps) {
  const { items, subtotal, couponDiscount, getDeliveryCharge, total, clearCart, itemCount, appliedCoupon } = useCart();
  const [form, setForm] = useState({ name: '', phone: '', district: '', address: '' });
  const [honeypot, setHoneypot] = useState('');
  const [payment, setPayment] = useState<'cod' | 'bkash' | 'nagad'>('cod');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [apiError, setApiError] = useState('');
  const [fraudRecord, setFraudRecord] = useState<FraudRecord | null>(null);
  const [codBlocked, setCodBlocked] = useState(false);
  const [bkashMerchantMode, setBkashMerchantMode] = useState(false);
  const [bkashLoading, setBkashLoading] = useState(false);
  const [courierFraud, setCourierFraud] = useState<{ riskLevel: string; riskScore: number; codBlocked: boolean; courierData: CourierFraudResult[] } | null>(null);
  const [courierChecking, setCourierChecking] = useState(false);
  const courierCheckTimeout = useRef<ReturnType<typeof setTimeout>>();
  const trackedCheckout = useRef(false);

  useEffect(() => {
    if (open) {
      getBkashPaymentType().then(type => setBkashMerchantMode(type === 'merchant')).catch(() => {});
      if (items.length > 0 && !trackedCheckout.current) {
        const ecomItems = items.map(i => toGA4Item({ id: i.product.id, name: i.product.name, price: i.product.price, category: i.product.category }, i.quantity));
        trackInitiateCheckout(subtotal, itemCount, ecomItems);
        trackedCheckout.current = true;
      }
    }
    if (!open) trackedCheckout.current = false;
  }, [open, items.length, subtotal, itemCount]);

  if (!open) return null;

  const delivery = form.district ? getDeliveryCharge(form.district) : 0;
  const orderTotal = total(form.district || 'ঢাকা');

  const handleChange = (field: string, value: string) => {
    setForm(f => ({ ...f, [field]: value }));
    setErrors(e => ({ ...e, [field]: '' }));
    setApiError('');

    if (field === 'district' && value) {
      const ecomItems = items.map(i => toGA4Item({ id: i.product.id, name: i.product.name, price: i.product.price, category: i.product.category }, i.quantity));
      const shippingTier = value.includes('ঢাকা') ? 'inside_dhaka' : 'outside_dhaka';
      trackAddShippingInfo(ecomItems, subtotal, shippingTier);
    }
  };

  const handlePhoneChange = (value: string) => {
    handleChange('phone', value);
    const clean = value.replace(/[^0-9]/g, '');
    if (/^01[3-9]\d{8}$/.test(clean)) {
      const record = checkPhone(clean);
      setFraudRecord(record);
      const blocked = shouldBlockCOD(clean);
      setCodBlocked(blocked);
      if (blocked && payment === 'cod') setPayment('bkash');

      // Courier API fraud check (debounced)
      clearTimeout(courierCheckTimeout.current);
      courierCheckTimeout.current = setTimeout(async () => {
        setCourierChecking(true);
        try {
          const res = await fetch('/api/fraud-check.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: clean }),
          });
          if (res.ok) {
            const json = await res.json();
            setCourierFraud(json);
            if (json.codBlocked) {
              setCodBlocked(true);
              if (payment === 'cod') setPayment('bkash');
            }
          }
        } catch { /* API fail = don't block */ }
        setCourierChecking(false);
      }, 500);
    } else {
      setFraudRecord(null);
      setCodBlocked(false);
      setCourierFraud(null);
    }
  };

  const handleSubmit = async () => {
    if (isHoneypotFilled(honeypot)) return;
    if (fraudRecord?.isBlacklisted) {
      setErrors({ phone: 'এই নম্বর থেকে অর্ডার গ্রহণ করা সম্ভব নয়' });
      return;
    }

    const sanitizedForm = {
      name: sanitizeHTML(form.name),
      phone: sanitizePhone(form.phone),
      district: sanitizeHTML(form.district),
      address: sanitizeHTML(form.address),
    };

    const result = schema.safeParse(sanitizedForm);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach(i => { fieldErrors[i.path[0] as string] = i.message; });
      setErrors(fieldErrors);
      return;
    }

    if (payment === 'cod' && codBlocked) {
      setErrors({ phone: 'এই নম্বরে ক্যাশ অন ডেলিভারি বন্ধ আছে। অন্য পেমেন্ট পদ্ধতি ব্যবহার করুন।' });
      return;
    }

    const ecomItems = items.map(i => toGA4Item({ id: i.product.id, name: i.product.name, price: i.product.price, category: i.product.category }, i.quantity));
    trackAddPaymentInfo(orderTotal, payment, ecomItems);

    const id = 'IM' + Date.now().toString().slice(-8);
    const orderData = {
      orderId: id,
      customerName: sanitizedForm.name,
      customerPhone: sanitizedForm.phone,
      district: sanitizedForm.district,
      address: sanitizedForm.address,
      items: items.map(i => ({
        productId: i.product.id,
        productName: i.product.name,
        quantity: i.quantity,
        price: i.product.price,
        variant: i.selectedVariant ? [i.selectedVariant.size, i.selectedVariant.color].filter(Boolean).join(' / ') : undefined,
      })),
      subtotal,
      delivery,
      discount: couponDiscount,
      total: orderTotal,
      payment,
      couponCode: appliedCoupon?.code,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    // bKash Merchant API mode — tokenized checkout redirect
    if (payment === 'bkash' && bkashMerchantMode) {
      setBkashLoading(true);
      setApiError('');
      try {
        const result = await createBkashPayment(orderTotal, id);
        if (result.data?.bkashURL) {
          storePendingOrder({ ...orderData, couponCode: appliedCoupon?.code });
          window.location.href = result.data.bkashURL;
          return;
        }
        throw new Error('bKash URL পাওয়া যায়নি');
      } catch (err: any) {
        setApiError(err.message || 'bKash পেমেন্ট শুরু করতে ব্যর্থ');
        setBkashLoading(false);
      }
      return;
    }

    // COD, bKash (number mode), or Nagad — direct order
    setLoading(true);
    setApiError('');

    try {
      await createOrderApi(orderData);
      setOrderId(id);
      setSuccess(true);
      recordOrder(form.phone, orderTotal);
      trackPurchase(
        id, orderTotal,
        items.map(i => ({ id: i.product.id, quantity: i.quantity, name: i.product.name, price: i.product.price, category: i.product.category })),
        delivery, appliedCoupon?.code,
        { name: form.name, phone: form.phone, district: form.district },
      );
      clearCart();
    } catch (err: any) {
      setApiError(err.message || 'অর্ডার তৈরি করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  };

  const riskLevel = fraudRecord ? getRiskLevel(fraudRecord.riskScore) : null;

  const payments = [
    { id: 'cod' as const, label: '💵 ক্যাশ অন ডেলিভারি', desc: 'পণ্য হাতে পেয়ে পেমেন্ট করুন', icon: null, disabled: codBlocked },
    { id: 'bkash' as const, label: 'bKash', desc: 'bKash মোবাইল ব্যাংকিং', icon: bkashIcon, disabled: false },
    { id: 'nagad' as const, label: 'Nagad', desc: 'Nagad মোবাইল ব্যাংকিং', icon: nagadIcon, disabled: false },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      <div className="absolute inset-0 bg-foreground/50" onClick={success ? () => { setSuccess(false); onClose(); } : onClose} />
      <div className="relative bg-background w-full md:max-w-lg md:rounded-xl rounded-t-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-background border-b p-4 flex items-center justify-between z-10">
          <h2 className="font-heading font-bold">{success ? 'অর্ডার সফল!' : 'অর্ডার করুন'}</h2>
          <button onClick={() => { setSuccess(false); onClose(); }} aria-label="বন্ধ করুন"><X className="w-5 h-5" /></button>
        </div>

        {success ? (
          <div className="p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-success" />
            </div>
            <h3 className="text-lg font-heading font-bold mb-1">অর্ডার সফল হয়েছে!</h3>
            <p className="text-sm text-muted-foreground mb-2">অর্ডার আইডি: <span className="font-mono font-bold text-foreground">{orderId}</span></p>
            <p className="text-sm text-muted-foreground mb-6">আমরা শীঘ্রই আপনার সাথে যোগাযোগ করবো</p>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => { setSuccess(false); onClose(); }}>শপিং চালিয়ে যান</Button>
            </div>
          </div>
        ) : (
          <div className="p-4 space-y-4">
            {/* Summary */}
            <div className="bg-secondary/50 rounded-lg p-3">
              <p className="text-sm font-medium mb-1">{itemCount} টি পণ্য • সাবটোটাল: ৳{subtotal.toLocaleString()}</p>
            </div>

            {/* API Error */}
            {apiError && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{apiError}</AlertDescription>
              </Alert>
            )}

            {/* Fraud Alert */}
            {fraudRecord?.isBlacklisted && (
              <Alert variant="destructive">
                <ShieldAlert className="h-4 w-4" />
                <AlertDescription>এই ফোন নম্বর ব্লকলিস্টে আছে। অর্ডার গ্রহণ করা সম্ভব নয়।</AlertDescription>
              </Alert>
            )}
            {!fraudRecord?.isBlacklisted && riskLevel === 'high' && (
              <Alert className="border-destructive/50 bg-destructive/5">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                <AlertDescription className="text-destructive">⚠️ এই নম্বরে ক্যাশ অন ডেলিভারি বন্ধ আছে। অনুগ্রহ করে bKash বা Nagad ব্যবহার করুন।</AlertDescription>
              </Alert>
            )}
            {!fraudRecord?.isBlacklisted && riskLevel === 'medium' && (
              <Alert className="border-amber-500/50 bg-amber-500/5">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-700">এই নম্বরের পূর্ববর্তী অর্ডার ইতিহাসে কিছু সমস্যা পাওয়া গেছে।</AlertDescription>
              </Alert>
            )}

            {/* Courier Fraud Check Status */}
            {courierChecking && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground p-2 bg-secondary/30 rounded-lg">
                <Loader2 className="w-4 h-4 animate-spin" /> কুরিয়ার হিস্ট্রি চেক হচ্ছে...
              </div>
            )}
            {courierFraud && !courierChecking && (
              <div className={`p-3 rounded-lg border text-sm space-y-1 ${
                courierFraud.riskLevel === 'high' ? 'border-destructive/50 bg-destructive/5' :
                courierFraud.riskLevel === 'medium' ? 'border-amber-500/50 bg-amber-50' :
                'border-green-500/50 bg-green-50'
              }`}>
                <div className="flex items-center gap-2 font-medium">
                  {courierFraud.riskLevel === 'safe' && <ShieldCheck className="w-4 h-4 text-green-600" />}
                  {courierFraud.riskLevel === 'medium' && <AlertTriangle className="w-4 h-4 text-amber-600" />}
                  {courierFraud.riskLevel === 'high' && <ShieldAlert className="w-4 h-4 text-destructive" />}
                  <span className={
                    courierFraud.riskLevel === 'high' ? 'text-destructive' :
                    courierFraud.riskLevel === 'medium' ? 'text-amber-700' : 'text-green-700'
                  }>
                    {courierFraud.riskLevel === 'safe' ? '✅ কুরিয়ার হিস্ট্রি ভালো' :
                     courierFraud.riskLevel === 'medium' ? '⚠️ কিছু রিটার্ন/বাতিল ইতিহাস আছে' :
                     '🚫 উচ্চ রিটার্ন হার — ঝুঁকিপূর্ণ'}
                  </span>
                </div>
                {courierFraud.courierData?.filter(c => c.available).map(c => (
                  <div key={c.source} className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                    <span className="capitalize font-medium">{c.source}:</span>
                    <span>ডেলিভারি {c.totalDelivered}</span>
                    <span>রিটার্ন {c.totalReturned}</span>
                    <span>বাতিল {c.totalCancelled}</span>
                    {c.totalParcels > 0 && <span className="font-medium">({c.deliveryRate}% সফল)</span>}
                  </div>
                ))}
                {courierFraud.codBlocked && (
                  <p className="text-xs text-destructive font-medium mt-1">ক্যাশ অন ডেলিভারি বন্ধ — bKash/Nagad ব্যবহার করুন</p>
                )}
              </div>
            )}

            {/* Form */}
            <div className="space-y-2.5">
              <input type="text" name="website_url" value={honeypot} onChange={e => setHoneypot(e.target.value)}
                className="absolute -left-[9999px] opacity-0 h-0 w-0" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              <div>
                <label htmlFor="checkout-name" className="sr-only">আপনার নাম</label>
                <input id="checkout-name" value={form.name} onChange={e => handleChange('name', e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" placeholder="আপনার নাম *" />
                {errors.name && <p className="text-xs text-destructive mt-0.5">{errors.name}</p>}
              </div>
              <div>
                <label htmlFor="checkout-phone" className="sr-only">ফোন নম্বর</label>
                <input id="checkout-phone" type="tel" value={form.phone} onChange={e => handlePhoneChange(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" placeholder="ফোন নম্বর * (01XXXXXXXXX)" />
                {errors.phone && <p className="text-xs text-destructive mt-0.5">{errors.phone}</p>}
              </div>
              <div>
                <label htmlFor="checkout-district" className="sr-only">জেলা</label>
                <select id="checkout-district" value={form.district} onChange={e => handleChange('district', e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary bg-background">
                  <option value="">জেলা নির্বাচন করুন *</option>
                  {ALL_DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                {errors.district && <p className="text-xs text-destructive mt-0.5">{errors.district}</p>}
              </div>
              <div>
                <label htmlFor="checkout-address" className="sr-only">ঠিকানা</label>
                <textarea id="checkout-address" value={form.address} onChange={e => handleChange('address', e.target.value)} rows={2}
                  className="w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary resize-none" placeholder="সম্পূর্ণ ঠিকানা * (বাসা, রোড, এলাকা)" />
                {errors.address && <p className="text-xs text-destructive mt-0.5">{errors.address}</p>}
              </div>
            </div>

            {/* Payment */}
            <div>
              <p className="text-sm font-medium mb-2">পেমেন্ট পদ্ধতি</p>
              <div className="space-y-2">
                {payments.map(p => (
                  <button key={p.id} onClick={() => !p.disabled && setPayment(p.id)} disabled={p.disabled}
                    className={`w-full flex items-center gap-3 p-3 border rounded-lg text-left transition-colors ${p.disabled ? 'opacity-50 cursor-not-allowed bg-muted' : ''} ${payment === p.id && !p.disabled ? 'border-primary bg-primary/5' : 'hover:border-foreground/20'}`}>
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${payment === p.id ? 'border-primary' : 'border-border'}`}>
                      {payment === p.id && <div className="w-2 h-2 rounded-full bg-primary" />}
                    </div>
                    <div className="flex-1 flex items-center gap-2">
                      {p.icon && <img src={p.icon} alt={p.label} className="w-6 h-6 object-contain" />}
                      <p className="text-sm font-medium">{p.label}</p>
                      <p className="text-xs text-muted-foreground">{p.desc}</p>
                    </div>
                    {p.disabled && <span className="text-xs text-destructive font-medium">বন্ধ</span>}
                  </button>
                ))}
              </div>
              {payment === 'bkash' && (
                <div className="mt-2 p-3 bg-primary/5 border border-primary/20 rounded-lg text-sm">
                  <p className="font-medium mb-1 text-primary">💳 bKash পেমেন্ট:</p>
                  <p className="text-muted-foreground">অর্ডার কনফার্মের পর bKash পেমেন্ট নম্বর পাঠানো হবে।</p>
                </div>
              )}
              {payment === 'nagad' && (
                <div className="mt-2 p-3 bg-secondary/50 rounded-lg text-sm">
                  <p className="font-medium mb-1">Nagad পেমেন্ট:</p>
                  <p className="text-muted-foreground">অর্ডার কনফার্মের পর পেমেন্ট নম্বর পাঠানো হবে।</p>
                </div>
              )}
            </div>

            {/* Total */}
            <div className="border-t pt-3 space-y-1.5 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">সাবটোটাল</span><span>৳{subtotal.toLocaleString()}</span></div>
              {couponDiscount > 0 && <div className="flex justify-between text-success"><span>ডিসকাউন্ট</span><span>-৳{couponDiscount.toLocaleString()}</span></div>}
              <div className="flex justify-between"><span className="text-muted-foreground">ডেলিভারি</span><span>{form.district ? (delivery === 0 ? 'ফ্রি!' : `৳${delivery}`) : 'জেলা নির্বাচন করুন'}</span></div>
              <div className="flex justify-between font-heading font-bold text-base border-t pt-2"><span>মোট</span><span className="text-primary">৳{orderTotal.toLocaleString()}</span></div>
            </div>

            <Button className="w-full h-11" onClick={handleSubmit} disabled={loading || bkashLoading || fraudRecord?.isBlacklisted}>
              {loading ? 'অর্ডার হচ্ছে...' : bkashLoading ? '🔄 bKash এ যাচ্ছে...' : fraudRecord?.isBlacklisted ? '🚫 অর্ডার ব্লক করা আছে' : payment === 'bkash' && bkashMerchantMode ? '💳 bKash দিয়ে পে করুন' : '✅ অর্ডার নিশ্চিত করুন'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createOrder as createOrderApi, getDeliveryCharges } from '@/services/api';
import { ALL_DISTRICTS, isDhakaDistrict } from '@/lib/districts';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, X, ShieldAlert, AlertTriangle, ArrowLeft, Copy, Loader2 } from 'lucide-react';
import { z } from 'zod';
import { trackPurchase, trackAddPaymentInfo, trackInitiateCheckout, trackAddShippingInfo, toGA4Item } from '@/lib/pixelEvents';
import { sanitizeHTML, sanitizePhone, isHoneypotFilled } from '@/lib/security';
import { checkPhone, shouldBlockCOD, getRiskLevel, recordOrder, type FraudRecord } from '@/lib/fraudChecker';
import { toast } from 'sonner';
import { getSiteSettings } from '@/lib/siteSettings';
import { createBkashPayment, storePendingOrder } from '@/services/bkashService';
import { getBkashPaymentType } from '@/services/paymentConfig';
import bkashIcon from '@/assets/bkash.png';
import nagadIcon from '@/assets/nagad.png';
import type { Product, DeliveryCharges } from '@/types';

const schema = z.object({
  name: z.string().trim().min(1, 'নাম দিন').max(100),
  phone: z.string().regex(/^01[3-9]\d{8}$/, 'সঠিক ফোন নম্বর দিন (01XXXXXXXXX)'),
  district: z.string().min(1, 'জেলা নির্বাচন করুন'),
  address: z.string().trim().min(1, 'ঠিকানা লিখুন').max(500),
});

interface BuyNowCheckoutProps {
  open: boolean;
  onClose: () => void;
  product: Product;
  quantity?: number;
  selectedVariant?: { size?: string; color?: string };
}

const getPaymentConfig = () => getSiteSettings().payment;

export default function BuyNowCheckout({ open, onClose, product, quantity = 1, selectedVariant }: BuyNowCheckoutProps) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', phone: '', district: '', address: '' });
  const [honeypot, setHoneypot] = useState('');
  const [payment, setPayment] = useState<'cod' | 'bkash' | 'nagad'>('cod');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [apiError, setApiError] = useState('');
  const [fraudRecord, setFraudRecord] = useState<FraudRecord | null>(null);
  const [codBlocked, setCodBlocked] = useState(false);
  const [step, setStep] = useState<'form' | 'payment' | 'success'>('form');
  const [paymentPhone, setPaymentPhone] = useState('');
  const [paymentTxnId, setPaymentTxnId] = useState('');
  const [paymentErrors, setPaymentErrors] = useState<Record<string, string>>({});
  const [deliveryCharges, setDeliveryCharges] = useState<DeliveryCharges>({ insideDhaka: 80, outsideDhaka: 150 });
  const [bkashLoading, setBkashLoading] = useState(false);
  const [bkashMerchantMode, setBkashMerchantMode] = useState(false);
  const trackedCheckout = useRef(false);

  useEffect(() => {
    if (open) {
      getDeliveryCharges().then(setDeliveryCharges).catch(() => {});
      getBkashPaymentType().then(type => setBkashMerchantMode(type === 'merchant')).catch(() => {});
      if (!trackedCheckout.current) {
        const ecomItems = [toGA4Item({ id: product.id, name: product.name, price: product.price, category: product.category }, quantity)];
        trackInitiateCheckout(product.price * quantity, quantity, ecomItems);
        trackedCheckout.current = true;
      }
    }
    if (!open) trackedCheckout.current = false;
  }, [open, product, quantity]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (open) {
      const scrollY = window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.left = '0';
      document.body.style.right = '0';
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.right = '';
        document.body.style.overflow = '';
        window.scrollTo(0, scrollY);
      };
    }
  }, [open]);

  if (!open) return null;

  const subtotal = product.price * quantity;
  const delivery = form.district
    ? (deliveryCharges.freeDeliveryMinAmount && subtotal >= deliveryCharges.freeDeliveryMinAmount
        ? 0
        : isDhakaDistrict(form.district) ? deliveryCharges.insideDhaka : deliveryCharges.outsideDhaka)
    : 0;
  const orderTotal = subtotal + delivery;

  const handleChange = (field: string, value: string) => {
    setForm(f => ({ ...f, [field]: value }));
    setErrors(e => ({ ...e, [field]: '' }));
    setApiError('');

    if (field === 'district' && value) {
      const ecomItems = [toGA4Item({ id: product.id, name: product.name, price: product.price, category: product.category }, quantity)];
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

      // Background courier fraud check for COD blocking only
      fetch('/api/fraud-check.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: clean }),
      }).then(res => res.ok ? res.json() : null).then(json => {
        if (json?.codBlocked) {
          setCodBlocked(true);
          if (payment === 'cod') setPayment('bkash');
        }
      }).catch(() => {});
    } else {
      setFraudRecord(null);
      setCodBlocked(false);
    }
  };

  const handleFormSubmit = async () => {
    if (isHoneypotFilled(honeypot)) return;
    if (fraudRecord?.isBlacklisted) { setErrors({ phone: 'এই নম্বর থেকে অর্ডার গ্রহণ করা সম্ভব নয়' }); return; }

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
    if (payment === 'cod' && codBlocked) { setErrors({ phone: 'এই নম্বরে ক্যাশ অন ডেলিভারি বন্ধ আছে।' }); return; }

    if (payment === 'bkash' && bkashMerchantMode) {
      setBkashLoading(true);
      setApiError('');
      const id = 'IM' + Date.now().toString().slice(-8);
      const variantStr = selectedVariant ? [selectedVariant.size, selectedVariant.color].filter(Boolean).join(' / ') : undefined;
      const orderData = {
        orderId: id,
        customerName: sanitizeHTML(form.name),
        customerPhone: sanitizePhone(form.phone),
        district: sanitizeHTML(form.district),
        address: sanitizeHTML(form.address),
        items: [{ productId: product.id, productName: product.name, quantity, price: product.price, variant: variantStr }],
        subtotal, delivery, total: orderTotal, payment: 'bkash',
        status: 'pending', createdAt: new Date().toISOString(),
      };
      try {
        const result = await createBkashPayment(orderTotal, id);
        if (result.data?.bkashURL) {
          storePendingOrder(orderData);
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

    if (payment === 'bkash' || payment === 'nagad') {
      const ecomItems = [toGA4Item({ id: product.id, name: product.name, price: product.price, category: product.category }, quantity)];
      trackAddPaymentInfo(orderTotal, payment, ecomItems);
      setStep('payment');
    } else {
      submitOrder();
    }
  };

  const handlePaymentSubmit = () => {
    const errs: Record<string, string> = {};
    if (!paymentPhone.match(/^01[3-9]\d{8}$/)) errs.paymentPhone = 'সঠিক নম্বর দিন';
    if (!paymentTxnId.trim()) errs.paymentTxnId = 'ট্রানজেকশন আইডি দিন';
    if (Object.keys(errs).length) { setPaymentErrors(errs); return; }
    setPaymentErrors({});
    submitOrder();
  };

  const submitOrder = async () => {
    setLoading(true);
    setApiError('');

    const id = 'IM' + Date.now().toString().slice(-8);
    const variantStr = selectedVariant ? [selectedVariant.size, selectedVariant.color].filter(Boolean).join(' / ') : undefined;

    const orderData = {
      orderId: id,
      customerName: sanitizeHTML(form.name),
      customerPhone: sanitizePhone(form.phone),
      district: sanitizeHTML(form.district),
      address: sanitizeHTML(form.address),
      items: [{
        productId: product.id,
        productName: product.name,
        quantity,
        price: product.price,
        variant: variantStr,
      }],
      subtotal,
      delivery,
      total: orderTotal,
      payment,
      paymentPhone: paymentPhone ? sanitizePhone(paymentPhone) : undefined,
      paymentTxnId: paymentTxnId ? sanitizeHTML(paymentTxnId) : undefined,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    try {
      await createOrderApi(orderData);
      const variantStr = selectedVariant ? [selectedVariant.size, selectedVariant.color].filter(Boolean).join(' / ') : undefined;
      handleClose();
      navigate('/order-confirmed', {
        state: {
          orderId: id,
          customerName: sanitizeHTML(form.name),
          customerPhone: sanitizePhone(form.phone),
          district: sanitizeHTML(form.district),
          address: sanitizeHTML(form.address),
          items: [{
            productName: product.name,
            quantity,
            price: product.price,
            variant: variantStr,
            image: product.images[0],
          }],
          subtotal,
          delivery,
          total: orderTotal,
          payment,
        },
      });
      recordOrder(form.phone, orderTotal);
      trackPurchase(
        id, orderTotal,
        [{ id: product.id, quantity, name: product.name, price: product.price, category: product.category }],
        delivery, undefined,
        { name: form.name, phone: form.phone, district: form.district },
      );
    } catch (err: any) {
      setApiError(err.message || 'অর্ডার তৈরি করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  };

  const riskLevel = fraudRecord ? getRiskLevel(fraudRecord.riskScore) : null;

  const payments = [
    { id: 'cod' as const, label: '💵 ক্যাশ অন ডেলিভারি', icon: null, disabled: codBlocked },
    { id: 'bkash' as const, label: 'bKash', icon: bkashIcon, disabled: false },
    { id: 'nagad' as const, label: 'Nagad', icon: nagadIcon, disabled: false },
  ];

  const handleClose = () => {
    setStep('form');
    setForm({ name: '', phone: '', district: '', address: '' });
    setHoneypot('');
    setPayment('cod');
    setErrors({});
    setApiError('');
    setFraudRecord(null);
    setCodBlocked(false);
    setPaymentPhone('');
    setPaymentTxnId('');
    setPaymentErrors({});
    onClose();
  };

  const copyNumber = (num: string) => {
    navigator.clipboard.writeText(num);
    toast.success('নম্বর কপি হয়েছে!');
  };

  const paymentConfig = getPaymentConfig();
  const paymentLabel = payment === 'bkash' ? 'bKash' : 'Nagad';
  const paymentNumber = paymentConfig.paymentNumber;
  const sendAmount = payment === 'bkash'
    ? Math.ceil(orderTotal + orderTotal * paymentConfig.bkashChargePercent / 100)
    : Math.ceil(orderTotal + paymentConfig.nagadChargeFlat);

  return (
    <div className="fixed inset-0 z-[9999]">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={handleClose} />
      {/* Modal container — mobile: fullscreen, desktop: centered card */}
      <div className="absolute inset-0 flex items-end md:items-center md:justify-center">
        <div className="relative z-[1] bg-background w-full h-full md:h-auto md:max-w-md md:max-h-[calc(100dvh-2rem)] md:rounded-2xl flex flex-col md:border border-border/60 shadow-2xl">
        {/* Header */}
        <div className="shrink-0 bg-background border-b px-4 py-3 flex items-center justify-between z-10">
          {step === 'payment' && (
            <button onClick={() => setStep('form')} className="mr-2"><ArrowLeft className="w-5 h-5" /></button>
          )}
          <h2 className="font-heading font-bold text-base flex-1">
            {step === 'success' ? '✅ অর্ডার সফল!' : step === 'payment' ? `💳 ${paymentLabel} পেমেন্ট` : '⚡ এখনই কিনুন'}
          </h2>
          <button onClick={handleClose} aria-label="বন্ধ করুন"><X className="w-5 h-5" /></button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto overscroll-contain" style={{ WebkitOverflowScrolling: 'touch' }}>
        {step === 'success' ? (
          <div className="p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-success" />
            </div>
            <h3 className="text-lg font-heading font-bold mb-1">অর্ডার সফল হয়েছে!</h3>
            <p className="text-sm text-muted-foreground mb-1">অর্ডার আইডি: <span className="font-mono font-bold text-foreground">{orderId}</span></p>
            <p className="text-sm text-muted-foreground mb-4">আমরা শীঘ্রই আপনার সাথে যোগাযোগ করবো</p>
          </div>
        ) : step === 'payment' ? (
          <div className="p-4 space-y-4">
            {apiError && (
              <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertDescription>{apiError}</AlertDescription></Alert>
            )}
            <div className="bg-secondary/50 rounded-lg p-4 text-center space-y-2">
              <p className="text-sm font-medium">নিচের {paymentLabel} নম্বরে Send Money করুন</p>
              <div className="flex items-center justify-center gap-2 bg-background rounded-lg p-3 border">
                <span className="text-lg font-mono font-bold tracking-wider">{paymentNumber}</span>
                <button onClick={() => copyNumber(paymentNumber)} className="text-muted-foreground hover:text-primary">
                  <Copy className="w-4 h-4" />
                </button>
              </div>
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-2.5 space-y-1">
                <p className="text-xs text-muted-foreground">অর্ডার মূল্য: ৳{orderTotal.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">
                  {payment === 'bkash' ? `চার্জ (${paymentConfig.bkashChargePercent}%): ৳${Math.ceil(orderTotal * paymentConfig.bkashChargePercent / 100)}` : `চার্জ: ৳${paymentConfig.nagadChargeFlat}`}
                </p>
                <p className="text-sm font-bold text-primary">মোট পাঠান: ৳{sendAmount.toLocaleString()}</p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">যে নম্বর থেকে পাঠিয়েছেন</label>
                <input type="tel" value={paymentPhone} onChange={e => { setPaymentPhone(e.target.value); setPaymentErrors(p => ({ ...p, paymentPhone: '' })); }}
                  className="w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" placeholder="01XXXXXXXXX" />
                {paymentErrors.paymentPhone && <p className="text-xs text-destructive mt-0.5">{paymentErrors.paymentPhone}</p>}
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">ট্রানজেকশন আইডি (TxnID)</label>
                <input value={paymentTxnId} onChange={e => { setPaymentTxnId(e.target.value); setPaymentErrors(p => ({ ...p, paymentTxnId: '' })); }}
                  className="w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" placeholder="যেমন: 8N7A2K4M5P" />
                {paymentErrors.paymentTxnId && <p className="text-xs text-destructive mt-0.5">{paymentErrors.paymentTxnId}</p>}
              </div>
            </div>

            <div className="border-t pt-2 space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">সাবটোটাল</span><span>৳{subtotal.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">ডেলিভারি</span><span>{delivery === 0 ? 'ফ্রি!' : `৳${delivery}`}</span></div>
              <div className="flex justify-between font-heading font-bold text-base border-t pt-1.5"><span>মোট</span><span className="text-primary">৳{orderTotal.toLocaleString()}</span></div>
            </div>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {/* Product summary */}
            <div className="flex gap-3 bg-secondary/50 rounded-lg p-3">
              <img src={product.images[0]} alt={product.name} className="w-14 h-14 rounded-md object-cover border" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium line-clamp-1">{product.name}</p>
                {selectedVariant && (selectedVariant.size || selectedVariant.color) && (
                  <p className="text-xs text-muted-foreground">
                    {selectedVariant.size && `সাইজ: ${selectedVariant.size}`}
                    {selectedVariant.size && selectedVariant.color && ' • '}
                    {selectedVariant.color && `রং: ${selectedVariant.color}`}
                  </p>
                )}
                <p className="text-sm font-bold text-primary mt-0.5">৳{product.price.toLocaleString()} × {quantity}</p>
              </div>
            </div>

            {/* API Error */}
            {apiError && (
              <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertDescription>{apiError}</AlertDescription></Alert>
            )}

            {/* Fraud alerts */}
            {fraudRecord?.isBlacklisted && (
              <Alert variant="destructive"><ShieldAlert className="h-4 w-4" /><AlertDescription>এই ফোন নম্বর ব্লকলিস্টে আছে।</AlertDescription></Alert>
            )}
            {!fraudRecord?.isBlacklisted && riskLevel === 'high' && (
              <Alert className="border-destructive/50 bg-destructive/5">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                <AlertDescription className="text-destructive text-xs">ক্যাশ অন ডেলিভারি বন্ধ। bKash/Nagad ব্যবহার করুন।</AlertDescription>
              </Alert>
            )}

            <input type="text" name="website_url" value={honeypot} onChange={e => setHoneypot(e.target.value)}
              className="absolute -left-[9999px] opacity-0 h-0 w-0" tabIndex={-1} autoComplete="off" aria-hidden="true" />

            {/* Customer form */}
            <div className="space-y-2.5">
              <input value={form.name} onChange={e => handleChange('name', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-border/60 rounded-xl bg-secondary/30 focus:bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all duration-200 placeholder:text-muted-foreground/60" placeholder="আপনার নাম *" />
              {errors.name && <p className="text-xs text-destructive mt-0.5">{errors.name}</p>}

              <input type="tel" value={form.phone} onChange={e => handlePhoneChange(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-border/60 rounded-xl bg-secondary/30 focus:bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all duration-200 placeholder:text-muted-foreground/60" placeholder="ফোন নম্বর * (01XXXXXXXXX)" />
              {errors.phone && <p className="text-xs text-destructive mt-0.5">{errors.phone}</p>}

              <select value={form.district} onChange={e => handleChange('district', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-border/60 rounded-xl bg-secondary/30 focus:bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all duration-200">
                <option value="">জেলা নির্বাচন করুন *</option>
                {ALL_DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              {errors.district && <p className="text-xs text-destructive mt-0.5">{errors.district}</p>}

              <textarea value={form.address} onChange={e => handleChange('address', e.target.value)} rows={2}
                className="w-full px-3.5 py-2.5 text-sm border border-border/60 rounded-xl bg-secondary/30 focus:bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all duration-200 resize-none placeholder:text-muted-foreground/60" placeholder="সম্পূর্ণ ঠিকানা *" />
              {errors.address && <p className="text-xs text-destructive mt-0.5">{errors.address}</p>}
            </div>

            {/* Payment */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">পেমেন্ট পদ্ধতি</p>
              <div className="grid grid-cols-3 gap-2">
                {payments.map(p => (
                  <button key={p.id} disabled={p.disabled}
                    onClick={() => setPayment(p.id)}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-medium transition-all duration-200 ${
                      payment === p.id ? 'border-primary bg-primary/5 ring-2 ring-primary/20 shadow-sm' : 'border-border/60 hover:border-primary/30 hover:bg-secondary/30'
                    } ${p.disabled ? 'opacity-40 cursor-not-allowed' : ''}`}>
                    {p.icon ? <img src={p.icon} alt={p.label} className="w-7 h-7 object-contain" /> : <span className="text-lg">💵</span>}
                    <span className="text-[10px] leading-tight text-center">{p.label}</span>
                  </button>
                ))}
              </div>
              {codBlocked && payment !== 'cod' && (
                <p className="text-[10px] text-destructive">ক্যাশ অন ডেলিভারি বন্ধ আছে এই নম্বরে</p>
              )}
            </div>

            {/* Order summary */}
            <div className="border-t pt-2 space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">সাবটোটাল</span><span>৳{subtotal.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">ডেলিভারি</span><span>{!form.district ? '—' : delivery === 0 ? 'ফ্রি!' : `৳${delivery}`}</span></div>
              <div className="flex justify-between font-heading font-bold text-base border-t pt-1.5"><span>মোট</span><span className="text-primary">৳{orderTotal.toLocaleString()}</span></div>
            </div>
          </div>
        )}
        </div>

        {/* Bottom CTA */}
        <div className="shrink-0 px-4 py-3 border-t border-border/40 bg-background safe-bottom" style={{ boxShadow: '0 -4px 16px rgba(0,0,0,0.06)' }}>
          {step === 'success' ? (
            <Button variant="outline" className="w-full h-12 rounded-xl text-sm font-semibold transition-all duration-200" onClick={handleClose}>ঠিক আছে</Button>
          ) : step === 'payment' ? (
            <Button className="w-full h-12 rounded-xl text-sm font-semibold shadow-lg shadow-primary/20 transition-all duration-200 active:scale-[0.98]" onClick={handlePaymentSubmit} disabled={loading}>
              {loading ? <><Loader2 className="w-4 h-4 animate-spin mr-2" /> যাচাই হচ্ছে...</> : '✅ পেমেন্ট সাবমিট করুন'}
            </Button>
          ) : (
            <Button className="w-full h-12 rounded-xl text-sm font-semibold shadow-lg shadow-primary/20 transition-all duration-200 active:scale-[0.98]" onClick={handleFormSubmit} disabled={loading || bkashLoading}>
              {bkashLoading ? <><Loader2 className="w-4 h-4 animate-spin mr-2" /> bKash লোড হচ্ছে...</> : loading ? <><Loader2 className="w-4 h-4 animate-spin mr-2" /> অর্ডার হচ্ছে...</> : '✅ অর্ডার কনফার্ম করুন'}
            </Button>
          )}
        </div>
        </div>
      </div>
    </div>
  );
}

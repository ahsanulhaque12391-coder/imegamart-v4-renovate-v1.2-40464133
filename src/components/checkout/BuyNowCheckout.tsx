import { useState, useRef, useEffect } from 'react';
import { createOrder as createOrderApi, getDeliveryCharges } from '@/services/api';
import { ALL_DISTRICTS, isDhakaDistrict } from '@/lib/districts';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, X, ShieldAlert, AlertTriangle, ArrowLeft, Copy, ShieldCheck, Loader2 } from 'lucide-react';
import type { CourierFraudResult } from '@/lib/courierFraudCheck';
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
  const [courierFraud, setCourierFraud] = useState<{ riskLevel: string; riskScore: number; codBlocked: boolean; courierData: CourierFraudResult[] } | null>(null);
  const [courierChecking, setCourierChecking] = useState(false);
  const courierCheckTimeout = useRef<ReturnType<typeof setTimeout>>();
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
      // bKash Merchant API — tokenized checkout redirect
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
      // Number payment mode — manual Send Money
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
      setOrderId(id);
      setStep('success');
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
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      <div className="absolute inset-0 bg-foreground/50" onClick={handleClose} />
      <div className="relative bg-background w-full md:max-w-md md:rounded-xl rounded-t-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-background border-b p-4 flex items-center justify-between z-10">
          {step === 'payment' && (
            <button onClick={() => setStep('form')} className="mr-2"><ArrowLeft className="w-5 h-5" /></button>
          )}
          <h2 className="font-heading font-bold text-base flex-1">
            {step === 'success' ? '✅ অর্ডার সফল!' : step === 'payment' ? `💳 ${paymentLabel} পেমেন্ট` : '⚡ এখনই কিনুন'}
          </h2>
          <button onClick={handleClose} aria-label="বন্ধ করুন"><X className="w-5 h-5" /></button>
        </div>

        {step === 'success' ? (
          <div className="p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-success" />
            </div>
            <h3 className="text-lg font-heading font-bold mb-1">অর্ডার সফল হয়েছে!</h3>
            <p className="text-sm text-muted-foreground mb-1">অর্ডার আইডি: <span className="font-mono font-bold text-foreground">{orderId}</span></p>
            <p className="text-sm text-muted-foreground mb-4">আমরা শীঘ্রই আপনার সাথে যোগাযোগ করবো</p>
            <Button variant="outline" className="w-full" onClick={handleClose}>ঠিক আছে</Button>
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

            <Button className="w-full h-11" onClick={handlePaymentSubmit} disabled={loading}>
              {loading ? 'যাচাই হচ্ছে...' : '✅ পেমেন্ট সাবমিট করুন'}
            </Button>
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

            {/* Courier Fraud Check */}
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
                     courierFraud.riskLevel === 'medium' ? '⚠️ রিটার্ন/বাতিল ইতিহাস আছে' :
                     '🚫 উচ্চ রিটার্ন হার — ঝুঁকিপূর্ণ'}
                  </span>
                </div>
                {courierFraud.courierData?.filter((c: CourierFraudResult) => c.available).map((c: CourierFraudResult) => (
                  <div key={c.source} className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                    <span className="capitalize font-medium">{c.source}:</span>
                    <span>ডেলিভারি {c.totalDelivered}</span>
                    <span>রিটার্ন {c.totalReturned}</span>
                    {c.totalParcels > 0 && <span className="font-medium">({c.deliveryRate}% সফল)</span>}
                  </div>
                ))}
                {courierFraud.codBlocked && (
                  <p className="text-xs text-destructive font-medium mt-1">ক্যাশ অন ডেলিভারি বন্ধ</p>
                )}
              </div>
            )}

            <input type="text" name="website_url" value={honeypot} onChange={e => setHoneypot(e.target.value)}
              className="absolute -left-[9999px] opacity-0 h-0 w-0" tabIndex={-1} autoComplete="off" aria-hidden="true" />

            {/* Form */}
            <div className="space-y-2.5">
              <div>
                <label htmlFor="buynow-name" className="sr-only">আপনার নাম</label>
                <input id="buynow-name" value={form.name} onChange={e => handleChange('name', e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" placeholder="আপনার নাম *" />
                {errors.name && <p className="text-xs text-destructive mt-0.5">{errors.name}</p>}
              </div>
              <div>
                <label htmlFor="buynow-phone" className="sr-only">ফোন নম্বর</label>
                <input id="buynow-phone" type="tel" value={form.phone} onChange={e => handlePhoneChange(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" placeholder="ফোন নম্বর * (01XXXXXXXXX)" />
                {errors.phone && <p className="text-xs text-destructive mt-0.5">{errors.phone}</p>}
              </div>
              <div>
                <label htmlFor="buynow-district" className="sr-only">জেলা</label>
                <select id="buynow-district" value={form.district} onChange={e => handleChange('district', e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary bg-background">
                  <option value="">জেলা নির্বাচন করুন *</option>
                  {ALL_DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                {errors.district && <p className="text-xs text-destructive mt-0.5">{errors.district}</p>}
              </div>
              <div>
                <textarea value={form.address} onChange={e => handleChange('address', e.target.value)} rows={2}
                  className="w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary resize-none" placeholder="সম্পূর্ণ ঠিকানা * (বাসা, রোড, এলাকা)" />
                {errors.address && <p className="text-xs text-destructive mt-0.5">{errors.address}</p>}
              </div>
            </div>

            {/* Payment selection */}
            <div className="flex gap-2">
              {payments.map(p => (
                <button key={p.id} onClick={() => !p.disabled && setPayment(p.id)} disabled={p.disabled}
                  className={`flex-1 py-2 px-2 border rounded-lg text-xs font-medium text-center transition-colors flex flex-col items-center gap-1 ${p.disabled ? 'opacity-40 cursor-not-allowed' : ''} ${payment === p.id && !p.disabled ? 'border-primary bg-primary/5 text-primary' : 'hover:border-foreground/20'}`}>
                  {p.icon ? <img src={p.icon} alt={p.label} className="w-6 h-6 object-contain" /> : null}
                  <span>{p.label}</span>
                  {p.disabled && <span className="block text-[10px] text-destructive">বন্ধ</span>}
                </button>
              ))}
            </div>

            {/* Total */}
            <div className="border-t pt-2 space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">সাবটোটাল</span><span>৳{subtotal.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">ডেলিভারি</span><span>{form.district ? (delivery === 0 ? 'ফ্রি!' : `৳${delivery}`) : '—'}</span></div>
              <div className="flex justify-between font-heading font-bold text-base border-t pt-1.5"><span>মোট</span><span className="text-primary">৳{orderTotal.toLocaleString()}</span></div>
            </div>

            <Button className="w-full h-11" onClick={handleFormSubmit} disabled={loading || bkashLoading || fraudRecord?.isBlacklisted}>
              {loading ? 'অর্ডার হচ্ছে...' : bkashLoading ? '🔄 bKash এ যাচ্ছে...' : fraudRecord?.isBlacklisted ? '🚫 ব্লক করা আছে' : payment === 'cod' ? '✅ অর্ডার নিশ্চিত করুন' : payment === 'bkash' && bkashMerchantMode ? '💳 bKash দিয়ে পে করুন' : payment === 'bkash' ? '💳 bKash পেমেন্টে যান' : `➡️ Nagad পেমেন্টে যান`}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

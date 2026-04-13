import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { createOrder as createOrderApi, getDeliveryCharges } from '@/services/api';
import { ALL_DISTRICTS, isDhakaDistrict } from '@/lib/districts';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { X, ShieldAlert, AlertTriangle, ArrowLeft, Copy, Loader2 } from 'lucide-react';
import { z } from 'zod';
import { trackPurchase, trackAddPaymentInfo, trackInitiateCheckout, trackAddShippingInfo, toGA4Item } from '@/lib/pixelEvents';
import { trackBeginCheckoutClick, trackFormStarted, trackFormCompleted, trackCheckoutError } from '@/lib/funnelTracking';
import { sanitizeHTML, sanitizePhone, isHoneypotFilled } from '@/lib/security';
import { checkPhone, shouldBlockCOD, getRiskLevel, recordOrder, type FraudRecord } from '@/lib/fraudChecker';
import { toast } from 'sonner';
import { getSiteSettings } from '@/lib/siteSettings';
import { createBkashPayment, storePendingOrder } from '@/services/bkashService';
import { getBkashPaymentType } from '@/services/paymentConfig';
import bkashIcon from '@/assets/bkash.webp';
import nagadIcon from '@/assets/nagad.webp';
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
  layout?: 'quick' | 'standard';
}

type CheckoutStep = 'form' | 'payment';
type CheckoutForm = {
  name: string;
  phone: string;
  district: string;
  address: string;
};

const emptyForm: CheckoutForm = {
  name: '',
  phone: '',
  district: '',
  address: '',
};

const inputClassName = 'w-full rounded-xl border border-border/60 bg-secondary/30 px-3 py-2 text-[13px] transition-colors placeholder:text-muted-foreground/70 focus:border-primary/40 focus:bg-background focus:outline-none focus:ring-2 focus:ring-primary/20';
const panelClassName = 'rounded-2xl border border-border/60 bg-secondary/30 p-3';
const getPaymentConfig = () => getSiteSettings().payment;

export default function BuyNowCheckout({
  open,
  onClose,
  product,
  quantity = 1,
  selectedVariant,
  layout = 'standard',
}: BuyNowCheckoutProps) {
  const navigate = useNavigate();
  const [form, setForm] = useState<CheckoutForm>(emptyForm);
  const [honeypot, setHoneypot] = useState('');
  const [payment, setPayment] = useState<'cod' | 'bkash' | 'nagad'>('cod');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [fraudRecord, setFraudRecord] = useState<FraudRecord | null>(null);
  const [codBlocked, setCodBlocked] = useState(false);
  const [step, setStep] = useState<CheckoutStep>('form');
  const [paymentPhone, setPaymentPhone] = useState('');
  const [paymentTxnId, setPaymentTxnId] = useState('');
  const [paymentErrors, setPaymentErrors] = useState<Record<string, string>>({});
  const [deliveryCharges, setDeliveryCharges] = useState<DeliveryCharges>({ insideDhaka: 80, outsideDhaka: 150 });
  const [bkashLoading, setBkashLoading] = useState(false);
  const [bkashMerchantMode, setBkashMerchantMode] = useState(false);
  const trackedCheckout = useRef(false);

  const isQuickPopup = layout === 'quick';
  const subtotal = product.price * quantity;
  const delivery = form.district
    ? (deliveryCharges.freeDeliveryMinAmount && subtotal >= deliveryCharges.freeDeliveryMinAmount
        ? 0
        : isDhakaDistrict(form.district)
          ? deliveryCharges.insideDhaka
          : deliveryCharges.outsideDhaka)
    : 0;
  const orderTotal = subtotal + delivery;
  const variantLabel = [
    selectedVariant?.size ? `সাইজ: ${selectedVariant.size}` : null,
    selectedVariant?.color ? `রং: ${selectedVariant.color}` : null,
  ].filter(Boolean).join(' • ');
  const previewImage = product.images[0] || '/placeholder.svg';

  useEffect(() => {
    if (open) {
      getDeliveryCharges().then(setDeliveryCharges).catch(() => {});
      getBkashPaymentType().then(type => setBkashMerchantMode(type === 'merchant')).catch(() => {});

      if (!trackedCheckout.current) {
        const ecomItems = [toGA4Item({ id: product.id, name: product.name, price: product.price, category: product.category }, quantity)];
        trackInitiateCheckout(product.price * quantity, quantity, ecomItems);
        trackBeginCheckoutClick('buy_now', product.price * quantity, quantity);
        trackedCheckout.current = true;
      }
    }

    if (!open) {
      trackedCheckout.current = false;
    }
  }, [open, product, quantity]);

  useEffect(() => {
    if (!open) return;

    const scrollY = window.scrollY;
    document.body.classList.add('modal-open');
    document.body.style.top = `-${scrollY}px`;

    return () => {
      document.body.classList.remove('modal-open');
      document.body.style.top = '';
      window.scrollTo(0, scrollY);
    };
  }, [open]);

  const resetState = () => {
    setStep('form');
    setForm(emptyForm);
    setHoneypot('');
    setPayment('cod');
    setErrors({});
    setApiError('');
    setFraudRecord(null);
    setCodBlocked(false);
    setPaymentPhone('');
    setPaymentTxnId('');
    setPaymentErrors({});
    setLoading(false);
    setBkashLoading(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const buildOrderData = (sanitizedForm: CheckoutForm, id: string) => ({
    orderId: id,
    customerName: sanitizedForm.name,
    customerPhone: sanitizedForm.phone,
    district: sanitizedForm.district,
    address: sanitizedForm.address,
    items: [{
      productId: product.id,
      productName: product.name,
      quantity,
      price: product.price,
      variant: variantLabel || undefined,
    }],
    subtotal,
    delivery,
    total: orderTotal,
    payment,
    paymentPhone: paymentPhone ? sanitizePhone(paymentPhone) : undefined,
    paymentTxnId: paymentTxnId ? sanitizeHTML(paymentTxnId) : undefined,
    status: 'pending',
    createdAt: new Date().toISOString(),
  });

  const handleChange = (field: keyof CheckoutForm, value: string) => {
    setForm(current => ({ ...current, [field]: value }));
    setErrors(current => ({ ...current, [field]: '' }));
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
      const blocked = shouldBlockCOD(clean);
      setFraudRecord(record);
      setCodBlocked(blocked);

      if (blocked && payment === 'cod') {
        setPayment('bkash');
      }

      fetch('/api/fraud-check.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: clean }),
      })
        .then(res => (res.ok ? res.json() : null))
        .then(json => {
          if (json?.codBlocked) {
            setCodBlocked(true);
            if (payment === 'cod') {
              setPayment('bkash');
            }
          }
        })
        .catch(() => {});
    } else {
      setFraudRecord(null);
      setCodBlocked(false);
    }
  };

  const submitOrder = async () => {
    const sanitizedForm: CheckoutForm = {
      name: sanitizeHTML(form.name),
      phone: sanitizePhone(form.phone),
      district: sanitizeHTML(form.district),
      address: sanitizeHTML(form.address),
    };

    const id = 'IM' + Date.now().toString().slice(-8);
    const orderData = buildOrderData(sanitizedForm, id);

    setLoading(true);
    setApiError('');

    try {
      await createOrderApi(orderData);
      handleClose();
      navigate('/order-confirmed', {
        state: {
          orderId: id,
          customerName: sanitizedForm.name,
          customerPhone: sanitizedForm.phone,
          district: sanitizedForm.district,
          address: sanitizedForm.address,
          items: [{
            productName: product.name,
            quantity,
            price: product.price,
            variant: variantLabel || undefined,
            image: previewImage,
          }],
          subtotal,
          delivery,
          total: orderTotal,
          payment,
        },
      });
      recordOrder(sanitizedForm.phone, orderTotal);
      trackPurchase(
        id,
        orderTotal,
        [{ id: product.id, quantity, name: product.name, price: product.price, category: product.category }],
        delivery,
        undefined,
        { name: sanitizedForm.name, phone: sanitizedForm.phone, district: sanitizedForm.district },
      );
    } catch (err: any) {
      setApiError(err.message || 'অর্ডার তৈরি করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = async () => {
    if (isHoneypotFilled(honeypot)) return;
    if (fraudRecord?.isBlacklisted) {
      setErrors({ phone: 'এই নম্বর থেকে অর্ডার গ্রহণ করা সম্ভব নয়' });
      return;
    }

    const sanitizedForm: CheckoutForm = {
      name: sanitizeHTML(form.name),
      phone: sanitizePhone(form.phone),
      district: sanitizeHTML(form.district),
      address: sanitizeHTML(form.address),
    };

    const result = schema.safeParse(sanitizedForm);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach(issue => {
        fieldErrors[issue.path[0] as string] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    if (payment === 'cod' && codBlocked) {
      setErrors({ phone: 'এই নম্বরে ক্যাশ অন ডেলিভারি বন্ধ আছে।' });
      return;
    }

    if (payment === 'bkash' && bkashMerchantMode) {
      const id = 'IM' + Date.now().toString().slice(-8);
      const orderData = buildOrderData(sanitizedForm, id);
      setBkashLoading(true);
      setApiError('');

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
      return;
    }

    submitOrder();
  };

  const handlePaymentSubmit = () => {
    const nextErrors: Record<string, string> = {};

    if (!paymentPhone.match(/^01[3-9]\d{8}$/)) {
      nextErrors.paymentPhone = 'সঠিক নম্বর দিন';
    }
    if (!paymentTxnId.trim()) {
      nextErrors.paymentTxnId = 'ট্রানজেকশন আইডি দিন';
    }

    if (Object.keys(nextErrors).length) {
      setPaymentErrors(nextErrors);
      return;
    }

    setPaymentErrors({});
    submitOrder();
  };

  const riskLevel = fraudRecord ? getRiskLevel(fraudRecord.riskScore) : null;
  const paymentConfig = getPaymentConfig();
  const paymentLabel = payment === 'bkash' ? 'bKash' : 'Nagad';
  const paymentNumber = paymentConfig.paymentNumber;
  const sendAmount = payment === 'bkash'
    ? Math.ceil(orderTotal + (orderTotal * paymentConfig.bkashChargePercent) / 100)
    : Math.ceil(orderTotal + paymentConfig.nagadChargeFlat);

  const payments = [
    { id: 'cod' as const, label: 'ক্যাশ', icon: null, disabled: codBlocked },
    { id: 'bkash' as const, label: 'bKash', icon: bkashIcon, disabled: false },
    { id: 'nagad' as const, label: 'Nagad', icon: nagadIcon, disabled: false },
  ];

  const primaryLabel = step === 'payment'
    ? 'পেমেন্ট কনফার্ম করুন'
    : payment === 'cod'
      ? 'অর্ডার কনফার্ম করুন'
      : payment === 'bkash' && bkashMerchantMode
        ? 'bKash এ যান'
        : 'পরের ধাপে যান';

  const footerAmount = step === 'payment' ? sendAmount : orderTotal;
  const primaryDisabled = loading || bkashLoading;

  const copyNumber = (number: string) => {
    navigator.clipboard.writeText(number);
    toast.success('নম্বর কপি হয়েছে');
  };

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 isolate z-[9999]" role="dialog" aria-modal="true" aria-label="Buy now checkout">
      <div className="absolute inset-0 bg-foreground/45" onClick={handleClose} />

      <div
        className={`absolute inset-0 flex justify-center px-3 py-4 sm:p-6 ${
          isQuickPopup ? 'items-center' : 'items-end md:items-center'
        }`}
      >
        <div
          className={`pointer-events-auto relative z-[1] flex min-h-0 flex-col overflow-hidden border border-border/70 bg-background shadow-2xl ${
            isQuickPopup
              ? 'w-full max-w-[22rem] max-h-[70dvh] rounded-[26px]'
              : 'h-full w-full md:h-auto md:max-h-[calc(100dvh-2rem)] md:max-w-md md:rounded-2xl'
          }`}
        >
          <div className="shrink-0 border-b border-border/60 bg-background px-4 py-3">
            <div className="flex items-start gap-3">
              {step === 'payment' ? (
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/60 bg-secondary/40 text-foreground transition-colors hover:bg-secondary"
                  aria-label="পেছনে যান"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              ) : null}

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">Quick checkout</p>
                <h2 className="mt-1 font-heading text-base font-bold text-foreground">
                  {step === 'payment' ? `${paymentLabel} পেমেন্ট` : 'দ্রুত অর্ডার করুন'}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {step === 'payment'
                    ? 'সেন্ড মানি করে নম্বর ও TxnID দিন'
                    : 'নাম, ফোন, ঠিকানা আর পেমেন্ট দিলেই অর্ডার সম্পন্ন'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/60 bg-secondary/40 text-foreground transition-colors hover:bg-secondary"
                aria-label="বন্ধ করুন"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4" style={{ WebkitOverflowScrolling: 'touch' }}>
            <div className="space-y-3.5">
              <div className={panelClassName}>
                <div className="flex items-start gap-3">
                   <img
                    src={previewImage}
                    alt={product.name}
                    className="h-12 w-12 shrink-0 rounded-xl border border-border/60 object-cover"
                    loading="lazy"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-[13px] font-semibold leading-snug text-foreground">{product.name}</p>
                    {variantLabel ? <p className="text-[11px] text-muted-foreground">{variantLabel}</p> : null}
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-muted-foreground">পরিমাণ: {quantity}</span>
                      <span className="font-heading text-sm font-bold text-primary">৳{subtotal.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>

              {apiError ? (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>{apiError}</AlertDescription>
                </Alert>
              ) : null}

              {fraudRecord?.isBlacklisted ? (
                <Alert variant="destructive">
                  <ShieldAlert className="h-4 w-4" />
                  <AlertDescription>এই ফোন নম্বর থেকে অর্ডার গ্রহণ করা সম্ভব নয়।</AlertDescription>
                </Alert>
              ) : null}

              {!fraudRecord?.isBlacklisted && riskLevel === 'high' ? (
                <Alert className="border-destructive/40 bg-destructive/5 text-destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>এই নম্বরে ক্যাশ অন ডেলিভারি বন্ধ আছে, অনুগ্রহ করে bKash বা Nagad ব্যবহার করুন।</AlertDescription>
                </Alert>
              ) : null}

              {step === 'payment' ? (
                <>
                  <div className={panelClassName}>
                    <p className="text-sm font-semibold text-foreground">নিচের নম্বরে Send Money করুন</p>
                    <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-border/60 bg-background px-3 py-3">
                      <div>
                        <p className="text-[11px] text-muted-foreground">{paymentLabel} নম্বর</p>
                        <p className="font-mono text-base font-bold text-foreground">{paymentNumber}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyNumber(paymentNumber)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border/60 bg-secondary/40 text-foreground transition-colors hover:bg-secondary"
                        aria-label="নম্বর কপি করুন"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-2xl border border-border/50 bg-background px-3 py-2.5">
                        <p className="text-muted-foreground">অর্ডার মূল্য</p>
                        <p className="mt-1 font-semibold text-foreground">৳{orderTotal.toLocaleString()}</p>
                      </div>
                      <div className="rounded-2xl border border-border/50 bg-background px-3 py-2.5">
                        <p className="text-muted-foreground">মোট পাঠাবেন</p>
                        <p className="mt-1 font-semibold text-primary">৳{sendAmount.toLocaleString()}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div>
                      <label htmlFor="payment-phone" className="mb-1 block text-xs font-medium text-muted-foreground">যে নম্বর থেকে পাঠিয়েছেন</label>
                      <input
                        id="payment-phone"
                        type="tel"
                        value={paymentPhone}
                        onChange={e => {
                          setPaymentPhone(e.target.value);
                          setPaymentErrors(current => ({ ...current, paymentPhone: '' }));
                        }}
                        className={inputClassName}
                        placeholder="01XXXXXXXXX"
                      />
                      {paymentErrors.paymentPhone ? <p className="mt-1 text-xs text-destructive">{paymentErrors.paymentPhone}</p> : null}
                    </div>

                    <div>
                      <label htmlFor="payment-txn" className="mb-1 block text-xs font-medium text-muted-foreground">ট্রানজেকশন আইডি (TxnID)</label>
                      <input
                        id="payment-txn"
                        value={paymentTxnId}
                        onChange={e => {
                          setPaymentTxnId(e.target.value);
                          setPaymentErrors(current => ({ ...current, paymentTxnId: '' }));
                        }}
                        className={inputClassName}
                        placeholder="যেমন: 8N7A2K4M5P"
                      />
                      {paymentErrors.paymentTxnId ? <p className="mt-1 text-xs text-destructive">{paymentErrors.paymentTxnId}</p> : null}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <input
                    type="text"
                    name="website_url"
                    value={honeypot}
                    onChange={e => setHoneypot(e.target.value)}
                    className="absolute -left-[9999px] h-0 w-0 opacity-0"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                  />

                  <div className="space-y-2.5">
                    <div>
                      <label htmlFor="quick-checkout-name" className="mb-0.5 block text-[11px] font-medium text-muted-foreground">আপনার নাম</label>
                      <input
                        id="quick-checkout-name"
                        value={form.name}
                        onChange={e => handleChange('name', e.target.value)}
                        className={inputClassName}
                        placeholder="নাম লিখুন"
                      />
                      {errors.name ? <p className="mt-1 text-xs text-destructive">{errors.name}</p> : null}
                    </div>

                    <div>
                      <label htmlFor="quick-checkout-phone" className="mb-0.5 block text-[11px] font-medium text-muted-foreground">ফোন নম্বর</label>
                      <input
                        id="quick-checkout-phone"
                        type="tel"
                        value={form.phone}
                        onChange={e => handlePhoneChange(e.target.value)}
                        className={inputClassName}
                        placeholder="01XXXXXXXXX"
                      />
                      {errors.phone ? <p className="mt-1 text-xs text-destructive">{errors.phone}</p> : null}
                    </div>

                    <div>
                      <label htmlFor="quick-checkout-district" className="mb-0.5 block text-[11px] font-medium text-muted-foreground">জেলা</label>
                      <select
                        id="quick-checkout-district"
                        value={form.district}
                        onChange={e => handleChange('district', e.target.value)}
                        className={inputClassName}
                      >
                        <option value="">জেলা নির্বাচন করুন</option>
                        {ALL_DISTRICTS.map(district => (
                          <option key={district} value={district}>{district}</option>
                        ))}
                      </select>
                      {errors.district ? <p className="mt-1 text-xs text-destructive">{errors.district}</p> : null}
                    </div>

                    <div>
                      <label htmlFor="quick-checkout-address" className="mb-1 block text-xs font-medium text-muted-foreground">সম্পূর্ণ ঠিকানা</label>
                      <textarea
                        id="quick-checkout-address"
                        value={form.address}
                        onChange={e => handleChange('address', e.target.value)}
                        rows={3}
                        className={`${inputClassName} resize-none`}
                        placeholder="বাসা, রোড, এলাকা লিখুন"
                      />
                      {errors.address ? <p className="mt-1 text-xs text-destructive">{errors.address}</p> : null}
                    </div>
                  </div>

                  <div className={panelClassName}>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">পেমেন্ট পদ্ধতি</p>
                        {codBlocked ? <p className="mt-1 text-[11px] text-destructive">এই নম্বরে COD বন্ধ আছে</p> : null}
                      </div>
                      <span className="text-[11px] text-muted-foreground">সেফ চেকআউট</span>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {payments.map(option => (
                        <button
                          key={option.id}
                          type="button"
                          disabled={option.disabled}
                          onClick={() => setPayment(option.id)}
                          className={`flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-center text-[11px] font-medium transition-colors ${
                            payment === option.id
                              ? 'border-primary/50 bg-primary/5 text-foreground ring-1 ring-primary/20'
                              : 'border-border/60 bg-background text-foreground hover:bg-secondary/40'
                          } ${option.disabled ? 'cursor-not-allowed opacity-40' : ''}`}
                        >
                          {option.icon ? (
                            <img src={option.icon} alt={option.label} className="h-7 w-7 object-contain" loading="lazy" />
                          ) : (
                            <span className="text-lg" aria-hidden="true">💵</span>
                          )}
                          <span>{option.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="shrink-0 border-t border-border/60 bg-card px-4 py-2.5 safe-bottom">
            <div className="mb-2 rounded-xl bg-secondary/40 px-3 py-2">
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>মূল্য</span>
                <span>৳{subtotal.toLocaleString()}</span>
              </div>
              {step !== 'payment' && (
                <div className="mt-0.5 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>
                    ডেলিভারি {form.district ? (isDhakaDistrict(form.district) ? '(ঢাকা)' : '(ঢাকার বাইরে)') : ''}
                  </span>
                  <span>{form.district ? (delivery === 0 ? 'ফ্রি' : `৳${delivery.toLocaleString()}`) : '—'}</span>
                </div>
              )}
              <div className="mt-1 flex items-center justify-between border-t border-border/40 pt-1">
                <span className="text-xs font-semibold text-foreground">
                  {step === 'payment' ? 'সেন্ড মানি সহ' : 'সর্বমোট'}
                </span>
                <span className="font-heading text-base font-bold text-primary">৳{footerAmount.toLocaleString()}</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 mb-2 text-[9px] text-muted-foreground/50">
              <span>🔒 সেফ চেকআউট</span>
              <span>•</span>
              <span>✅ অরিজিনাল পণ্য</span>
              <span>•</span>
              <span>🚚 দ্রুত ডেলিভারি</span>
            </div>

            <Button
              className="h-10 w-full rounded-xl text-sm font-semibold shadow-sm"
              onClick={step === 'payment' ? handlePaymentSubmit : handleFormSubmit}
              disabled={primaryDisabled}
            >
              {bkashLoading ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> bKash লোড হচ্ছে...</>
              ) : loading ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> অর্ডার প্রসেস হচ্ছে...</>
              ) : (
                primaryLabel
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

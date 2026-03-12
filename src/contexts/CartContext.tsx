import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { CartItem, Product, Coupon } from '@/types';
import { coupons as allCoupons, siteContent } from '@/data/mockData';
import { isDhakaDistrict } from '@/lib/districts';
import { trackRemoveFromCart } from '@/lib/pixelEvents';

interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, quantity?: number, variant?: { size?: string; color?: string }) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => string | null;
  removeCoupon: () => void;
  appliedCoupon: Coupon | null;
  couponDiscount: number;
  subtotal: number;
  getDeliveryCharge: (district: string) => number;
  total: (district: string) => number;
  itemCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_KEY = 'imegamart_cart';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addToCart = useCallback((product: Product, quantity = 1, variant?: { size?: string; color?: string }) => {
    setItems(prev => {
      const existing = prev.find(i => i.product.id === product.id && 
        i.selectedVariant?.size === variant?.size && i.selectedVariant?.color === variant?.color);
      if (existing) {
        const newQty = Math.min(existing.quantity + quantity, product.stock);
        return prev.map(i => i === existing ? { ...i, quantity: newQty } : i);
      }
      return [...prev, { product, quantity: Math.min(quantity, product.stock), selectedVariant: variant }];
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setItems(prev => {
      const item = prev.find(i => i.product.id === productId);
      if (item) {
        trackRemoveFromCart(
          { id: item.product.id, name: item.product.name, price: item.product.price, category: item.product.category },
          item.quantity,
        );
      }
      return prev.filter(i => i.product.id !== productId);
    });
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) { removeFromCart(productId); return; }
    setItems(prev => prev.map(i => i.product.id === productId ? { ...i, quantity: Math.min(quantity, i.product.stock) } : i));
  }, [removeFromCart]);

  const clearCart = useCallback(() => { setItems([]); setAppliedCoupon(null); }, []);

  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);

  const applyCoupon = useCallback((code: string): string | null => {
    const coupon = allCoupons.find(c => c.code.toUpperCase() === code.toUpperCase());
    if (!coupon) return 'কুপন কোড সঠিক নয়';
    if (!coupon.isActive) return 'এই কুপন নিষ্ক্রিয়';
    const now = new Date();
    if (now < new Date(coupon.validFrom) || now > new Date(coupon.validTo)) return 'কুপনের মেয়াদ শেষ';
    if (coupon.minOrderAmount && subtotal < coupon.minOrderAmount) return `সর্বনিম্ন ৳${coupon.minOrderAmount} অর্ডার করতে হবে`;
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) return 'কুপনের ব্যবহার সীমা পূর্ণ';
    setAppliedCoupon(coupon);
    return null;
  }, [subtotal]);

  const removeCoupon = useCallback(() => setAppliedCoupon(null), []);

  const couponDiscount = appliedCoupon
    ? appliedCoupon.type === 'percentage'
      ? Math.min(subtotal * appliedCoupon.value / 100, appliedCoupon.maxDiscount || Infinity)
      : appliedCoupon.value
    : 0;

  const getDeliveryCharge = useCallback((district: string) => {
    const charges = siteContent.deliveryCharges;
    if (charges.freeDeliveryMinAmount && subtotal >= charges.freeDeliveryMinAmount) return 0;
    return isDhakaDistrict(district) ? charges.insideDhaka : charges.outsideDhaka;
  }, [subtotal]);

  const total = useCallback((district: string) => subtotal - couponDiscount + getDeliveryCharge(district), [subtotal, couponDiscount, getDeliveryCharge]);

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addToCart, removeFromCart, updateQuantity, clearCart, applyCoupon, removeCoupon, appliedCoupon, couponDiscount, subtotal, getDeliveryCharge, total, itemCount }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be inside CartProvider');
  return ctx;
};

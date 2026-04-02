import { create } from 'zustand';

export type Lang = 'bn' | 'en';

interface I18nStore {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
}

const translations: Record<string, Record<Lang, string>> = {
  // Nav
  'nav.home': { bn: 'হোম', en: 'Home' },
  'nav.shop': { bn: 'শপ', en: 'Shop' },
  'nav.contact': { bn: 'যোগাযোগ', en: 'Contact' },
  'nav.categories': { bn: 'ক্যাটাগরি', en: 'Categories' },
  'nav.cart': { bn: 'কার্ট', en: 'Cart' },
  'nav.menu': { bn: 'মেনু', en: 'Menu' },
  'nav.faq': { bn: 'FAQ', en: 'FAQ' },
  'search.placeholder': { bn: 'পণ্য খুঁজুন...', en: 'Search products...' },
  'search.open': { bn: 'পণ্য খুঁজুন', en: 'Search products' },
  'search.close': { bn: 'সার্চ বন্ধ করুন', en: 'Close search' },
  'menu.open': { bn: 'মেনু খুলুন', en: 'Open menu' },

  // Footer
  'footer.quickLinks': { bn: 'দ্রুত লিংক', en: 'Quick Links' },
  'footer.policies': { bn: 'পলিসি', en: 'Policies' },
  'footer.contact': { bn: 'যোগাযোগ', en: 'Contact' },
  'footer.payment': { bn: 'পেমেন্ট:', en: 'Payment:' },
  'footer.tagline': { bn: 'বাংলাদেশের বিশ্বস্ত অনলাইন শপ। সেরা দামে সেরা পণ্য, দ্রুত ডেলিভারি।', en: 'Trusted online shop in Bangladesh. Best products at best prices, fast delivery.' },
  'footer.shippingPolicy': { bn: 'শিপিং পলিসি', en: 'Shipping Policy' },
  'footer.returnPolicy': { bn: 'রিটার্ন পলিসি', en: 'Return Policy' },
  'footer.refundPolicy': { bn: 'রিফান্ড পলিসি', en: 'Refund Policy' },

  // Checkout
  'checkout.title': { bn: 'অর্ডার করুন', en: 'Place Order' },
  'checkout.name': { bn: 'আপনার নাম *', en: 'Your name *' },
  'checkout.phone': { bn: 'ফোন নম্বর * (01XXXXXXXXX)', en: 'Phone * (01XXXXXXXXX)' },
  'checkout.district': { bn: 'জেলা নির্বাচন করুন *', en: 'Select district *' },
  'checkout.address': { bn: 'সম্পূর্ণ ঠিকানা * (বাসা, রোড, এলাকা)', en: 'Full address * (house, road, area)' },
  'checkout.paymentMethod': { bn: 'পেমেন্ট পদ্ধতি', en: 'Payment Method' },
  'checkout.cod': { bn: '💵 ক্যাশ অন ডেলিভারি', en: '💵 Cash on Delivery' },
  'checkout.codDesc': { bn: 'পণ্য হাতে পেয়ে পেমেন্ট করুন', en: 'Pay when you receive the product' },
  'checkout.subtotal': { bn: 'সাবটোটাল', en: 'Subtotal' },
  'checkout.delivery': { bn: 'ডেলিভারি', en: 'Delivery' },
  'checkout.discount': { bn: 'ডিসকাউন্ট', en: 'Discount' },
  'checkout.total': { bn: 'মোট', en: 'Total' },
  'checkout.confirm': { bn: '✅ অর্ডার নিশ্চিত করুন', en: '✅ Confirm Order' },
  'checkout.processing': { bn: 'অর্ডার হচ্ছে...', en: 'Processing...' },
  'checkout.success': { bn: 'অর্ডার সফল হয়েছে!', en: 'Order placed successfully!' },
  'checkout.successDesc': { bn: 'আমরা শীঘ্রই আপনার সাথে যোগাযোগ করবো', en: 'We will contact you shortly' },
  'checkout.continueShopping': { bn: 'শপিং চালিয়ে যান', en: 'Continue Shopping' },
  'checkout.free': { bn: 'ফ্রি!', en: 'Free!' },
  'checkout.selectDistrict': { bn: 'জেলা নির্বাচন করুন', en: 'Select district' },
  'checkout.close': { bn: 'বন্ধ করুন', en: 'Close' },
  'checkout.items': { bn: 'টি পণ্য', en: 'items' },

  // Product
  'product.buyNow': { bn: 'এখনই কিনুন', en: 'Buy Now' },
  'product.addToCart': { bn: 'কার্টে যোগ করুন', en: 'Add to Cart' },
  'product.outOfStock': { bn: 'স্টক শেষ', en: 'Out of Stock' },
  'product.inStock': { bn: 'স্টকে আছে', en: 'In Stock' },

  // Misc
  'lang.switch': { bn: 'EN', en: 'বাং' },
};

export const useI18n = create<I18nStore>((set, get) => ({
  lang: (localStorage.getItem('app_lang') as Lang) || 'bn',
  setLang: (lang: Lang) => {
    localStorage.setItem('app_lang', lang);
    set({ lang });
  },
  t: (key: string) => {
    const { lang } = get();
    return translations[key]?.[lang] || key;
  },
}));

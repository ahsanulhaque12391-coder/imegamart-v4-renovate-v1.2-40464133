import { useState, useEffect, useCallback } from 'react';
import { ShoppingBag, X } from 'lucide-react';
import { useSiteSettings } from '@/lib/siteSettings';

const DISTRICTS = ['ঢাকা', 'চট্টগ্রাম', 'রাজশাহী', 'সিলেট', 'খুলনা', 'বরিশাল', 'রংপুর', 'ময়মনসিংহ', 'কুমিল্লা', 'গাজীপুর', 'নারায়ণগঞ্জ'];
const NAMES = ['রহিম', 'করিম', 'আয়েশা', 'ফাতিমা', 'সাকিব', 'তানিয়া', 'মিতু', 'রাফি', 'নিশাত', 'আরিফ', 'সুমাইয়া', 'জাহিদ'];
const TIMES = ['এইমাত্র', '২ মিনিট আগে', '৫ মিনিট আগে', '১০ মিনিট আগে'];

interface NotificationData {
  name: string;
  district: string;
  product: string;
  time: string;
}

function generateNotification(productNames: string[]): NotificationData {
  return {
    name: NAMES[Math.floor(Math.random() * NAMES.length)],
    district: DISTRICTS[Math.floor(Math.random() * DISTRICTS.length)],
    product: productNames.length > 0
      ? productNames[Math.floor(Math.random() * productNames.length)]
      : 'একটি পণ্য',
    time: TIMES[Math.floor(Math.random() * TIMES.length)],
  };
}

interface LivePurchaseNotificationProps {
  productNames?: string[];
  interval?: number; // ms between notifications
}

export default function LivePurchaseNotification({ productNames = [], interval = 30000 }: LivePurchaseNotificationProps) {
  const settings = useSiteSettings();
  const enabled = settings.livePurchaseNotification !== false;
  const [notification, setNotification] = useState<NotificationData | null>(null);
  const [visible, setVisible] = useState(false);

  const showNotification = useCallback(() => {
    const data = generateNotification(productNames);
    setNotification(data);
    setVisible(true);

    // Auto-hide after 5 seconds
    setTimeout(() => setVisible(false), 5000);
  }, [productNames]);

  useEffect(() => {
    // First notification after 15 seconds
    const initial = setTimeout(showNotification, 15000);

    // Then every interval
    const timer = setInterval(showNotification, interval);

    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [showNotification, interval]);

  if (!enabled || !notification || !visible) return null;

  return (
    <div className="fixed bottom-24 md:bottom-6 left-4 z-[45] animate-in slide-in-from-left-full duration-500 max-w-[320px]">
      <div className="bg-card border border-border/40 rounded-2xl p-3.5 shadow-[0_8px_30px_-8px_hsl(0_0%_0%/0.15)] flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <ShoppingBag className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-semibold text-foreground leading-snug">
            {notification.name} ({notification.district})
          </p>
          <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
            "{notification.product}" কিনেছেন
          </p>
          <p className="text-[10px] text-muted-foreground/50 mt-1">{notification.time}</p>
        </div>
        <button onClick={() => setVisible(false)} className="p-1 rounded-full hover:bg-secondary/50 transition-colors shrink-0">
          <X className="w-3.5 h-3.5 text-muted-foreground/40" />
        </button>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { products, siteContent } from '@/data/mockData';
import ProductCard from '@/components/product/ProductCard';

function useCountdown(endDate: string) {
  const [time, setTime] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  useEffect(() => {
    const calc = () => {
      const diff = Math.max(0, new Date(endDate).getTime() - Date.now());
      setTime({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000),
      });
    };
    calc();
    const timer = setInterval(calc, 1000);
    return () => clearInterval(timer);
  }, [endDate]);
  return time;
}

export default function FlashSale() {
  const flash = siteContent.flashSale;
  const flashProducts = products.filter(p => p.isFlashSale);
  const countdown = useCountdown(flash?.endDate || '');

  if (!flash?.isActive || flashProducts.length === 0) return null;

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <section className="py-6 md:py-8">
      <div className="container">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            <h2 className="text-lg md:text-xl font-heading font-bold">{flash.title}</h2>
          </div>
          <div className="flex items-center gap-1 text-sm font-mono">
            {[
              { v: countdown.days, l: 'দিন' },
              { v: countdown.hours, l: 'ঘণ্টা' },
              { v: countdown.minutes, l: 'মিনিট' },
              { v: countdown.seconds, l: 'সেকেন্ড' },
            ].map((t, i) => (
              <div key={i} className="flex items-center gap-1">
                {i > 0 && <span className="text-muted-foreground">:</span>}
                <span className="bg-primary text-primary-foreground px-1.5 py-0.5 rounded text-xs font-bold">{pad(t.v)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2">
          {flashProducts.map(p => (
            <div key={p.id} className="shrink-0 w-[180px] md:w-[220px]">
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

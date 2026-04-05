import { useState, useEffect } from 'react';
import { Zap } from 'lucide-react';
import { useFlashSaleProducts } from '@/hooks/useProducts';
import { useFlashSaleConfig } from '@/hooks/useSettings';
import ProductCard from '@/components/product/ProductCard';

function useCountdown(endDate: string) {
  const [time, setTime] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  useEffect(() => {
    const calc = () => {
      const diff = Math.max(0, new Date(endDate).getTime() - Date.now());
      setTime({ days: Math.floor(diff / 86400000), hours: Math.floor((diff % 86400000) / 3600000), minutes: Math.floor((diff % 3600000) / 60000), seconds: Math.floor((diff % 60000) / 1000) });
    };
    calc();
    const timer = setInterval(calc, 1000);
    return () => clearInterval(timer);
  }, [endDate]);
  return time;
}

export default function FlashSale() {
  const { data: flash } = useFlashSaleConfig();
  const { data: flashProducts = [] } = useFlashSaleProducts();
  const countdown = useCountdown(flash?.endDate || '');

  if (!flash?.isActive || flashProducts.length === 0) return null;

  const pad = (n: number) => String(n).padStart(2, '0');
  const timeUnits = [
    { v: countdown.days, l: 'দিন' }, { v: countdown.hours, l: 'ঘণ্টা' },
    { v: countdown.minutes, l: 'মিনিট' }, { v: countdown.seconds, l: 'সেকেন্ড' },
  ];

  return (
    <section className="section-padding">
      <div className="container">
        {/* Flash sale header — premium gradient */}
        <div className="bg-gradient-to-r from-primary via-primary/90 to-primary/80 rounded-3xl p-5 md:p-6 mb-5 md:mb-6 shadow-[var(--shadow-lg)] relative overflow-hidden">
          {/* Decorative circles */}
          <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-primary-foreground/5 blur-xl" />
          <div className="absolute -bottom-6 -left-6 w-24 h-24 rounded-full bg-primary-foreground/5 blur-xl" />
          
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 md:w-12 md:h-12 rounded-2xl bg-primary-foreground/15 flex items-center justify-center shrink-0 backdrop-blur-sm">
                <Zap className="w-5 h-5 md:w-6 md:h-6 text-primary-foreground" />
              </div>
              <div>
                <h2 className="!text-base md:!text-xl !text-primary-foreground !mb-0 font-extrabold">{flash.title}</h2>
                <p className="text-[10px] md:text-xs text-primary-foreground/60 mt-0.5 font-medium">সীমিত সময়ের অফার!</p>
              </div>
            </div>
            <div className="flex items-center gap-2 md:gap-2.5">
              {timeUnits.map((t, i) => (
                <div key={i} className="flex items-center gap-1.5 md:gap-2">
                  {i > 0 && <span className="text-primary-foreground/30 text-xs font-bold">:</span>}
                  <div className="flex flex-col items-center">
                    <span className="bg-primary-foreground/15 backdrop-blur-sm text-primary-foreground px-2.5 md:px-3.5 py-1.5 md:py-2 rounded-xl text-xs md:text-sm font-mono font-bold min-w-[32px] md:min-w-[44px] text-center">
                      {pad(t.v)}
                    </span>
                    <span className="text-[8px] md:text-[10px] text-primary-foreground/45 mt-1.5 font-medium">{t.l}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Products */}
        <div className="flex gap-4 md:gap-5 overflow-x-auto scrollbar-hide pb-2 snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0">
          {flashProducts.map(p => (
            <div key={p.id} className="shrink-0 w-[170px] md:w-[240px] snap-start">
              <ProductCard product={p} compact />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

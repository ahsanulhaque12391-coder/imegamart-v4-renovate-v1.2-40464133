import { useState, useEffect } from 'react';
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

  const timeUnits = [
    { v: countdown.days, l: 'দিন' },
    { v: countdown.hours, l: 'ঘণ্টা' },
    { v: countdown.minutes, l: 'মিনিট' },
    { v: countdown.seconds, l: 'সেকেন্ড' },
  ];

  return (
    <section className="section-padding">
      <div className="container">
        {/* Header with gradient banner */}
        <div className="bg-gradient-to-r from-primary to-primary/80 rounded-xl p-3 md:p-4 mb-3 md:mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-lg bg-primary-foreground/15 flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 md:w-5 md:h-5 text-primary-foreground" />
              </div>
              <div>
                <h2 className="!text-sm md:!text-xl !text-primary-foreground !mb-0">{flash.title}</h2>
                <p className="text-[10px] md:text-xs text-primary-foreground/70 mt-0.5">সীমিত সময়ের অফার!</p>
              </div>
            </div>
            
            {/* Countdown */}
            <div className="flex items-center gap-1 md:gap-1.5">
              {timeUnits.map((t, i) => (
                <div key={i} className="flex items-center gap-1 md:gap-1.5">
                  {i > 0 && <span className="text-primary-foreground/50 text-xs font-bold">:</span>}
                  <div className="flex flex-col items-center">
                    <span className="bg-primary-foreground/20 backdrop-blur-sm text-primary-foreground px-1.5 md:px-2.5 py-0.5 md:py-1 rounded-md text-xs md:text-sm font-mono font-bold min-w-[28px] md:min-w-[36px] text-center">
                      {pad(t.v)}
                    </span>
                    <span className="text-[8px] md:text-[10px] text-primary-foreground/60 mt-0.5">{t.l}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Products - snap scroll */}
        <div className="flex gap-2.5 md:gap-4 overflow-x-auto scrollbar-hide pb-2 snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0">
          {flashProducts.map(p => (
            <div key={p.id} className="shrink-0 w-[155px] md:w-[220px] snap-start">
              <ProductCard product={p} compact />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
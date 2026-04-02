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
        {/* Flash sale header */}
        <div className="bg-gradient-to-r from-primary to-primary/85 rounded-2xl p-4 md:p-5 mb-4 md:mb-5 shadow-[var(--shadow-md)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-primary-foreground/15 flex items-center justify-center shrink-0 backdrop-blur-sm">
                <Zap className="w-5 h-5 md:w-5.5 md:h-5.5 text-primary-foreground" />
              </div>
              <div>
                <h2 className="!text-sm md:!text-xl !text-primary-foreground !mb-0">{flash.title}</h2>
                <p className="text-[10px] md:text-xs text-primary-foreground/65 mt-0.5 font-medium">সীমিত সময়ের অফার!</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 md:gap-2">
              {timeUnits.map((t, i) => (
                <div key={i} className="flex items-center gap-1 md:gap-1.5">
                  {i > 0 && <span className="text-primary-foreground/40 text-xs font-bold">:</span>}
                  <div className="flex flex-col items-center">
                    <span className="bg-primary-foreground/15 backdrop-blur-sm text-primary-foreground px-2 md:px-3 py-1 md:py-1.5 rounded-lg text-xs md:text-sm font-mono font-bold min-w-[30px] md:min-w-[40px] text-center">
                      {pad(t.v)}
                    </span>
                    <span className="text-[8px] md:text-[10px] text-primary-foreground/50 mt-1 font-medium">{t.l}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Products */}
        <div className="flex gap-3 md:gap-4 overflow-x-auto scrollbar-hide pb-2 snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0">
          {flashProducts.map(p => (
            <div key={p.id} className="shrink-0 w-[165px] md:w-[230px] snap-start">
              <ProductCard product={p} compact />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

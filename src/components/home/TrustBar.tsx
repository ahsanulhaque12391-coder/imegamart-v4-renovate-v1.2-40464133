import { Truck, Banknote, RefreshCw, Star } from 'lucide-react';
import { useTrustBar } from '@/hooks/useSettings';

const icons: Record<string, React.FC<{ className?: string }>> = { Truck, Banknote, RefreshCw, Star };

export default function TrustBar() {
  const { data: items = [] } = useTrustBar();

  if (items.length === 0) return null;

  return (
    <section className="bg-foreground">
      <div className="container py-2.5 md:py-3">
        <div className="grid grid-cols-2 gap-2 md:flex md:items-center md:justify-center md:gap-12">
          {items.map((item, i) => {
            const Icon = icons[item.icon] || Star;
            return (
              <div key={i} className="flex items-center gap-2">
                <div className="w-6 h-6 md:w-7 md:h-7 rounded-full bg-accent/15 flex items-center justify-center md:bg-transparent shrink-0">
                  <Icon className="w-3.5 h-3.5 md:w-4 md:h-4 text-accent" />
                </div>
                <span className="text-[10px] md:text-sm font-medium text-background/90 leading-tight">{item.text}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

import { Truck, Banknote, RefreshCw, Star } from 'lucide-react';
import { siteContent } from '@/data/mockData';

const icons: Record<string, React.FC<{ className?: string }>> = { Truck, Banknote, RefreshCw, Star };

export default function TrustBar() {
  return (
    <section className="bg-foreground">
      <div className="container py-2.5 md:py-3">
        {/* Mobile: 2x2 grid, Desktop: single row */}
        <div className="grid grid-cols-2 gap-2 md:flex md:items-center md:justify-center md:gap-12">
          {siteContent.trustBarItems.map((item, i) => {
            const Icon = icons[item.icon] || Star;
            return (
              <div key={i} className="flex items-center gap-1.5 md:gap-2">
                <div className="w-6 h-6 md:w-auto md:h-auto rounded-full bg-accent/15 flex items-center justify-center md:bg-transparent">
                  <Icon className="w-3 h-3 md:w-4 md:h-4 text-accent" />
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

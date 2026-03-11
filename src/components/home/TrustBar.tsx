import { Truck, Banknote, RefreshCw, Star } from 'lucide-react';

const icons: Record<string, React.FC<{ className?: string }>> = { Truck, Banknote, RefreshCw, Star };

import { siteContent } from '@/data/mockData';

export default function TrustBar() {
  return (
    <section className="bg-foreground">
      <div className="container py-3">
        <div className="flex items-center justify-center gap-6 md:gap-12 overflow-x-auto scrollbar-hide">
          {siteContent.trustBarItems.map((item, i) => {
            const Icon = icons[item.icon] || Star;
            return (
              <div key={i} className="flex items-center gap-2 shrink-0">
                <Icon className="w-4 h-4 text-accent" />
                <span className="text-xs md:text-sm font-medium text-background/90 whitespace-nowrap">{item.text}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

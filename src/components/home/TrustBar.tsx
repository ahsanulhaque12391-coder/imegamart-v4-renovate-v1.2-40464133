import { icons } from 'lucide-react';
import { useTrustBar } from '@/hooks/useSettings';

export default function TrustBar() {
  const { data: items = [] } = useTrustBar();

  if (items.length === 0) return null;

  return (
    <section className="bg-foreground">
      <div className="container py-4 md:py-5">
        <div className="grid grid-cols-2 gap-3 md:flex md:items-center md:justify-center md:gap-16">
          {items.map((item, i) => {
            const IconComp = (icons as any)[item.icon] || (icons as any)['Star'];
            return (
              <div key={i} className="flex items-center gap-3 group">
                <div className="w-8 h-8 md:w-9 md:h-9 rounded-2xl bg-accent/10 flex items-center justify-center shrink-0 group-hover:bg-accent/15 transition-colors duration-300">
                  {IconComp && <IconComp className="w-4 h-4 md:w-4.5 md:h-4.5 text-accent" />}
                </div>
                <span className="text-[11px] md:text-sm font-medium text-background/80 leading-tight">{item.text}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

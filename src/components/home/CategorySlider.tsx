import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { categories } from '@/data/mockData';
import { getSiteSettings } from '@/lib/siteSettings';
import { Smartphone, Shirt, Home, Sparkles, Dumbbell, BookOpen, ShoppingBasket, Baby, ChevronLeft, ChevronRight } from 'lucide-react';

const iconMap: Record<string, React.FC<{ className?: string }>> = {
  Smartphone, Shirt, Home, Sparkles, Dumbbell, BookOpen, ShoppingBasket, Baby
};

export default function CategorySlider() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const settings = getSiteSettings();

  const scroll = (dir: 'left' | 'right') => {
    if (scrollRef.current) {
      const amount = dir === 'left' ? -200 : 200;
      scrollRef.current.scrollBy({ left: amount, behavior: 'smooth' });
    }
  };

  return (
    <section className="py-6 md:py-8">
      <div className="container relative">
        {/* Scroll buttons */}
        <button
          onClick={() => scroll('left')}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-background border shadow-sm flex items-center justify-center hover:bg-secondary transition-colors hidden md:flex"
          aria-label="Scroll left"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={() => scroll('right')}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-background border shadow-sm flex items-center justify-center hover:bg-secondary transition-colors hidden md:flex"
          aria-label="Scroll right"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div ref={scrollRef} className="flex gap-4 overflow-x-auto scrollbar-hide pb-2 md:px-10">
          {categories.filter(c => c.isActive).map(c => {
            const Icon = iconMap[c.icon] || Smartphone;
            const catImage = settings.categoryImages[c.id];
            return (
              <Link key={c.slug} to={`/shop?cat=${c.slug}`} className="flex flex-col items-center gap-2 shrink-0 group">
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-secondary flex items-center justify-center group-hover:bg-primary/10 transition-colors overflow-hidden">
                  {catImage ? (
                    <img src={catImage} alt={c.name} className="w-full h-full object-cover" />
                  ) : (
                    <Icon className="w-7 h-7 md:w-8 md:h-8 text-foreground/70 group-hover:text-primary transition-colors" />
                  )}
                </div>
                <span className="text-xs md:text-sm font-medium text-center whitespace-nowrap">{c.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

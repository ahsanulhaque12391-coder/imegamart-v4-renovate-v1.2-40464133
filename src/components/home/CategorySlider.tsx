import { Link } from 'react-router-dom';
import { categories } from '@/data/mockData';
import { Smartphone, Shirt, Home, Sparkles, Dumbbell, BookOpen, ShoppingBasket, Baby } from 'lucide-react';

const iconMap: Record<string, React.FC<{ className?: string }>> = {
  Smartphone, Shirt, Home, Sparkles, Dumbbell, BookOpen, ShoppingBasket, Baby
};

export default function CategorySlider() {
  return (
    <section className="py-6 md:py-8">
      <div className="container">
        <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2">
          {categories.filter(c => c.isActive).map(c => {
            const Icon = iconMap[c.icon] || Smartphone;
            return (
              <Link key={c.slug} to={`/shop?cat=${c.slug}`} className="flex flex-col items-center gap-2 shrink-0 group">
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-secondary flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                  <Icon className="w-7 h-7 md:w-8 md:h-8 text-foreground/70 group-hover:text-primary transition-colors" />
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

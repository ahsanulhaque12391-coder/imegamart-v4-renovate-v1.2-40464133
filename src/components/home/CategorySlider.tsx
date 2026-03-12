import { Link } from 'react-router-dom';
import { categories } from '@/data/mockData';
import { getSiteSettings } from '@/lib/siteSettings';
import OptimizedImage from '@/components/ui/optimized-image';
import { Smartphone, Shirt, Home, Sparkles, Dumbbell, BookOpen, ShoppingBasket, Baby } from 'lucide-react';

const iconMap: Record<string, React.FC<{ className?: string }>> = {
  Smartphone, Shirt, Home, Sparkles, Dumbbell, BookOpen, ShoppingBasket, Baby
};

const bgColors = [
  'bg-primary/8', 'bg-blue-500/8', 'bg-emerald-500/8', 'bg-pink-500/8',
  'bg-orange-500/8', 'bg-violet-500/8', 'bg-teal-500/8', 'bg-amber-500/8',
];

const iconColors = [
  'text-primary', 'text-blue-600', 'text-emerald-600', 'text-pink-600',
  'text-orange-600', 'text-violet-600', 'text-teal-600', 'text-amber-600',
];

export default function CategorySlider() {
  const settings = getSiteSettings();
  const active = categories.filter(c => c.isActive);

  return (
    <section className="py-6 md:py-10">
      <div className="container">
        <h2 className="font-heading font-bold text-lg md:text-xl mb-4 md:mb-6">ক্যাটাগরি</h2>
        
        {/* Mobile: 2-row scrollable grid */}
        <div className="grid grid-cols-4 gap-3 md:hidden">
          {active.map((c, i) => {
            const Icon = iconMap[c.icon] || Smartphone;
            const catImage = settings.categoryImages[c.id];
            return (
              <Link key={c.slug} to={`/shop?cat=${c.slug}`} className="flex flex-col items-center gap-1.5 group">
                <div className={`w-14 h-14 rounded-2xl ${bgColors[i % bgColors.length]} flex items-center justify-center group-hover:scale-105 transition-transform overflow-hidden`}>
                  {catImage ? (
                    <OptimizedImage src={catImage} alt={c.name} widths={[56, 112]} placeholder={false} className="w-full h-full rounded-2xl" />
                  ) : (
                    <Icon className={`w-6 h-6 ${iconColors[i % iconColors.length]} transition-colors`} />
                  )}
                </div>
                <span className="text-[11px] font-medium text-center leading-tight line-clamp-2">{c.name}</span>
              </Link>
            );
          })}
        </div>

        {/* Desktop: Full grid */}
        <div className="hidden md:grid md:grid-cols-4 lg:grid-cols-8 gap-4">
          {active.map((c, i) => {
            const Icon = iconMap[c.icon] || Smartphone;
            const catImage = settings.categoryImages[c.id];
            return (
              <Link key={c.slug} to={`/shop?cat=${c.slug}`}
                className="group flex flex-col items-center gap-3 p-4 rounded-xl border bg-background hover:border-primary/30 hover:shadow-sm transition-all">
                <div className={`w-14 h-14 rounded-2xl ${bgColors[i % bgColors.length]} flex items-center justify-center group-hover:scale-110 transition-transform overflow-hidden`}>
                  {catImage ? (
                    <OptimizedImage src={catImage} alt={c.name} widths={[56, 112]} placeholder={false} className="w-full h-full rounded-2xl" />
                  ) : (
                    <Icon className={`w-7 h-7 ${iconColors[i % iconColors.length]} transition-colors`} />
                  )}
                </div>
                <div className="text-center">
                  <span className="text-sm font-medium group-hover:text-primary transition-colors">{c.name}</span>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{c.productCount} পণ্য</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

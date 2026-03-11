import { Star, CheckCircle, Quote } from 'lucide-react';
import { reviews } from '@/data/mockData';

export default function CustomerReviews() {
  const topReviews = reviews.slice(0, 3);

  return (
    <section className="py-6 md:py-10 bg-secondary/30">
      <div className="container">
        <div className="text-center mb-4 md:mb-6">
          <h2 className="text-base md:text-xl font-heading font-bold">💬 কাস্টমার রিভিউ</h2>
          <p className="text-xs md:text-sm text-muted-foreground mt-1">আমাদের সন্তুষ্ট কাস্টমাররা কি বলছেন</p>
        </div>

        {/* Mobile: horizontal scroll, Desktop: grid */}
        <div className="flex gap-3 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible">
          {topReviews.map(r => (
            <div key={r.id} className="shrink-0 w-[280px] md:w-auto snap-start bg-card border rounded-xl p-4 relative">
              <Quote className="w-6 h-6 text-primary/10 absolute top-3 right-3" />
              
              <div className="flex items-center gap-0.5 mb-2">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-accent text-accent' : 'text-border'}`} />
                ))}
              </div>
              
              <p className="text-sm text-foreground/80 mb-3 leading-relaxed line-clamp-3">"{r.comment}"</p>
              
              <div className="flex items-center gap-2 pt-2 border-t">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-xs font-bold text-primary">{r.customerName.charAt(0)}</span>
                </div>
                <div>
                  <p className="text-xs font-medium">{r.customerName}</p>
                  {r.isVerified && (
                    <span className="flex items-center gap-0.5 text-[10px] text-success"><CheckCircle className="w-2.5 h-2.5" /> ভেরিফাইড</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

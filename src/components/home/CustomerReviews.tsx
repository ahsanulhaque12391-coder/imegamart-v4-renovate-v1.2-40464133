import { forwardRef } from 'react';
import { Star, CheckCircle, Quote } from 'lucide-react';
import { useReviews } from '@/hooks/useSettings';
import type { Review } from '@/types';

const CustomerReviews = forwardRef<HTMLElement>(function CustomerReviews(_, ref) {
  const { data: reviewsList = [] } = useReviews();
  const topReviews = reviewsList.slice(0, 3);

  if (topReviews.length === 0) return null;

  return (
    <section ref={ref} className="section-padding bg-secondary/20">
      <div className="container">
        <div className="text-center mb-8 md:mb-10">
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="w-1 h-7 md:h-8 rounded-full bg-gradient-to-b from-primary to-primary/50" />
            <h2 className="!mb-0 text-lg md:text-2xl">💬 কাস্টমার রিভিউ</h2>
          </div>
          <p className="text-xs md:text-sm text-muted-foreground mt-3">আমাদের সন্তুষ্ট কাস্টমাররা কি বলছেন</p>
        </div>
        <div className="flex gap-4 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible">
          {topReviews.map((r: Review) => (
            <div key={r.id} className="shrink-0 w-[290px] md:w-auto snap-start bg-card border border-border/40 rounded-3xl p-6 relative hover:shadow-[var(--shadow-lg)] hover:border-primary/10 transition-all duration-500 group">
              <Quote className="w-10 h-10 text-primary/6 absolute top-5 right-5 group-hover:text-primary/10 transition-colors duration-500" />
              <div className="flex items-center gap-0.5 mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className={`w-4 h-4 ${i < r.rating ? 'fill-accent text-accent' : 'text-border'}`} />
                ))}
              </div>
              <p className="text-sm text-foreground/70 mb-5 leading-relaxed line-clamp-3">"{r.comment}"</p>
              <div className="flex items-center gap-3 pt-4 border-t border-border/30">
                <div className="w-10 h-10 rounded-2xl bg-primary/8 flex items-center justify-center shrink-0">
                  <span className="text-sm font-bold text-primary">{r.customerName.charAt(0)}</span>
                </div>
                <div>
                  <p className="text-sm font-semibold">{r.customerName}</p>
                  {r.isVerified && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-success font-medium">
                      <CheckCircle className="w-3 h-3" /> ভেরিফাইড
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});

export default CustomerReviews;

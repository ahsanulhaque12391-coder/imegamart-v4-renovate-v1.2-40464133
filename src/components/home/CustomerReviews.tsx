import { forwardRef } from 'react';
import { Star, CheckCircle, Quote } from 'lucide-react';
import { useReviews } from '@/hooks/useSettings';
import type { Review } from '@/types';

const CustomerReviews = forwardRef<HTMLElement>(function CustomerReviews(_, ref) {
  const { data: reviewsList = [] } = useReviews();
  const topReviews = reviewsList.slice(0, 3);

  if (topReviews.length === 0) return null;

  return (
    <section ref={ref} className="section-padding bg-secondary/30">
      <div className="container">
        <div className="text-center mb-6 md:mb-8">
          <div className="flex items-center justify-center gap-2.5 mb-2">
            <div className="w-1 h-6 md:h-7 rounded-full bg-primary" />
            <h2 className="!mb-0">💬 কাস্টমার রিভিউ</h2>
          </div>
          <p className="text-xs md:text-sm text-muted-foreground mt-2">আমাদের সন্তুষ্ট কাস্টমাররা কি বলছেন</p>
        </div>
        <div className="flex gap-3 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible">
          {topReviews.map((r: Review) => (
            <div key={r.id} className="shrink-0 w-[280px] md:w-auto snap-start bg-card border border-border/60 rounded-2xl p-5 relative hover:shadow-[var(--shadow-md)] transition-all duration-300">
              <Quote className="w-8 h-8 text-primary/8 absolute top-4 right-4" />
              <div className="flex items-center gap-0.5 mb-3">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className={`w-4 h-4 ${i < r.rating ? 'fill-accent text-accent' : 'text-border'}`} />
                ))}
              </div>
              <p className="text-sm text-foreground/75 mb-4 leading-relaxed line-clamp-3">"{r.comment}"</p>
              <div className="flex items-center gap-3 pt-3.5 border-t border-border/40">
                <div className="w-9 h-9 rounded-xl bg-primary/8 flex items-center justify-center shrink-0">
                  <span className="text-xs font-bold text-primary">{r.customerName.charAt(0)}</span>
                </div>
                <div>
                  <p className="text-sm font-medium">{r.customerName}</p>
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

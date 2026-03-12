import { useState, useEffect } from 'react';
import { Star, CheckCircle, Quote } from 'lucide-react';
import { reviews as mockReviews } from '@/data/mockData';
import { fetchSettings } from '@/lib/api';
import type { Review } from '@/types';

export default function CustomerReviews() {
  const [reviewsList, setReviewsList] = useState<Review[]>(mockReviews.slice(0, 3));

  useEffect(() => {
    (async () => {
      // Try API settings first
      try {
        const settings = await fetchSettings();
        if (settings.customer_reviews) {
          const parsed = typeof settings.customer_reviews === 'string'
            ? JSON.parse(settings.customer_reviews) : settings.customer_reviews;
          if (Array.isArray(parsed) && parsed.length > 0) {
            setReviewsList(parsed.slice(0, 6));
            return;
          }
        }
      } catch {}
      // Try localStorage
      try {
        const local = JSON.parse(localStorage.getItem('imegamart_reviews') || 'null');
        if (Array.isArray(local) && local.length > 0) {
          setReviewsList(local.slice(0, 6));
          return;
        }
      } catch {}
    })();
  }, []);

  const topReviews = reviewsList.slice(0, 3);

  return (
    <section className="section-padding bg-secondary/30">
      <div className="container">
        <div className="text-center mb-5 md:mb-6">
          <h2>💬 কাস্টমার রিভিউ</h2>
          <p className="text-xs md:text-sm text-muted-foreground mt-1.5">আমাদের সন্তুষ্ট কাস্টমাররা কি বলছেন</p>
        </div>

        <div className="flex gap-3 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible">
          {topReviews.map(r => (
            <div key={r.id} className="shrink-0 w-[280px] md:w-auto snap-start bg-card border rounded-xl p-4 relative">
              <Quote className="w-6 h-6 text-primary/10 absolute top-3 right-3" />
              
              <div className="flex items-center gap-0.5 mb-2.5">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-accent text-accent' : 'text-border'}`} />
                ))}
              </div>
              
              <p className="text-sm text-foreground/80 mb-3 leading-relaxed line-clamp-3">"{r.comment}"</p>
              
              <div className="flex items-center gap-2.5 pt-3 border-t">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <span className="text-xs font-bold text-primary">{r.customerName.charAt(0)}</span>
                </div>
                <div>
                  <p className="text-xs font-medium">{r.customerName}</p>
                  {r.isVerified && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-success">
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
}

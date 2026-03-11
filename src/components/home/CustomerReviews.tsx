import { Star, CheckCircle } from 'lucide-react';
import { reviews } from '@/data/mockData';

export default function CustomerReviews() {
  const topReviews = reviews.slice(0, 3);

  return (
    <section className="py-6 md:py-8 bg-secondary/50">
      <div className="container">
        <h2 className="text-lg md:text-xl font-heading font-bold mb-4 text-center">💬 কাস্টমার রিভিউ</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topReviews.map(r => (
            <div key={r.id} className="bg-card border rounded-lg p-4">
              <div className="flex items-center gap-1 mb-2">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className={`w-4 h-4 ${i < r.rating ? 'fill-accent text-accent' : 'text-border'}`} />
                ))}
              </div>
              <p className="text-sm text-foreground/80 mb-3 leading-relaxed">"{r.comment}"</p>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-xs font-bold text-primary">{r.customerName.charAt(0)}</span>
                </div>
                <div>
                  <p className="text-sm font-medium">{r.customerName}</p>
                  {r.isVerified && (
                    <span className="flex items-center gap-1 text-[10px] text-success"><CheckCircle className="w-3 h-3" /> ভেরিফাইড</span>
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

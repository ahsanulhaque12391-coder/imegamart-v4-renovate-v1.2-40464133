import { useState, forwardRef } from 'react';
import { Button } from '@/components/ui/button';
import { Bell, CheckCircle, Gift, ArrowRight } from 'lucide-react';

const Newsletter = forwardRef<HTMLElement>(function Newsletter(_, ref) {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    try {
      await fetch('/api/subscribers.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
    } catch {
      // Silently fail
    }
    setSubmitted(true);
    setEmail('');
  };

  return (
    <section ref={ref} className="section-padding">
      <div className="container">
        <div className="gradient-mesh border border-primary/8 rounded-[2rem] p-8 md:p-16 text-center max-w-2xl mx-auto relative overflow-hidden">
          {/* Background decorations */}
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-primary/5 blur-3xl" />
          <div className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full bg-accent/6 blur-3xl" />
          
          <div className="relative">
            <div className="w-16 h-16 md:w-18 md:h-18 rounded-3xl bg-primary/8 flex items-center justify-center mx-auto mb-5">
              <Bell className="w-7 h-7 md:w-8 md:h-8 text-primary" />
            </div>
            
            <h2 className="mb-3 text-xl md:text-2xl">অফার পেতে সাবস্ক্রাইব করুন</h2>
            <p className="text-xs md:text-sm text-muted-foreground mb-7 max-w-md mx-auto leading-relaxed">সেরা ডিল ও এক্সক্লুসিভ অফারের আপডেট সবার আগে পান</p>
            
            <div className="flex flex-wrap justify-center gap-3 mb-8">
              {['এক্সক্লুসিভ ডিল', 'নতুন পণ্যের আপডেট', 'স্পেশাল ছাড়'].map(item => (
                <span key={item} className="inline-flex items-center gap-2 text-[11px] md:text-xs text-muted-foreground bg-background/70 px-4 py-2 rounded-full border border-border/30">
                  <Gift className="w-3.5 h-3.5 text-primary shrink-0" /> {item}
                </span>
              ))}
            </div>

            {submitted ? (
              <div className="inline-flex items-center gap-3 py-4 px-8 bg-success/8 rounded-2xl border border-success/15">
                <CheckCircle className="w-5 h-5 text-success shrink-0" />
                <p className="text-sm text-success font-semibold">সাবস্ক্রাইব সফল হয়েছে!</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
                <label htmlFor="newsletter-email" className="sr-only">আপনার ইমেইল</label>
                <input
                  id="newsletter-email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="আপনার ইমেইল দিন"
                  className="flex-1 px-5 py-3.5 text-sm border border-border/40 rounded-2xl bg-background focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary/25 transition-all duration-300"
                  required
                />
                <Button type="submit" className="rounded-2xl px-7 h-12 gap-2 shadow-sm btn-glow text-sm font-semibold">
                  সাবস্ক্রাইব <ArrowRight className="w-4 h-4" />
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
});

export default Newsletter;

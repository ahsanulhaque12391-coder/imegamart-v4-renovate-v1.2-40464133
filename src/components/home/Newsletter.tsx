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
        <div className="bg-gradient-to-br from-primary/6 via-primary/3 to-accent/6 border border-primary/10 rounded-3xl p-6 md:p-12 text-center max-w-2xl mx-auto relative overflow-hidden">
          {/* Background decorations */}
          <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-primary/5 blur-2xl" />
          <div className="absolute -bottom-8 -left-8 w-28 h-28 rounded-full bg-accent/8 blur-2xl" />
          
          <div className="relative">
            <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Bell className="w-6 h-6 md:w-7 md:h-7 text-primary" />
            </div>
            
            <h2 className="mb-2">অফার পেতে সাবস্ক্রাইব করুন</h2>
            <p className="text-xs md:text-sm text-muted-foreground mb-6 max-w-md mx-auto">সেরা ডিল ও এক্সক্লুসিভ অফারের আপডেট সবার আগে পান</p>
            
            <div className="flex flex-wrap justify-center gap-3 mb-6">
              {['এক্সক্লুসিভ ডিল', 'নতুন পণ্যের আপডেট', 'স্পেশাল ছাড়'].map(item => (
                <span key={item} className="inline-flex items-center gap-1.5 text-[11px] md:text-xs text-muted-foreground bg-background/60 px-3 py-1.5 rounded-full">
                  <Gift className="w-3.5 h-3.5 text-primary shrink-0" /> {item}
                </span>
              ))}
            </div>

            {submitted ? (
              <div className="inline-flex items-center gap-2.5 py-3.5 px-6 bg-success/10 rounded-2xl">
                <CheckCircle className="w-5 h-5 text-success shrink-0" />
                <p className="text-sm text-success font-semibold">সাবস্ক্রাইব সফল হয়েছে!</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto">
                <label htmlFor="newsletter-email" className="sr-only">আপনার ইমেইল</label>
                <input
                  id="newsletter-email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="আপনার ইমেইল দিন"
                  className="flex-1 px-4 py-3 text-sm border border-border/60 rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 transition-all duration-200"
                  required
                />
                <Button type="submit" className="rounded-xl px-6 h-11 gap-2 shadow-sm">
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

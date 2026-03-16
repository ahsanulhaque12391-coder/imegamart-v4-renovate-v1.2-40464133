import { useState, forwardRef } from 'react';
import { Button } from '@/components/ui/button';
import { Bell, CheckCircle, Gift } from 'lucide-react';

const Newsletter = forwardRef<HTMLElement>(function Newsletter(_, ref) {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    // Save subscriber via API (subscribers table)
    try {
      await fetch('/api/settings.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'subscribe', email }),
      });
    } catch {
      // Silently fail — still show success to user
    }
    setSubmitted(true);
    setEmail('');
  };

  return (
    <section ref={ref} className="section-padding">
      <div className="container">
        <div className="bg-gradient-to-br from-primary/8 via-primary/4 to-accent/8 border border-primary/10 rounded-2xl p-5 md:p-10 text-center max-w-2xl mx-auto relative overflow-hidden">
          <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-primary/5 blur-xl" />
          <div className="absolute -bottom-4 -left-4 w-20 h-20 rounded-full bg-accent/10 blur-xl" />
          
          <div className="relative">
            <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
              <Bell className="w-5 h-5 md:w-6 md:h-6 text-primary" />
            </div>
            
            <h2 className="mb-1.5">অফার পেতে সাবস্ক্রাইব করুন</h2>
            <p className="text-xs md:text-sm text-muted-foreground mb-5">সেরা ডিল ও এক্সক্লুসিভ অফারের আপডেট সবার আগে পান</p>
            
            <div className="flex flex-wrap justify-center gap-3 mb-5">
              {['এক্সক্লুসিভ ডিল', 'নতুন পণ্যের আপডেট', 'স্পেশাল ছাড়'].map(item => (
                <span key={item} className="inline-flex items-center gap-1.5 text-[11px] md:text-xs text-muted-foreground">
                  <Gift className="w-3.5 h-3.5 text-primary shrink-0" /> {item}
                </span>
              ))}
            </div>

            {submitted ? (
              <div className="inline-flex items-center gap-2 py-3 px-5 bg-success/10 rounded-xl">
                <CheckCircle className="w-4 h-4 text-success shrink-0" />
                <p className="text-sm text-success font-medium">সাবস্ক্রাইব সফল হয়েছে!</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto">
                <label htmlFor="newsletter-email" className="sr-only">আপনার ইমেইল</label>
                <input id="newsletter-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="আপনার ইমেইল দিন"
                  className="flex-1 px-4 py-2.5 text-sm border rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-primary/20" required />
                <Button type="submit" className="rounded-xl px-6">সাবস্ক্রাইব</Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
});

export default Newsletter;

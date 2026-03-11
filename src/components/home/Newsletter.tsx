import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Mail } from 'lucide-react';

export default function Newsletter() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) { setSubmitted(true); setEmail(''); }
  };

  return (
    <section className="py-8 md:py-12">
      <div className="container">
        <div className="bg-primary/5 border border-primary/10 rounded-xl p-6 md:p-10 text-center max-w-2xl mx-auto">
          <Mail className="w-8 h-8 text-primary mx-auto mb-3" />
          <h2 className="text-lg md:text-xl font-heading font-bold mb-2">অফার পেতে সাবস্ক্রাইব করুন</h2>
          <p className="text-sm text-muted-foreground mb-4">সেরা ডিল ও অফারের আপডেট পেতে আপনার ইমেইল দিন</p>
          {submitted ? (
            <p className="text-sm text-success font-medium">✅ সাবস্ক্রাইব সফল হয়েছে!</p>
          ) : (
            <form onSubmit={handleSubmit} className="flex gap-2 max-w-md mx-auto">
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="আপনার ইমেইল"
                className="flex-1 px-4 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20" required />
              <Button type="submit" size="default">সাবস্ক্রাইব</Button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

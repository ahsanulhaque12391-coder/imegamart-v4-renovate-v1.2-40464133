import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCustomerAuth } from '@/contexts/CustomerAuthContext';
import { toast } from 'sonner';
import { Loader2, Mail, Lock, User, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function CustomerLoginPage() {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, signup } = useCustomerAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isSignup) {
        await signup(name, email, password, phone || undefined);
        toast.success('একাউন্ট তৈরি হয়েছে!');
      } else {
        await login(email, password);
        toast.success('লগইন সফল!');
      }
      navigate('/');
    } catch (err: any) {
      toast.error(err.message || 'কিছু একটা সমস্যা হয়েছে');
    }
    setLoading(false);
  };

  const inputClass = "w-full pl-12 pr-5 py-3.5 text-sm border border-border/20 rounded-full bg-secondary/20 focus:bg-background focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary/15 transition-all duration-500 placeholder:text-muted-foreground/40";

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        <div className="bg-card rounded-[2rem] p-8 md:p-10 shadow-[0_8px_40px_-12px_hsl(0_0%_0%/0.06)]">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-full bg-primary/6 flex items-center justify-center mx-auto mb-5">
              <User className="w-7 h-7 text-primary" />
            </div>
            <h1 className="text-2xl font-heading font-bold tracking-tight mb-1">
              {isSignup ? 'একাউন্ট তৈরি করুন' : 'লগইন করুন'}
            </h1>
            <p className="text-sm text-muted-foreground/60">
              {isSignup ? 'নতুন একাউন্ট তৈরি করুন' : 'আপনার একাউন্টে লগইন করুন'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
                  <input type="text" required value={name} onChange={e => setName(e.target.value)} className={inputClass} placeholder="আপনার নাম" />
                </div>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
                  <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className={inputClass} placeholder="01XXXXXXXXX" />
                </div>
              </>
            )}

            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className={inputClass} placeholder="email@example.com" />
            </div>

            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
              <input type="password" required value={password} onChange={e => setPassword(e.target.value)} minLength={6} className={inputClass} placeholder={isSignup ? 'কমপক্ষে ৬ অক্ষর' : 'আপনার পাসওয়ার্ড'} />
            </div>

            <Button type="submit" className="w-full h-12 text-sm" size="lg" disabled={loading}>
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {isSignup ? 'সাইন আপ' : 'লগইন'}
            </Button>
          </form>

          <div className="mt-8 text-center">
            <button onClick={() => setIsSignup(!isSignup)} className="text-sm text-muted-foreground/60 hover:text-primary transition-colors duration-500">
              {isSignup ? 'আগে থেকে একাউন্ট আছে? লগইন করুন' : 'নতুন? একাউন্ট তৈরি করুন'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

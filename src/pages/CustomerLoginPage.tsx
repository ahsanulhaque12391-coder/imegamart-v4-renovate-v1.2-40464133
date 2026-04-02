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

  return (
    <div className="container max-w-md py-12">
      <div className="bg-card border rounded-2xl p-6 md:p-8 shadow-sm">
        <h1 className="text-xl font-heading font-bold text-center mb-1">
          {isSignup ? 'একাউন্ট তৈরি করুন' : 'লগইন করুন'}
        </h1>
        <p className="text-sm text-muted-foreground text-center mb-6">
          {isSignup ? 'নতুন একাউন্ট তৈরি করুন' : 'আপনার একাউন্টে লগইন করুন'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignup && (
            <>
              <div>
                <label className="text-sm font-medium mb-1 block">নাম *</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text" required value={name} onChange={e => setName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="আপনার নাম"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">ফোন নম্বর</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="01XXXXXXXXX"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="text-sm font-medium mb-1 block">ইমেইল *</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="email" required value={email} onChange={e => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="email@example.com"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-1 block">পাসওয়ার্ড *</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="password" required value={password} onChange={e => setPassword(e.target.value)}
                minLength={6}
                className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder={isSignup ? 'কমপক্ষে ৬ অক্ষর' : 'আপনার পাসওয়ার্ড'}
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {isSignup ? 'সাইন আপ' : 'লগইন'}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => setIsSignup(!isSignup)}
            className="text-sm text-primary hover:underline"
          >
            {isSignup ? 'আগে থেকে একাউন্ট আছে? লগইন করুন' : 'নতুন? একাউন্ট তৈরি করুন'}
          </button>
        </div>
      </div>
    </div>
  );
}

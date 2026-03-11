import { Helmet } from 'react-helmet-async';
import { Phone, Mail, MapPin, MessageCircle, Send } from 'lucide-react';
import { siteContent } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { z } from 'zod';

const contactSchema = z.object({
  name: z.string().trim().min(1, 'নাম দিন').max(100),
  phone: z.string().regex(/^01[3-9]\d{8}$/, 'সঠিক ফোন নম্বর দিন'),
  email: z.string().email('সঠিক ইমেইল দিন').optional().or(z.literal('')),
  message: z.string().trim().min(1, 'মেসেজ লিখুন').max(1000),
});

export default function ContactPage() {
  const { contactInfo } = siteContent;
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = contactSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach(i => { fieldErrors[i.path[0] as string] = i.message; });
      setErrors(fieldErrors);
      return;
    }
    setSubmitted(true);
  };

  return (
    <>
      <Helmet><title>যোগাযোগ | I Mega Mart</title></Helmet>
      <main className="container py-6 md:py-10">
        <h1 className="text-2xl font-heading font-bold text-center mb-8">যোগাযোগ করুন</h1>
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Info */}
          <div className="space-y-4">
            <div className="border rounded-lg p-4 flex items-start gap-3">
              <Phone className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div><p className="text-sm font-medium">ফোন</p><a href={`tel:${contactInfo.phone}`} className="text-sm text-muted-foreground hover:text-primary">{contactInfo.phone}</a></div>
            </div>
            <div className="border rounded-lg p-4 flex items-start gap-3">
              <Mail className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div><p className="text-sm font-medium">ইমেইল</p><a href={`mailto:${contactInfo.email}`} className="text-sm text-muted-foreground hover:text-primary">{contactInfo.email}</a></div>
            </div>
            <div className="border rounded-lg p-4 flex items-start gap-3">
              <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div><p className="text-sm font-medium">ঠিকানা</p><p className="text-sm text-muted-foreground">{contactInfo.address}</p></div>
            </div>
            <a href={`https://wa.me/${contactInfo.whatsapp}`} target="_blank" rel="noopener noreferrer" className="border rounded-lg p-4 flex items-start gap-3 hover:border-success transition-colors block">
              <MessageCircle className="w-5 h-5 text-success shrink-0 mt-0.5" />
              <div><p className="text-sm font-medium">WhatsApp</p><p className="text-sm text-muted-foreground">সরাসরি চ্যাট করুন</p></div>
            </a>
          </div>

          {/* Form */}
          <div className="border rounded-lg p-5">
            {submitted ? (
              <div className="text-center py-8">
                <p className="text-lg font-heading font-bold mb-2">✅ মেসেজ পাঠানো হয়েছে!</p>
                <p className="text-sm text-muted-foreground">আমরা শীঘ্রই আপনার সাথে যোগাযোগ করবো।</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <input value={form.name} onChange={e => { setForm(f => ({ ...f, name: e.target.value })); setErrors(er => ({ ...er, name: '' })); }} placeholder="আপনার নাম *" className="w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" />
                  {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
                </div>
                <div>
                  <input type="tel" value={form.phone} onChange={e => { setForm(f => ({ ...f, phone: e.target.value })); setErrors(er => ({ ...er, phone: '' })); }} placeholder="ফোন নম্বর *" className="w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" />
                  {errors.phone && <p className="text-xs text-destructive mt-1">{errors.phone}</p>}
                </div>
                <div>
                  <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="ইমেইল (ঐচ্ছিক)" className="w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
                <div>
                  <textarea value={form.message} onChange={e => { setForm(f => ({ ...f, message: e.target.value })); setErrors(er => ({ ...er, message: '' })); }} rows={4} placeholder="আপনার মেসেজ *" className="w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary resize-none" />
                  {errors.message && <p className="text-xs text-destructive mt-1">{errors.message}</p>}
                </div>
                <Button type="submit" className="w-full"><Send className="w-4 h-4 mr-2" /> মেসেজ পাঠান</Button>
              </form>
            )}
          </div>
        </div>
      </main>
    </>
  );
}

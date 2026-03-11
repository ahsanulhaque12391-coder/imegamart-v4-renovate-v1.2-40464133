import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin } from 'lucide-react';
import { siteContent } from '@/data/mockData';
import { getSiteSettings } from '@/lib/siteSettings';

const quickLinks = [
  { label: 'হোম', href: '/' },
  { label: 'শপ', href: '/shop' },
  { label: 'যোগাযোগ', href: '/contact' },
  { label: 'FAQ', href: '/faq' },
];

const policies = [
  { label: 'শিপিং পলিসি', href: '/shipping-policy' },
  { label: 'রিটার্ন পলিসি', href: '/return-policy' },
  { label: 'রিফান্ড পলিসি', href: '/refund-policy' },
];

export default function Footer() {
  const { contactInfo } = siteContent;
  const settings = getSiteSettings();

  return (
    <footer className="bg-foreground text-background/90 pb-20 md:pb-0">
      <div className="container py-10 md:py-14">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt="I Mega Mart" className="h-8 max-w-[140px] object-contain brightness-0 invert" />
              ) : (
                <>
                  <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                    <span className="text-primary-foreground font-heading font-extrabold text-sm">iM</span>
                  </div>
                  <span className="font-heading font-bold text-lg text-background">I Mega Mart</span>
                </>
              )}
            </div>
            <p className="text-sm text-background/60 leading-relaxed">
              বাংলাদেশের বিশ্বস্ত অনলাইন শপ। সেরা দামে সেরা পণ্য, দ্রুত ডেলিভারি।
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-heading font-bold text-sm mb-4 text-background">দ্রুত লিংক</h4>
            <ul className="space-y-2.5">
              {quickLinks.map(l => (
                <li key={l.href}>
                  <Link to={l.href} className="text-sm text-background/60 hover:text-background transition-colors">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h4 className="font-heading font-bold text-sm mb-4 text-background">পলিসি</h4>
            <ul className="space-y-2.5">
              {policies.map(l => (
                <li key={l.href}>
                  <Link to={l.href} className="text-sm text-background/60 hover:text-background transition-colors">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-heading font-bold text-sm mb-4 text-background">যোগাযোগ</h4>
            <ul className="space-y-3">
              <li><a href={`tel:${contactInfo.phone}`} className="flex items-center gap-2 text-sm text-background/60 hover:text-background transition-colors"><Phone className="w-4 h-4 shrink-0" />{contactInfo.phone}</a></li>
              <li><a href={`mailto:${contactInfo.email}`} className="flex items-center gap-2 text-sm text-background/60 hover:text-background transition-colors"><Mail className="w-4 h-4 shrink-0" />{contactInfo.email}</a></li>
              <li className="flex items-start gap-2 text-sm text-background/60"><MapPin className="w-4 h-4 shrink-0 mt-0.5" />{contactInfo.address}</li>
            </ul>
          </div>
        </div>

        {/* Payment + Copyright */}
        <div className="border-t border-background/10 mt-8 pt-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="text-xs text-background/40">পেমেন্ট:</span>
            <span className="text-xs font-medium px-2 py-1 rounded bg-background/10">💵 COD</span>
            <span className="text-xs font-medium px-2 py-1 rounded bg-background/10">📱 bKash</span>
            <span className="text-xs font-medium px-2 py-1 rounded bg-background/10">📱 Nagad</span>
          </div>
          <p className="text-xs text-background/40">© 2026 I Mega Mart. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

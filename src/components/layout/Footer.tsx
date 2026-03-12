import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, ChevronRight } from 'lucide-react';
import { siteContent } from '@/data/mockData';
import { getSiteSettings } from '@/lib/siteSettings';
import bkashIcon from '@/assets/bkash.png';
import nagadIcon from '@/assets/nagad.png';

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
      <div className="container py-8 md:py-14">
        {/* Brand - mobile */}
        <div className="mb-6 md:hidden">
          <div className="flex items-center gap-2.5 mb-2">
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt={settings.siteName} className="h-7 max-w-[120px] object-contain brightness-0 invert" />
            ) : (
              <>
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
                  <span className="text-primary-foreground font-heading font-extrabold text-xs">iM</span>
                </div>
                <span className="font-heading font-bold text-background">{settings.siteName}</span>
              </>
            )}
          </div>
          <p className="text-xs text-background/50 leading-relaxed">
            বাংলাদেশের বিশ্বস্ত অনলাইন শপ। সেরা দামে সেরা পণ্য, দ্রুত ডেলিভারি।
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4 md:gap-8">
          {/* Brand - desktop */}
          <div className="hidden md:block">
            <div className="flex items-center gap-2.5 mb-4">
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt={settings.siteName} className="h-8 max-w-[140px] object-contain brightness-0 invert" />
              ) : (
                <>
                  <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
                    <span className="text-primary-foreground font-heading font-extrabold text-sm">iM</span>
                  </div>
                  <span className="font-heading font-bold text-lg text-background">{settings.siteName}</span>
                </>
              )}
            </div>
            <p className="text-sm text-background/60 leading-relaxed">
              বাংলাদেশের বিশ্বস্ত অনলাইন শপ। সেরা দামে সেরা পণ্য, দ্রুত ডেলিভারি।
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-heading font-bold text-xs md:text-sm mb-3 md:mb-4 text-background/80 uppercase tracking-wider">দ্রুত লিংক</h4>
            <ul className="space-y-2.5">
              {quickLinks.map(l => (
                <li key={l.href}>
                  <Link to={l.href} className="inline-flex items-center gap-1.5 text-xs md:text-sm text-background/50 hover:text-background transition-colors">
                    <ChevronRight className="w-3 h-3 md:hidden shrink-0" />
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h4 className="font-heading font-bold text-xs md:text-sm mb-3 md:mb-4 text-background/80 uppercase tracking-wider">পলিসি</h4>
            <ul className="space-y-2.5">
              {policies.map(l => (
                <li key={l.href}>
                  <Link to={l.href} className="inline-flex items-center gap-1.5 text-xs md:text-sm text-background/50 hover:text-background transition-colors">
                    <ChevronRight className="w-3 h-3 md:hidden shrink-0" />
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="col-span-2 md:col-span-1 mt-1 md:mt-0">
            <h4 className="font-heading font-bold text-xs md:text-sm mb-3 md:mb-4 text-background/80 uppercase tracking-wider">যোগাযোগ</h4>
            <ul className="space-y-3">
              <li>
                <a href={`tel:${contactInfo.phone}`} className="inline-flex items-center gap-2.5 text-xs md:text-sm text-background/50 hover:text-background transition-colors">
                  <div className="w-7 h-7 rounded-lg bg-background/10 flex items-center justify-center shrink-0">
                    <Phone className="w-3.5 h-3.5" />
                  </div>
                  {contactInfo.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${contactInfo.email}`} className="inline-flex items-center gap-2.5 text-xs md:text-sm text-background/50 hover:text-background transition-colors">
                  <div className="w-7 h-7 rounded-lg bg-background/10 flex items-center justify-center shrink-0">
                    <Mail className="w-3.5 h-3.5" />
                  </div>
                  {contactInfo.email}
                </a>
              </li>
              <li className="inline-flex items-center gap-2.5 text-xs md:text-sm text-background/50">
                <div className="w-7 h-7 rounded-lg bg-background/10 flex items-center justify-center shrink-0">
                  <MapPin className="w-3.5 h-3.5" />
                </div>
                {contactInfo.address}
              </li>
            </ul>
          </div>
        </div>

        {/* Payment + Copyright */}
        <div className="border-t border-background/10 mt-7 md:mt-10 pt-5 flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[10px] md:text-xs text-background/40">পেমেন্ট:</span>
            <span className="text-[10px] md:text-xs font-medium px-2 py-1 rounded-md bg-background/10">💵 COD</span>
            <span className="inline-flex items-center gap-1 text-[10px] md:text-xs font-medium px-2 py-1 rounded-md bg-background/10">
              <img src={bkashIcon} alt="bKash" className="w-4 h-4 object-contain" /> bKash
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] md:text-xs font-medium px-2 py-1 rounded-md bg-background/10">
              <img src={nagadIcon} alt="Nagad" className="w-4 h-4 object-contain" /> Nagad
            </span>
          </div>
          <p className="text-[10px] md:text-xs text-background/30">© 2026 {settings.siteName}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
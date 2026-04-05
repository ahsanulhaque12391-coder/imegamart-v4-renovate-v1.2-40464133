import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, ChevronRight } from 'lucide-react';
import { useContactInfo } from '@/hooks/useSettings';
import { useSiteSettings } from '@/lib/siteSettings';
import { useI18n } from '@/lib/i18n';
import bkashIcon from '@/assets/bkash.png';
import nagadIcon from '@/assets/nagad.png';

export default function Footer() {
  const { data: contactInfo } = useContactInfo();
  const settings = useSiteSettings();
  const { t } = useI18n();

  const quickLinks = [
    { label: t('nav.home'), href: '/' }, { label: t('nav.shop'), href: '/shop' },
    { label: t('nav.contact'), href: '/contact' }, { label: 'অর্ডার ট্র্যাক', href: '/track-order' },
    { label: t('nav.faq'), href: '/faq' },
  ];
  const policies = [
    { label: t('footer.shippingPolicy'), href: '/shipping-policy' },
    { label: t('footer.returnPolicy'), href: '/return-policy' },
    { label: t('footer.refundPolicy'), href: '/refund-policy' },
  ];

  const ci = contactInfo || { phone: '', email: '', address: '', whatsapp: '' };

  return (
    <footer className="bg-foreground text-background/90 pb-20 md:pb-0">
      <div className="container py-12 md:py-20">
        {/* Mobile logo */}
        <div className="mb-10 md:hidden">
          <div className="flex items-center gap-3 mb-4">
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt={settings.siteName} className="h-10 max-w-[150px] object-contain brightness-0 invert" loading="lazy" style={{ minHeight: '40px' }} />
            ) : (
              <>
                <div className="w-10 h-10 rounded-2xl bg-primary flex items-center justify-center shrink-0">
                  <span className="text-primary-foreground font-heading font-extrabold text-xs">iM</span>
                </div>
                <span className="font-heading font-bold text-xl text-background">{settings.siteName}</span>
              </>
            )}
          </div>
          <p className="text-xs text-background/35 leading-relaxed max-w-[260px]">{t('footer.tagline')}</p>
        </div>

        <div className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-4 md:gap-12">
          {/* Desktop logo */}
          <div className="hidden md:block">
            <div className="flex items-center gap-3 mb-6">
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt={settings.siteName} className="h-11 max-w-[190px] object-contain brightness-0 invert" loading="lazy" />
              ) : (
                <>
                  <div className="w-11 h-11 rounded-2xl bg-primary flex items-center justify-center shrink-0">
                    <span className="text-primary-foreground font-heading font-extrabold text-sm">iM</span>
                  </div>
                  <span className="font-heading font-extrabold text-xl text-background">{settings.siteName}</span>
                </>
              )}
            </div>
            <p className="text-sm text-background/45 leading-relaxed">{t('footer.tagline')}</p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-heading font-bold text-xs md:text-sm mb-5 md:mb-6 text-background/60 uppercase tracking-widest">{t('footer.quickLinks')}</h4>
            <ul className="space-y-3.5">
              {quickLinks.map(l => (
                <li key={l.href}>
                  <Link to={l.href} className="inline-flex items-center gap-2 text-xs md:text-sm text-background/40 hover:text-background transition-colors duration-300">
                    <ChevronRight className="w-3 h-3 md:hidden shrink-0 opacity-40" />{l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h4 className="font-heading font-bold text-xs md:text-sm mb-5 md:mb-6 text-background/60 uppercase tracking-widest">{t('footer.policies')}</h4>
            <ul className="space-y-3.5">
              {policies.map(l => (
                <li key={l.href}>
                  <Link to={l.href} className="inline-flex items-center gap-2 text-xs md:text-sm text-background/40 hover:text-background transition-colors duration-300">
                    <ChevronRight className="w-3 h-3 md:hidden shrink-0 opacity-40" />{l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="col-span-2 md:col-span-1">
            <h4 className="font-heading font-bold text-xs md:text-sm mb-5 md:mb-6 text-background/60 uppercase tracking-widest">{t('footer.contact')}</h4>
            <ul className="space-y-4">
              <li>
                <a href={`tel:${ci.phone}`} className="inline-flex items-center gap-3.5 text-xs md:text-sm text-background/40 hover:text-background transition-colors duration-300">
                  <div className="w-9 h-9 rounded-2xl bg-background/8 flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  {ci.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${ci.email}`} className="inline-flex items-center gap-3.5 text-xs md:text-sm text-background/40 hover:text-background transition-colors duration-300">
                  <div className="w-9 h-9 rounded-2xl bg-background/8 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  {ci.email}
                </a>
              </li>
              <li className="inline-flex items-center gap-3.5 text-xs md:text-sm text-background/40">
                <div className="w-9 h-9 rounded-2xl bg-background/8 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                {ci.address}
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-background/6 mt-12 md:mt-16 pt-8 flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-3">
            <span className="text-[10px] md:text-xs text-background/30">{t('footer.payment')}</span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] md:text-xs font-medium px-3 py-1.5 rounded-xl bg-background/6 text-background/50">💵 COD</span>
              <span className="inline-flex items-center gap-1.5 text-[10px] md:text-xs font-medium px-3 py-1.5 rounded-xl bg-background/6 text-background/50">
                <img src={bkashIcon} alt="bKash" className="w-4 h-4 object-contain" /> bKash
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10px] md:text-xs font-medium px-3 py-1.5 rounded-xl bg-background/6 text-background/50">
                <img src={nagadIcon} alt="Nagad" className="w-4 h-4 object-contain" /> Nagad
              </span>
            </div>
          </div>
          <p className="text-[10px] md:text-xs text-background/20">© 2026 {settings.siteName}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

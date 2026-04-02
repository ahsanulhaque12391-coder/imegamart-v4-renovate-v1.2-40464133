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
      <div className="container py-10 md:py-16">
        {/* Mobile logo */}
        <div className="mb-8 md:hidden">
          <div className="flex items-center gap-2.5 mb-3">
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt={settings.siteName} className="h-9 max-w-[140px] object-contain brightness-0 invert" loading="lazy" style={{ minHeight: '36px' }} />
            ) : (
              <>
                <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0">
                  <span className="text-primary-foreground font-heading font-extrabold text-xs">iM</span>
                </div>
                <span className="font-heading font-bold text-lg text-background">{settings.siteName}</span>
              </>
            )}
          </div>
          <p className="text-xs text-background/40 leading-relaxed max-w-[250px]">{t('footer.tagline')}</p>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4 md:gap-10">
          {/* Desktop logo */}
          <div className="hidden md:block">
            <div className="flex items-center gap-2.5 mb-5">
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt={settings.siteName} className="h-10 max-w-[180px] object-contain brightness-0 invert" loading="lazy" />
              ) : (
                <>
                  <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shrink-0">
                    <span className="text-primary-foreground font-heading font-extrabold text-sm">iM</span>
                  </div>
                  <span className="font-heading font-bold text-xl text-background">{settings.siteName}</span>
                </>
              )}
            </div>
            <p className="text-sm text-background/50 leading-relaxed">{t('footer.tagline')}</p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-heading font-bold text-xs md:text-sm mb-4 md:mb-5 text-background/70 uppercase tracking-wider">{t('footer.quickLinks')}</h4>
            <ul className="space-y-3">
              {quickLinks.map(l => (
                <li key={l.href}>
                  <Link to={l.href} className="inline-flex items-center gap-1.5 text-xs md:text-sm text-background/45 hover:text-background transition-colors duration-200">
                    <ChevronRight className="w-3 h-3 md:hidden shrink-0 opacity-50" />{l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h4 className="font-heading font-bold text-xs md:text-sm mb-4 md:mb-5 text-background/70 uppercase tracking-wider">{t('footer.policies')}</h4>
            <ul className="space-y-3">
              {policies.map(l => (
                <li key={l.href}>
                  <Link to={l.href} className="inline-flex items-center gap-1.5 text-xs md:text-sm text-background/45 hover:text-background transition-colors duration-200">
                    <ChevronRight className="w-3 h-3 md:hidden shrink-0 opacity-50" />{l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="col-span-2 md:col-span-1">
            <h4 className="font-heading font-bold text-xs md:text-sm mb-4 md:mb-5 text-background/70 uppercase tracking-wider">{t('footer.contact')}</h4>
            <ul className="space-y-3.5">
              <li>
                <a href={`tel:${ci.phone}`} className="inline-flex items-center gap-3 text-xs md:text-sm text-background/45 hover:text-background transition-colors duration-200">
                  <div className="w-8 h-8 rounded-xl bg-background/8 flex items-center justify-center shrink-0">
                    <Phone className="w-3.5 h-3.5" />
                  </div>
                  {ci.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${ci.email}`} className="inline-flex items-center gap-3 text-xs md:text-sm text-background/45 hover:text-background transition-colors duration-200">
                  <div className="w-8 h-8 rounded-xl bg-background/8 flex items-center justify-center shrink-0">
                    <Mail className="w-3.5 h-3.5" />
                  </div>
                  {ci.email}
                </a>
              </li>
              <li className="inline-flex items-center gap-3 text-xs md:text-sm text-background/45">
                <div className="w-8 h-8 rounded-xl bg-background/8 flex items-center justify-center shrink-0">
                  <MapPin className="w-3.5 h-3.5" />
                </div>
                {ci.address}
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-background/8 mt-10 md:mt-12 pt-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-[10px] md:text-xs text-background/35">{t('footer.payment')}</span>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] md:text-xs font-medium px-2.5 py-1 rounded-lg bg-background/8 text-background/60">💵 COD</span>
              <span className="inline-flex items-center gap-1 text-[10px] md:text-xs font-medium px-2.5 py-1 rounded-lg bg-background/8 text-background/60">
                <img src={bkashIcon} alt="bKash" className="w-4 h-4 object-contain" /> bKash
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] md:text-xs font-medium px-2.5 py-1 rounded-lg bg-background/8 text-background/60">
                <img src={nagadIcon} alt="Nagad" className="w-4 h-4 object-contain" /> Nagad
              </span>
            </div>
          </div>
          <p className="text-[10px] md:text-xs text-background/25">© 2026 {settings.siteName}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

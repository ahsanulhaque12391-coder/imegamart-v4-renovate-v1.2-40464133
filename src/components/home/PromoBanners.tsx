import { Link } from 'react-router-dom';
import { useI18n } from '@/lib/i18n';

export default function PromoBanners() {
  const { t } = useI18n();

  return (
    <section className="container py-6 md:py-10">
      <div className="grid md:grid-cols-2 gap-4 md:gap-6">
        {/* Sale Banner */}
        <Link
          to="/shop"
          className="group relative overflow-hidden rounded-2xl aspect-[2.2/1] block"
        >
          <img
            src="/images/promo-banner-1.jpg"
            alt="৫০% ছাড়"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
            width={1200}
            height={512}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-foreground/60 to-transparent" />
          <div className="absolute inset-0 flex flex-col justify-center p-6 md:p-8">
            <span className="text-[10px] md:text-xs font-bold text-primary-foreground/80 uppercase tracking-widest mb-1">
              সীমিত সময়
            </span>
            <h3 className="text-xl md:text-3xl font-heading font-extrabold text-background mb-1.5 leading-tight">
              ৩০% পর্যন্ত ছাড়
            </h3>
            <p className="text-xs md:text-sm text-background/75 mb-3 max-w-[200px]">
              বেবি এসেনশিয়ালস এ বিশেষ অফার
            </p>
            <span className="inline-flex items-center w-fit px-4 py-1.5 md:px-5 md:py-2 bg-background text-foreground text-xs md:text-sm font-semibold rounded-xl group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
              {t('home.shopNow')} →
            </span>
          </div>
        </Link>

        {/* Free Shipping Banner */}
        <Link
          to="/shop"
          className="group relative overflow-hidden rounded-2xl aspect-[2.2/1] block"
        >
          <img
            src="/images/promo-banner-2.jpg"
            alt="ফ্রি শিপিং"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
            width={1200}
            height={512}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-foreground/50 to-transparent" />
          <div className="absolute inset-0 flex flex-col justify-center p-6 md:p-8">
            <span className="text-[10px] md:text-xs font-bold text-primary-foreground/80 uppercase tracking-widest mb-1">
              প্রিমিয়াম কোয়ালিটি
            </span>
            <h3 className="text-xl md:text-3xl font-heading font-extrabold text-background mb-1.5 leading-tight">
              নিরাপদ ও স্টাইলিশ
            </h3>
            <p className="text-xs md:text-sm text-background/75 mb-3 max-w-[200px]">
              আপনার শিশুর জন্য সেরা পণ্য
            </p>
            <span className="inline-flex items-center w-fit px-4 py-1.5 md:px-5 md:py-2 bg-background text-foreground text-xs md:text-sm font-semibold rounded-xl group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
              {t('home.shopNow')} →
            </span>
          </div>
        </Link>
      </div>
    </section>
  );
}

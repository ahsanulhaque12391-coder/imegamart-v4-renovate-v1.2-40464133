import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useHeroSlides } from '@/hooks/useSettings';
import { motion, AnimatePresence } from 'framer-motion';
import OptimizedImage from '@/components/ui/optimized-image';
import { useSiteSettings } from '@/lib/siteSettings';
import type { HeroSlide } from '@/types';

export default function HeroCarousel() {
  const { data: slides = [] } = useHeroSlides();
  const siteSettings = useSiteSettings();
  const overlay = siteSettings.heroOverlay || { enabled: true, blurLevel: 'sm', bgOpacity: 20 };
  const activeSlides = slides.filter((s: HeroSlide) => s.isActive);
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  // Preload first banner image for instant display
  useEffect(() => {
    if (activeSlides.length > 0 && activeSlides[0].image) {
      const link = document.querySelector('link[data-hero-preload]');
      if (!link) {
        const preload = document.createElement('link');
        preload.rel = 'preload';
        preload.as = 'image';
        preload.href = activeSlides[0].image;
        preload.setAttribute('data-hero-preload', 'true');
        document.head.appendChild(preload);
      }
    }
  }, [activeSlides]);

  const overlayClasses = useMemo(() => {
    if (!overlay.enabled) return '';
    const blurMap: Record<string, string> = { none: '', sm: 'backdrop-blur-sm', md: 'backdrop-blur-md', lg: 'backdrop-blur-lg', xl: 'backdrop-blur-xl' };
    const blur = blurMap[overlay.blurLevel] || 'backdrop-blur-sm';
    const opacityMap: Record<number, string> = { 0: 'bg-foreground/0', 5: 'bg-foreground/5', 10: 'bg-foreground/10', 15: 'bg-foreground/[0.15]', 20: 'bg-foreground/20', 25: 'bg-foreground/[0.25]', 30: 'bg-foreground/30', 35: 'bg-foreground/[0.35]', 40: 'bg-foreground/40', 45: 'bg-foreground/[0.45]', 50: 'bg-foreground/50' };
    const bg = opacityMap[overlay.bgOpacity] || 'bg-foreground/20';
    return `${bg} ${blur} rounded-2xl p-5 md:p-8`;
  }, [overlay.enabled, overlay.blurLevel, overlay.bgOpacity]);

  useEffect(() => {
    if (activeSlides.length > 0 && current >= activeSlides.length) setCurrent(0);
  }, [current, activeSlides.length]);

  const next = useCallback(() => {
    if (activeSlides.length <= 1) return;
    setCurrent(i => (i + 1) % activeSlides.length);
  }, [activeSlides.length]);

  const prev = useCallback(() => {
    if (activeSlides.length <= 1) return;
    setCurrent(i => (i - 1 + activeSlides.length) % activeSlides.length);
  }, [activeSlides.length]);

  useEffect(() => {
    if (paused || activeSlides.length <= 1) return;
    const timer = setInterval(next, 5000);
    return () => clearInterval(timer);
  }, [paused, next, activeSlides.length]);

  if (activeSlides.length === 0) {
    return (
      <section className="relative w-full overflow-hidden" aria-label="প্রমোশনাল ব্যানার">
        <div className="relative aspect-[4/3] sm:aspect-[2/1] md:aspect-[5/2] lg:aspect-[3/1] bg-secondary">
          <div className="absolute inset-0 bg-gradient-to-r from-foreground/70 to-foreground/10" />
          <div className="absolute inset-0 flex items-center">
            <div className="container">
              <div className="max-w-lg">
                <h2 className="text-xl md:text-4xl font-heading font-extrabold text-background mb-3 leading-tight">নতুন অফার আসছে</h2>
                <p className="text-xs md:text-lg text-background/75 mb-5">শপ থেকে সেরা পণ্য দেখে নিন।</p>
                <Link to="/shop" className="inline-flex items-center px-6 py-2.5 md:px-7 md:py-3 bg-primary text-primary-foreground font-semibold text-xs md:text-sm rounded-xl hover:bg-primary/90 transition-all duration-200 shadow-lg hover:shadow-xl">
                  শপে যান
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const slide = activeSlides[current];

  return (
    <section
      className="relative w-full overflow-hidden"
      aria-label="প্রমোশনাল ব্যানার"
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative aspect-[4/3] sm:aspect-[2/1] md:aspect-[5/2] lg:aspect-[3/1]">
        <AnimatePresence mode="wait">
          <motion.div
            key={current}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="absolute inset-0"
            role="group"
            aria-roledescription="slide"
            aria-label={`স্লাইড ${current + 1} / ${activeSlides.length}`}
          >
            <OptimizedImage
              src={slide.image}
              alt={slide.title || 'প্রমোশনাল ব্যানার'}
              widths={[640, 960, 1280, 1920]}
              priority={current === 0}
              loading={current === 0 ? 'eager' : 'lazy'}
              placeholder={false}
              className="w-full h-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 via-foreground/30 to-foreground/10 md:bg-gradient-to-r md:from-foreground/75 md:via-foreground/40 md:to-transparent" />
            <div className="absolute inset-0 flex items-center pb-0">
              <div className="container">
                <motion.div
                  initial={{ y: 25, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15, duration: 0.45 }}
                  className={`max-w-lg ${overlay.enabled ? overlayClasses : ''}`}
                >
                  {slide.title && (
                    <h2 className="text-xl md:text-4xl font-heading font-extrabold text-background mb-2 md:mb-3 leading-tight drop-shadow-md [text-shadow:_0_2px_8px_rgb(0_0_0_/_40%)]">
                      {slide.title}
                    </h2>
                  )}
                  {slide.subtitle && (
                    <p className="text-xs md:text-lg text-background/90 mb-4 md:mb-5 line-clamp-2 drop-shadow [text-shadow:_0_1px_4px_rgb(0_0_0_/_30%)]">
                      {slide.subtitle}
                    </p>
                  )}
                  {slide.ctaText && slide.ctaLink && (
                    <Link
                      to={slide.ctaLink}
                      className="inline-flex items-center px-6 py-2.5 md:px-7 md:py-3 bg-primary text-primary-foreground font-semibold text-xs md:text-sm rounded-xl hover:bg-primary/90 transition-all duration-200 shadow-lg hover:shadow-xl"
                    >
                      {slide.ctaText}
                    </Link>
                  )}
                </motion.div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Nav buttons */}
        <button
          onClick={prev}
          className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-xl bg-background/15 backdrop-blur-md hover:bg-background/30 hidden md:flex items-center justify-center transition-all duration-200"
          aria-label="আগের স্লাইড"
        >
          <ChevronLeft className="w-5 h-5 text-background" />
        </button>
        <button
          onClick={next}
          className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-xl bg-background/15 backdrop-blur-md hover:bg-background/30 hidden md:flex items-center justify-center transition-all duration-200"
          aria-label="পরের স্লাইড"
        >
          <ChevronRight className="w-5 h-5 text-background" />
        </button>

        {/* Dots */}
        <div className="absolute bottom-3 md:bottom-5 left-1/2 -translate-x-1/2 flex gap-2" role="tablist" aria-label="স্লাইড নেভিগেশন">
          {activeSlides.map((_: HeroSlide, i: number) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              role="tab"
              aria-selected={i === current}
              className={`rounded-full transition-all duration-300 ${
                i === current
                  ? 'bg-background w-7 h-2'
                  : 'bg-background/40 w-2 h-2 hover:bg-background/60'
              }`}
              aria-label={`স্লাইড ${i + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

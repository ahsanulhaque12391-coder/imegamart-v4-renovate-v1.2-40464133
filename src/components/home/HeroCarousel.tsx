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
    return `${bg} ${blur} rounded-3xl p-6 md:p-10`;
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
        <div className="relative aspect-[4/3] sm:aspect-[2/1] md:aspect-[5/2] lg:aspect-[2.8/1] bg-gradient-to-br from-secondary via-background to-secondary/50 gradient-mesh">
          <div className="absolute inset-0 bg-gradient-to-r from-foreground/60 via-foreground/20 to-transparent" />
          <div className="absolute inset-0 flex items-center">
            <div className="container">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="max-w-lg"
              >
                <h2 className="text-2xl md:text-5xl font-heading font-extrabold text-background mb-4 leading-[1.1] drop-shadow-lg">নতুন অফার আসছে</h2>
                <p className="text-sm md:text-lg text-background/80 mb-6 leading-relaxed">শপ থেকে সেরা পণ্য দেখে নিন।</p>
                <Link to="/shop" className="inline-flex items-center px-8 py-3 md:px-10 md:py-4 bg-primary text-primary-foreground font-semibold text-sm md:text-base rounded-2xl hover:bg-primary/90 transition-all duration-300 shadow-lg hover:shadow-xl btn-glow">
                  শপে যান
                </Link>
              </motion.div>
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
      <div className="relative aspect-[4/3] sm:aspect-[2/1] md:aspect-[5/2] lg:aspect-[2.8/1]">
        <AnimatePresence mode="wait">
          <motion.div
            key={current}
            initial={{ opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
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
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/75 via-foreground/25 to-foreground/5 md:bg-gradient-to-r md:from-foreground/70 md:via-foreground/30 md:to-transparent" />
            <div className="absolute inset-0 flex items-center pb-0">
              <div className="container">
                <motion.div
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2, duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
                  className={`max-w-lg ${overlay.enabled ? overlayClasses : ''}`}
                >
                  {slide.title && (
                    <h2 className="text-2xl md:text-5xl font-heading font-extrabold text-background mb-3 md:mb-4 leading-[1.1] drop-shadow-lg [text-shadow:_0_2px_12px_rgb(0_0_0_/_35%)]">
                      {slide.title}
                    </h2>
                  )}
                  {slide.subtitle && (
                    <p className="text-sm md:text-lg text-background/90 mb-5 md:mb-7 line-clamp-2 drop-shadow leading-relaxed [text-shadow:_0_1px_6px_rgb(0_0_0_/_25%)]">
                      {slide.subtitle}
                    </p>
                  )}
                  {slide.ctaText && slide.ctaLink && (
                    <Link
                      to={slide.ctaLink}
                      className="inline-flex items-center px-8 py-3 md:px-10 md:py-4 bg-primary text-primary-foreground font-semibold text-sm md:text-base rounded-2xl hover:bg-primary/90 transition-all duration-300 shadow-lg hover:shadow-xl btn-glow"
                    >
                      {slide.ctaText}
                    </Link>
                  )}
                </motion.div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Nav buttons — premium glass style */}
        <button
          onClick={prev}
          className="absolute left-5 top-1/2 -translate-y-1/2 w-12 h-12 rounded-2xl bg-background/10 backdrop-blur-xl hover:bg-background/25 hidden md:flex items-center justify-center transition-all duration-300 border border-background/10"
          aria-label="আগের স্লাইড"
        >
          <ChevronLeft className="w-5 h-5 text-background" />
        </button>
        <button
          onClick={next}
          className="absolute right-5 top-1/2 -translate-y-1/2 w-12 h-12 rounded-2xl bg-background/10 backdrop-blur-xl hover:bg-background/25 hidden md:flex items-center justify-center transition-all duration-300 border border-background/10"
          aria-label="পরের স্লাইড"
        >
          <ChevronRight className="w-5 h-5 text-background" />
        </button>

        {/* Dots — pill style */}
        <div className="absolute bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 flex gap-2" role="tablist" aria-label="স্লাইড নেভিগেশন">
          {activeSlides.map((_: HeroSlide, i: number) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              role="tab"
              aria-selected={i === current}
              className={`rounded-full transition-all duration-500 ${
                i === current
                  ? 'bg-background w-8 h-2'
                  : 'bg-background/30 w-2 h-2 hover:bg-background/60'
              }`}
              aria-label={`স্লাইড ${i + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

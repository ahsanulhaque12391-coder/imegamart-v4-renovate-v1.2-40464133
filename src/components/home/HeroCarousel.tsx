import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { siteContent } from '@/data/mockData';
import { motion, AnimatePresence } from 'framer-motion';
import OptimizedImage from '@/components/ui/optimized-image';

export default function HeroCarousel() {
  const slides = siteContent.heroSlides.filter(s => s.isActive);
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length > 0 && current >= slides.length) {
      setCurrent(0);
    }
  }, [current, slides.length]);

  const next = useCallback(() => {
    if (slides.length <= 1) return;
    setCurrent(i => (i + 1) % slides.length);
  }, [slides.length]);

  const prev = useCallback(() => {
    if (slides.length <= 1) return;
    setCurrent(i => (i - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = setInterval(next, 5000);
    return () => clearInterval(timer);
  }, [paused, next, slides.length]);

  if (slides.length === 0) {
    return (
      <section className="relative w-full overflow-hidden">
        <div className="relative aspect-[5/3] md:aspect-[21/8] bg-secondary">
          <div className="absolute inset-0 bg-gradient-to-r from-foreground/65 to-foreground/20" />
          <div className="absolute inset-0 flex items-center">
            <div className="container">
              <div className="max-w-lg">
                <h2 className="text-xl md:text-4xl font-heading font-extrabold text-background mb-2 leading-tight">
                  নতুন অফার আসছে
                </h2>
                <p className="text-xs md:text-lg text-background/80 mb-4">
                  হোমপেজ স্লাইড আপডেট হচ্ছে — এর মধ্যে শপ থেকে সেরা পণ্য দেখে নিন।
                </p>
                <Link
                  to="/shop"
                  className="inline-flex items-center px-5 py-2 md:px-6 md:py-2.5 bg-primary text-primary-foreground font-semibold text-xs md:text-sm rounded-lg hover:bg-primary/90 transition-colors shadow-lg"
                >
                  শপে যান
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const slide = slides[current];

  return (
    <section className="relative w-full overflow-hidden" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {/* Mobile: taller hero for impact, Desktop: cinematic */}
      <div className="relative aspect-[5/3] md:aspect-[21/8]">
        <AnimatePresence mode="wait">
          <motion.div
            key={current}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="absolute inset-0"
          >
            <OptimizedImage src={slide.image} alt={slide.title || 'Hero'} widths={[640, 960, 1280, 1920]} loading={current === 0 ? 'eager' : 'lazy'} placeholder={false} className="w-full h-full" />
            {/* Gradient overlay - bottom-heavy on mobile for text readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-foreground/20 to-transparent md:bg-gradient-to-r md:from-foreground/60 md:to-transparent" />
            
            <div className="absolute inset-0 flex items-end md:items-center pb-12 md:pb-0">
              <div className="container">
                <motion.div
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2, duration: 0.5 }}
                  className="max-w-lg"
                >
                  {slide.title && (
                    <h2 className="text-xl md:text-4xl font-heading font-extrabold text-background mb-1.5 md:mb-2 leading-tight">
                      {slide.title}
                    </h2>
                  )}
                  {slide.subtitle && (
                    <p className="text-xs md:text-lg text-background/80 mb-3 md:mb-4 line-clamp-2">
                      {slide.subtitle}
                    </p>
                  )}
                  {slide.ctaText && slide.ctaLink && (
                    <Link
                      to={slide.ctaLink}
                      className="inline-flex items-center px-5 py-2 md:px-6 md:py-2.5 bg-primary text-primary-foreground font-semibold text-xs md:text-sm rounded-lg hover:bg-primary/90 transition-colors shadow-lg"
                    >
                      {slide.ctaText}
                    </Link>
                  )}
                </motion.div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Arrows - hidden on mobile, visible on desktop */}
        <button onClick={prev} className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/20 backdrop-blur-sm hover:bg-background/40 hidden md:flex items-center justify-center transition-colors" aria-label="Previous">
          <ChevronLeft className="w-5 h-5 text-background" />
        </button>
        <button onClick={next} className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/20 backdrop-blur-sm hover:bg-background/40 hidden md:flex items-center justify-center transition-colors" aria-label="Next">
          <ChevronRight className="w-5 h-5 text-background" />
        </button>

        {/* Dots - bottom center */}
        <div className="absolute bottom-3 md:bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`h-1.5 rounded-full transition-all duration-300 ${i === current ? 'bg-background w-6' : 'bg-background/40 w-1.5'}`}
              aria-label={`Slide ${i + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

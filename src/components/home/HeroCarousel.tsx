import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { siteContent } from '@/data/mockData';
import { motion, AnimatePresence } from 'framer-motion';

export default function HeroCarousel() {
  const slides = siteContent.heroSlides.filter(s => s.isActive);
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  const next = useCallback(() => setCurrent(i => (i + 1) % slides.length), [slides.length]);
  const prev = useCallback(() => setCurrent(i => (i - 1 + slides.length) % slides.length), [slides.length]);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(next, 5000);
    return () => clearInterval(timer);
  }, [paused, next]);

  const slide = slides[current];

  return (
    <section className="relative w-full overflow-hidden bg-secondary" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="relative aspect-[21/9] md:aspect-[3/1]">
        <AnimatePresence mode="wait">
          <motion.div key={current} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="absolute inset-0">
            <img src={slide.image} alt={slide.title || 'Hero'} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-foreground/60 to-transparent" />
            <div className="absolute inset-0 flex items-center">
              <div className="container">
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="max-w-lg">
                  {slide.title && <h2 className="text-2xl md:text-4xl font-heading font-extrabold text-background mb-2">{slide.title}</h2>}
                  {slide.subtitle && <p className="text-sm md:text-lg text-background/80 mb-4">{slide.subtitle}</p>}
                  {slide.ctaText && slide.ctaLink && (
                    <Link to={slide.ctaLink} className="inline-flex items-center px-6 py-2.5 bg-primary text-primary-foreground font-semibold text-sm rounded-lg hover:bg-primary/90 transition-colors">
                      {slide.ctaText}
                    </Link>
                  )}
                </motion.div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Arrows */}
        <button onClick={prev} className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-background/30 hover:bg-background/50 flex items-center justify-center transition-colors" aria-label="Previous">
          <ChevronLeft className="w-5 h-5 text-background" />
        </button>
        <button onClick={next} className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-background/30 hover:bg-background/50 flex items-center justify-center transition-colors" aria-label="Next">
          <ChevronRight className="w-5 h-5 text-background" />
        </button>

        {/* Dots */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
          {slides.map((_, i) => (
            <button key={i} onClick={() => setCurrent(i)} className={`w-2 h-2 rounded-full transition-all ${i === current ? 'bg-background w-5' : 'bg-background/50'}`} aria-label={`Slide ${i + 1}`} />
          ))}
        </div>
      </div>
    </section>
  );
}

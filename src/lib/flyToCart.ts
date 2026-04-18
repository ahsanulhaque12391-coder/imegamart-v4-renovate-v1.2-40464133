/**
 * Fly-to-cart animation helper.
 *
 * Pure DOM, zero React re-renders. Clones an image (or generates a placeholder
 * dot), animates it along a curved path from `origin` to the cart icon in the
 * header using GPU-friendly `transform` only (no top/left, no layout reflow).
 *
 * Cart icon is located via `[data-cart-target]`. On arrival we dispatch a
 * `cart:bump` window event so the icon can briefly bounce/glow.
 *
 * Safe to call multiple times in quick succession — each fly is independent.
 * Respects `prefers-reduced-motion` (skips animation entirely, just bumps cart).
 */

const FLY_CLASS = 'fly-to-cart-clone';
const DURATION = 750; // ms
let activeCount = 0;
const MAX_CONCURRENT = 4; // throttle spam (e.g. mashing the button)

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function bumpCart() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('cart:bump'));
}

interface FlyOptions {
  /** Element the user clicked (button or card). Used to compute origin. */
  origin: HTMLElement | null;
  /** Optional image URL. If absent, a colored dot is used. */
  imageUrl?: string;
  /** Element to clone (e.g. product image). Takes precedence over imageUrl. */
  imageEl?: HTMLImageElement | null;
}

export function flyToCart({ origin, imageUrl, imageEl }: FlyOptions): void {
  if (typeof document === 'undefined') return;

  // Always bump the cart icon, even if we skip the flight.
  if (prefersReducedMotion() || activeCount >= MAX_CONCURRENT) {
    bumpCart();
    return;
  }

  const target = document.querySelector<HTMLElement>('[data-cart-target]');
  if (!target || !origin) {
    bumpCart();
    return;
  }

  // Resolve a usable image source.
  let src = imageUrl;
  if (!src && imageEl?.currentSrc) src = imageEl.currentSrc;
  if (!src && imageEl?.src) src = imageEl.src;

  // Compute geometry in viewport coords.
  const originRect = (imageEl ?? origin).getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();

  // Bail if either is offscreen / zero-size.
  if (originRect.width === 0 || targetRect.width === 0) {
    bumpCart();
    return;
  }

  const startX = originRect.left + originRect.width / 2;
  const startY = originRect.top + originRect.height / 2;
  const endX = targetRect.left + targetRect.width / 2;
  const endY = targetRect.top + targetRect.height / 2;

  // Build the flying clone.
  const size = Math.max(40, Math.min(72, Math.min(originRect.width, originRect.height) * 0.6));
  const clone = document.createElement('div');
  clone.className = FLY_CLASS;
  clone.setAttribute('aria-hidden', 'true');
  clone.style.cssText = [
    'position:fixed',
    'pointer-events:none',
    'z-index:9999',
    `left:${startX - size / 2}px`,
    `top:${startY - size / 2}px`,
    `width:${size}px`,
    `height:${size}px`,
    'border-radius:9999px',
    'overflow:hidden',
    'background:hsl(var(--primary))',
    'box-shadow:0 12px 28px -8px hsl(0 0% 0% / 0.35), 0 4px 10px -2px hsl(0 0% 0% / 0.2)',
    'will-change:transform,opacity',
    'transform:translate3d(0,0,0) scale(1)',
    'opacity:1',
    'transition:none',
  ].join(';');

  if (src) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
    img.decoding = 'async';
    clone.appendChild(img);
  }

  document.body.appendChild(clone);
  activeCount++;

  // Curved motion: lift up first (apex), then drop into cart.
  // We sample the cubic-bezier-ish curve in JS so we can pause/cleanup safely.
  const dx = endX - startX;
  const dy = endY - startY;
  // Apex: pull upward proportional to horizontal distance for a natural arc.
  const apexLift = Math.max(80, Math.abs(dx) * 0.35);

  const start = performance.now();
  let raf = 0;

  const ease = (t: number) => 1 - Math.pow(1 - t, 3); // easeOutCubic

  const tick = (now: number) => {
    const elapsed = now - start;
    const t = Math.min(1, elapsed / DURATION);
    const e = ease(t);

    // Quadratic Bezier: P(t) = (1-t)^2 P0 + 2(1-t)t P1 + t^2 P2
    // P0 = (0,0), P2 = (dx, dy), P1 = (dx/2, -apexLift)
    const x = 2 * (1 - e) * e * (dx / 2) + e * e * dx;
    const y = 2 * (1 - e) * e * -apexLift + e * e * dy;

    const scale = 1 - 0.55 * e; // shrink toward 0.45
    const opacity = t < 0.85 ? 1 : 1 - (t - 0.85) / 0.15;

    clone.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
    clone.style.opacity = String(opacity);

    if (t < 1) {
      raf = requestAnimationFrame(tick);
    } else {
      cleanup();
      bumpCart();
    }
  };

  const cleanup = () => {
    if (raf) cancelAnimationFrame(raf);
    if (clone.parentNode) clone.parentNode.removeChild(clone);
    activeCount = Math.max(0, activeCount - 1);
  };

  raf = requestAnimationFrame(tick);

  // Safety net: if tab is hidden mid-flight, never leak the node.
  setTimeout(() => {
    if (clone.parentNode) cleanup();
  }, DURATION + 500);
}

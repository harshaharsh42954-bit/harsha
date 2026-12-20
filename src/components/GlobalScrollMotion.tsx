import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface GlobalScrollMotionProps {
  pageKey: string;
}

/**
 * Applies gentle GSAP ScrollTrigger float-in animations to below-the-fold
 * sections and cards across every page of the website while keeping
 * above-the-fold content immediately legible and respecting reduced motion.
 */
export function GlobalScrollMotion({ pageKey }: GlobalScrollMotionProps) {
  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      let ctx: gsap.Context | null = null;
      const timer = window.setTimeout(() => {
        const main = document.querySelector('main');
        if (!main) return;

        ctx = gsap.context(() => {
          const candidates = Array.from(
            main.querySelectorAll<HTMLElement>('section, article, footer')
          ).filter((el) => {
            if (el.dataset.scrollMotion === 'off') return false;
            // Skip elements already driven by an explicit ScrollFloat component
            if (el.classList.contains('scroll-float') || el.closest('.scroll-float')) return false;
            // Avoid double-animating nested section/article children inside an animated section
            const rect = el.getBoundingClientRect();
            return rect.top >= window.innerHeight * 0.88 && rect.height >= 40;
          });

          const uniqueRoots = candidates.filter(
            (el) => !candidates.some((other) => other !== el && other.contains(el))
          );

          uniqueRoots.forEach((el) => {
            gsap.fromTo(
              el,
              { opacity: 0, y: 26, scale: 0.988, willChange: 'opacity, transform' },
              {
                opacity: 1,
                y: 0,
                scale: 1,
                duration: 0.65,
                ease: 'power3.out',
                clearProps: 'willChange,transform',
                scrollTrigger: {
                  trigger: el,
                  start: 'top bottom-=32px',
                  end: 'top center+=20%',
                  toggleActions: 'play none none none',
                  once: true,
                },
              }
            );
          });

          ScrollTrigger.refresh();
        }, main);
      }, 120);

      return () => {
        window.clearTimeout(timer);
        ctx?.revert();
      };
    });

    return () => {
      mm.revert();
    };
  }, [pageKey]);

  return null;
}

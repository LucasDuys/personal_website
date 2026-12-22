import { useEffect, useRef, type RefObject } from 'react';

/**
 * The clock every pinned scene shares: how many screens the visitor has
 * scrolled past the top of the section, and where the pointer leans.
 *
 * Scroll and the pointer are the only things that ask for a frame, and only
 * while the section is near the screen. With reduced motion nothing runs and
 * the stylesheet's own finished layout stands.
 */
export type Lean = { x: number; y: number };

export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Progress through a window of the scroll, arriving softly. */
export const span = (a: number, b: number, s: number) => {
  const t = clamp01((s - a) / (b - a));
  return 1 - (1 - t) ** 3;
};
/** The same, leaving softly as well: for things that travel and stop. */
export const glide = (a: number, b: number, s: number) => {
  const t = clamp01((s - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function useStage(section: RefObject<HTMLElement | null>, draw: (s: number, lean: Lean) => void) {
  const latest = useRef(draw);
  useEffect(() => { latest.current = draw; });

  useEffect(() => {
    const node = section.current;
    if (!node || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    node.setAttribute('data-live', '');
    const lean = { x: 0, y: 0 };
    const aim = { x: 0, y: 0 };
    let raf = 0;

    const frame = () => {
      raf = 0;
      const box = node.getBoundingClientRect();
      if (box.top > innerHeight * 1.2 || box.bottom < -innerHeight * 0.2) return;
      lean.x += (aim.x - lean.x) * 0.09;
      lean.y += (aim.y - lean.y) * 0.09;
      latest.current(-box.top / innerHeight, lean);
      if (Math.abs(aim.x - lean.x) + Math.abs(aim.y - lean.y) > 0.002) ask();
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const point = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      aim.x = (event.clientX / innerWidth) * 2 - 1;
      aim.y = (event.clientY / innerHeight) * 2 - 1;
      ask();
    };

    /* A far-off section still needs its first pose, before it is ever seen. */
    latest.current(-node.getBoundingClientRect().top / innerHeight, lean);
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask, { passive: true });
    addEventListener('pointermove', point, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('scroll', ask);
      removeEventListener('resize', ask);
      removeEventListener('pointermove', point);
      node.removeAttribute('data-live');
    };
  }, [section]);
}

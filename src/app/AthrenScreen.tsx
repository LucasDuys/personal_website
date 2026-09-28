'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ScreenDust } from '@/lib/screen-dust';

/**
 * athren.nl, live, on a screen that forms from the film's dust.
 *
 * One passive scroll listener, coalesced to a frame, turns the screen's
 * position into one progress value: the dust falls onto the frame, the four
 * edges draw from the top down, and a line of light opens the glass over the
 * live site. Every value is a CSS custom property whose default is the
 * finished screen, so reduced motion, no JavaScript and a failed WebGL context
 * all get the complete, working screen with nothing to wait for.
 *
 * The site is behind a shield until the visitor clicks it, since a live page
 * under the pointer would otherwise take the wheel and scroll athren.nl
 * instead of this page. The shield comes back once the screen leaves view.
 * The page links load into the frame by name, which works without JavaScript;
 * with it they replace the frame's page, so Back still leaves this site.
 */

const PAGES = [
  { label: 'Home', href: 'https://athren.nl/' },
  { label: 'Product film', href: 'https://athren.nl/#product' },
  { label: 'How it works', href: 'https://athren.nl/how-it-works' },
  { label: 'Deutsch', href: 'https://athren.nl/de' },
  { label: 'Nederlands', href: 'https://athren.nl/nl' },
] as const;

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const arrive = (t: number) => 1 - (1 - t) ** 3;
const span = (a: number, b: number, p: number) => arrive(clamp01((p - a) / (b - a)));

export default function AthrenScreen() {
  const screen = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [page, setPage] = useState(0);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const node = screen.current;
    if (!node || !canvas.current) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let dust: ScreenDust | null = null;
    try {
      dust = new ScreenDust(canvas.current, node);
    } catch {
      // No WebGL: the edges and the line of light form the screen alone.
    }

    let raf = 0;
    const read = () => {
      raf = 0;
      /* 0 as the screen's top enters the viewport, 1 once it nears the top. */
      const p = clamp01((innerHeight - node.getBoundingClientRect().top) / (innerHeight * 0.86));
      /* The line runs at the speed of the scroll, as a scanner's would. */
      const wipe = clamp01((p - 0.52) / 0.42);
      node.style.setProperty('--edge-top', String(span(0.28, 0.5, p)));
      node.style.setProperty('--edge-side', String(span(0.38, 0.62, p)));
      node.style.setProperty('--edge-foot', String(span(0.56, 0.74, p)));
      node.style.setProperty('--wipe', String(wipe));
      node.style.setProperty('--scan', String(wipe > 0.002 && wipe < 0.998 ? 1 : 0));
      dust?.set(p, wipe);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
      dust?.destroy();
    };
  }, []);

  useEffect(() => {
    const node = screen.current;
    if (!live || !node) return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setLive(false);
    });
    io.observe(node);
    return () => io.disconnect();
  }, [live]);

  const use = () => {
    setLive(true);
    frame.current?.focus();
  };

  const open = (i: number) => (event: MouseEvent<HTMLAnchorElement>) => {
    const win = frame.current?.contentWindow;
    if (!win) return;
    event.preventDefault();
    setPage(i);
    win.location.replace(PAGES[i].href);
  };

  return (
    <figure className="athren-screen">
      <div ref={screen} className="screen" data-live={live || undefined}>
        <div className="screen-glass">
          <p className="screen-loading" aria-hidden="true">Loading athren.nl</p>
          <iframe
            ref={frame}
            name="athren-live"
            src={PAGES[0].href}
            title="athren.nl, live"
            loading="lazy"
          />
        </div>
        <span className="screen-scan" aria-hidden="true" />
        <span className="screen-edge screen-edge-top" aria-hidden="true" />
        <span className="screen-edge screen-edge-left" aria-hidden="true" />
        <span className="screen-edge screen-edge-right" aria-hidden="true" />
        <span className="screen-edge screen-edge-foot-left" aria-hidden="true" />
        <span className="screen-edge screen-edge-foot-right" aria-hidden="true" />
        <canvas ref={canvas} className="screen-dust" aria-hidden="true" />
        <button type="button" className="screen-shield" onClick={use}>
          <span className="sr-only">Use the live athren.nl inside this page</span>
        </button>
      </div>

      <figcaption className="screen-bar">
        <p className="screen-hint" aria-live="polite">
          {live ? 'Live. Scrolling over it now moves athren.nl.' : 'Live. Click the screen to use it.'}
        </p>
        <nav className="screen-pages" aria-label="Pages of athren.nl">
          {PAGES.map((p, i) => (
            <a
              key={p.href}
              href={p.href}
              target="athren-live"
              aria-current={page === i ? 'page' : undefined}
              onClick={open(i)}
            >
              {p.label}
            </a>
          ))}
        </nav>
        <a className="screen-open" href="https://athren.nl">
          Open athren.nl <span aria-hidden="true">↗</span>
        </a>
      </figcaption>
    </figure>
  );
}

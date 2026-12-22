'use client';

import { useEffect, useRef } from 'react';
import { clamp01, glide, span, useStage } from '@/lib/stage';
import { TurnScene } from '@/lib/turn';

/**
 * On stage, then from behind: one shot between two photographs.
 *
 * The scene in lib/turn.ts draws it. This gives it the scroll, and keeps the
 * words where they belong: the line from the talk under the talk, and what may
 * be said about now printed on the sweater. The stylesheet holds both pictures
 * finished, one under the other, for anyone who gets no scene.
 */
export default function Turn() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const line = useRef<HTMLParagraphElement>(null);
  const print = useRef<HTMLHeadingElement>(null);
  const scene = useRef<TurnScene | null>(null);
  const said = useRef(0);

  useEffect(() => {
    const node = section.current;
    if (!node || !canvas.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try {
      scene.current = new TurnScene(canvas.current, () => node.setAttribute('data-drawn', ''));
    } catch {
      node.removeAttribute('data-live');
      return;
    }
    scene.current.onframe = () => {
      const box = scene.current?.figure();
      const words = print.current;
      if (!box || !words) return;
      words.style.width = `${box.w * 0.56}px`;
      words.style.fontSize = `${Math.min(box.w * 0.092, 60)}px`;
      words.style.transform = `translate3d(${box.x + box.w * 0.225}px, ${box.y + box.h * 0.47 + (1 - said.current) * 16}px, 0)`;
      words.style.opacity = String(said.current);
    };
    return () => {
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);

  useStage(section, (s, lean) => {
    section.current?.setAttribute('data-at', s < 0.75 ? 'talk' : s > 1.3 ? 'stealth' : '');
    said.current = span(2.42, 2.66, s);
    scene.current?.set({
      in: clamp01((s + 0.75) / 0.72),
      ab: clamp01((s - 0.42) / 1.0),
      bw: clamp01((s - 1.62) / 0.92),
      push: 0.02 + 0.1 * glide(-0.8, 0.9, s) * (1 - glide(0.9, 1.35, s)) + 0.11 * glide(1.2, 3.1, s),
      leanX: lean.x,
      leanY: -lean.y,
    });
    if (line.current) {
      const on = span(-0.1, 0.1, s) * (1 - glide(0.4, 0.56, s));
      line.current.style.opacity = String(on);
      line.current.style.transform = `translate3d(0, ${(1 - on) * 14}px, 0)`;
    }
  });

  return (
    <section className="turn" id="now" ref={section} aria-labelledby="now-title">
      <div className="turn-stage">
        <canvas ref={canvas} aria-hidden="true" />
        <figure className="turn-still talk">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/me/talk.webp"
            alt="Lucas on stage with a microphone, in front of two screens that read: two mistakes to avoid"
            width={2216}
            height={1416}
            loading="lazy"
          />
        </figure>
        <p ref={line} className="turn-line frame">
          <span>Two mistakes to avoid: brute-forcing until it works, and taking in all the feedback.</span>
        </p>
        <div className="turn-still stealth">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/me/back-dark.webp" alt="" width={1102} height={713} loading="lazy" />
          <b aria-hidden="true">STEALTH</b>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="stealth-figure"
            src="/images/me/back-lucas.webp"
            alt="Lucas from behind, in a black sweater, watching a speaker in front of a full room"
            width={849}
            height={1056}
            loading="lazy"
          />
        </div>
        <h2 ref={print} className="turn-print" id="now-title">Building in stealth right now.</h2>
      </div>
    </section>
  );
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RecallDust } from '@/lib/recall-dust';
import { clamp01, glide, mix, span, useStage } from '@/lib/stage';

/**
 * Recall, shown on the visitor instead of told to them.
 *
 * Act one: the moments of this very page they scrolled past come back as a
 * stack in depth, each with the real time since they saw it. Act two: a prompt
 * mentions one of them and it leaves the stack and attaches itself. Act three:
 * the dust forms one key, and pressing it, or the Option key under their own
 * hand, writes the reply. Nothing is stored or sent: the times live in this
 * component and go with the page.
 */

/** The page's own moments, latest first. The second is the one that gets mentioned. */
const MOMENTS = [
  { id: 'stealth', name: 'Stealth' },
  { id: 'talk', name: 'On stage' },
  { id: 'cap2', name: 'Cape.io' },
  { id: 'cap1', name: 'TU/e Contest' },
  { id: 'cap0', name: 'Antler' },
  { id: 'title', name: 'Opening' },
] as const;
const PICKED = 1;

const ASK = ['make my next slide feel like ', 'that talk photo i just saw'] as const;

const SCREENS = [
  { app: 'Chat', from: 'Sam', says: 'are you free to talk this week?', reply: 'yeah, pick a time below' },
  {
    app: 'Mail',
    from: 'Noa',
    says: 'Could we schedule an interview?',
    reply: 'Dear Noa,\nGladly. There is a calendar at the end of this page.\nKind regards, Lucas',
  },
  { app: 'Comment', from: 'Ines', says: 'who writes your replies?', reply: 'honestly? one key' },
] as const;

const ago = (then: number | undefined, now: number) => {
  if (!then) return 'earlier';
  const seconds = Math.max(1, Math.round((now - then) / 1000));
  return seconds < 60 ? `seen ${seconds} s ago` : `seen ${Math.round(seconds / 60)} min ago`;
};

export default function Recall() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const notch = useRef<HTMLDivElement>(null);
  const acts = useRef<(HTMLDivElement | null)[]>([]);
  const cards = useRef<(HTMLElement | null)[]>([]);
  const times = useRef<(HTMLElement | null)[]>([]);
  const prompt = useRef<HTMLDivElement>(null);
  const typed = useRef<(HTMLSpanElement | null)[]>([]);
  const tabs = useRef<HTMLSpanElement>(null);
  const chip = useRef<HTMLParagraphElement>(null);
  const desk = useRef<HTMLDivElement>(null);
  const key = useRef<HTMLButtonElement>(null);
  const dust = useRef<RecallDust | null>(null);
  const seen = useRef<Partial<Record<(typeof MOMENTS)[number]['id'], number>>>({});
  const ready = useRef(false); // the key is on stage
  const presses = useRef(0);
  const [turn, setTurn] = useState(0); // 0: nobody has pressed yet

  const press = useCallback(() => {
    presses.current += 1;
    setTurn(presses.current);
    dust.current?.press();
    key.current?.setAttribute('data-down', '');
    notch.current?.setAttribute('data-happy', '');
  }, []);
  const release = useCallback(() => key.current?.removeAttribute('data-down'), []);

  useEffect(() => {
    if (!turn) return;
    const calm = setTimeout(() => notch.current?.removeAttribute('data-happy'), 1600);
    return () => clearTimeout(calm);
  }, [turn]);

  /* The dust, and the visitor's own Option key while the drawn one is up. */
  useEffect(() => {
    if (!canvas.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try {
      dust.current = new RecallDust(canvas.current);
    } catch {
      // No WebGL: the scene plays without its dust.
    }
    const down = (event: KeyboardEvent) => {
      if (event.key !== 'Alt' || event.repeat || !ready.current) return;
      event.preventDefault();
      press();
    };
    const up = (event: KeyboardEvent) => {
      if (event.key !== 'Alt' || !ready.current) return;
      event.preventDefault();
      release();
    };
    addEventListener('keydown', down);
    addEventListener('keyup', up);
    addEventListener('blur', release);
    return () => {
      removeEventListener('keydown', down);
      removeEventListener('keyup', up);
      removeEventListener('blur', release);
      dust.current?.destroy();
      dust.current = null;
    };
  }, [press, release]);

  /* What the visitor has looked at so far, and when. */
  useEffect(() => {
    const film = document.querySelector<HTMLElement>('.film-stage');
    const turn = document.querySelector<HTMLElement>('.turn');
    const inView = (node: HTMLElement | null) => {
      if (!node) return false;
      const box = node.getBoundingClientRect();
      return box.top < innerHeight * 0.5 && box.bottom > innerHeight * 0.5;
    };
    const look = () => {
      const now = Date.now();
      if (inView(film)) {
        const p = Number(film?.dataset.progress ?? 0);
        if (p < 0.12) seen.current.title = now;
        else if (p > 0.3 && p < 0.46) seen.current.cap0 = now;
        else if (p > 0.54 && p < 0.7) seen.current.cap1 = now;
        else if (p > 0.78) seen.current.cap2 = now;
      }
      if (inView(turn)) {
        const at = turn?.dataset.at;
        if (at === 'talk' || at === 'stealth') seen.current[at] = now;
      }
    };
    look();
    addEventListener('scroll', look, { passive: true });
    return () => removeEventListener('scroll', look);
  }, []);

  useStage(section, (s, lean) => {
    const W = innerWidth;
    const H = innerHeight;
    const narrow = W < 880;
    const act = (i: number, from: number, to: number) => {
      const node = acts.current[i];
      if (!node) return;
      const on = span(from, from + 0.22, s);
      const off = to ? glide(to, to + 0.16, s) : 0;
      node.style.opacity = String(on * (1 - off));
      node.style.transform = `translate3d(0, ${(1 - on) * 34 - off * 26}px, 0)`;
      node.style.visibility = on * (1 - off) < 0.02 ? 'hidden' : 'visible';
    };
    act(0, -0.42, 0.72);
    act(1, 0.94, 2.02);
    act(2, 2.24, 0);

    /* Acts one and two: the stack. */
    const cx = narrow ? 0 : W * 0.17;
    const cy = narrow ? H * 0.12 : -H * 0.02;
    const pull = glide(1.42, 1.72, s);
    const dock = glide(1.82, 2.02, s);
    const leave = glide(2.04, 2.22, s);
    const now = Date.now();
    MOMENTS.forEach((moment, i) => {
      const card = cards.current[i];
      const time = times.current[i];
      if (!card || !time) return;
      const born = -0.36 + (MOMENTS.length - 1 - i) * 0.1;
      const come = span(born, born + 0.5, s);
      const deep = i + Math.max(0, s) * 0.35;
      let x = cx + (narrow ? deep * W * 0.035 : deep * W * 0.045) + (1 - come) * -W * 0.55;
      let y = cy - deep * H * (narrow ? 0.045 : 0.062) + (1 - come) * H * 0.4 + H * 0.06;
      let z = -deep * 210 + (1 - come) * 700;
      let ry = (narrow ? -12 : -26) + (1 - come) * 40 + lean.x * 5;
      let rx = 5 - lean.y * 4;
      let size = 1;
      let show = come * clamp01(1.1 - i * 0.1);
      if (i === PICKED) {
        x = mix(x, narrow ? 0 : W * 0.15, pull);
        y = mix(y, narrow ? H * 0.02 : -H * 0.08, pull);
        z = mix(z, 60, pull);
        ry = mix(ry, lean.x * 3, pull);
        rx = mix(rx, -lean.y * 2, pull);
        const goal = chip.current?.getBoundingClientRect();
        const stage = card.parentElement?.getBoundingClientRect();
        if (dock > 0 && goal && stage) {
          x = mix(x, goal.left + goal.width * 0.5 - stage.left - W / 2, dock);
          y = mix(y, goal.top + goal.height * 0.5 - stage.top - H / 2, dock);
          z = mix(z, 0, dock);
          size = mix(1, 0.1, dock);
        }
        show = mix(show, 1, pull) * (1 - glide(1.95, 2.03, s));
      } else {
        z -= pull * 520;
        show *= mix(1, 0.22, pull) * (1 - leave);
      }
      card.style.transform = `translate3d(-50%, -50%, 0) translate3d(${x}px, ${y}px, ${z}px) rotateY(${ry}deg) rotateX(${rx}deg) scale(${size})`;
      card.style.opacity = String(show);
      card.style.visibility = show < 0.01 ? 'hidden' : 'visible';
      card.toggleAttribute('data-picked', i === PICKED && pull > 0.4);
      const label = ago(seen.current[moment.id], now);
      if (time.textContent !== label) time.textContent = label;
    });

    /* The prompt writes itself at the speed of the scroll. */
    if (prompt.current) {
      const up = span(0.96, 1.16, s);
      const away = glide(2.1, 2.24, s);
      prompt.current.style.opacity = String(up * (1 - away));
      prompt.current.style.transform = `translate3d(0, ${(1 - up) * 90 + away * 40}px, 0)`;
      prompt.current.style.visibility = up * (1 - away) < 0.02 ? 'hidden' : 'visible';
      const total = ASK[0].length + ASK[1].length;
      const count = Math.round(clamp01((s - 1.08) / 0.32) * total);
      const parts = [ASK[0].slice(0, count), ASK[1].slice(0, Math.max(0, count - ASK[0].length))];
      parts.forEach((part, i) => {
        const node = typed.current[i];
        if (node && node.textContent !== part) node.textContent = part;
      });
      typed.current[1]?.toggleAttribute('data-found', count === total);
      if (tabs.current) {
        tabs.current.style.opacity = String(span(1.6, 1.7, s) * (1 - glide(1.94, 2, s)));
        tabs.current.toggleAttribute('data-first', s > 1.74 && s < 1.79);
        tabs.current.toggleAttribute('data-second', s > 1.8 && s < 1.86);
      }
      if (chip.current) chip.current.style.opacity = String(glide(1.96, 2.02, s));
    }

    /* Doug drops out of the notch once there is something to find. */
    if (notch.current) {
      const drop = span(1.36, 1.5, s);
      notch.current.style.transform = `translate3d(-50%, ${(drop - 1) * 110}%, 0)`;
      notch.current.dataset.look = lean.x < -0.3 ? 'left' : lean.x > 0.3 ? 'right' : 'ahead';
    }

    /* Act three: the key. */
    const form = clamp01((s - 2.06) / 0.5);
    const solid = span(2.44, 2.62, s);
    if (desk.current && key.current) {
      desk.current.style.opacity = String(solid);
      desk.current.style.visibility = solid < 0.02 ? 'hidden' : 'visible';
      desk.current.style.setProperty('--turn', `${lean.x * 7}deg`);
      desk.current.style.setProperty('--tip', `${-lean.y * 5}deg`);
      desk.current.style.setProperty('--rise', `${(1 - solid) * 60}px`);
      ready.current = solid > 0.6 && s < 4;
      const face = key.current.getBoundingClientRect();
      const stage = canvas.current?.getBoundingClientRect();
      if (stage) {
        dust.current?.set({
          travel: s,
          form,
          light: mix(1, 0.6, solid),
          leanX: lean.x,
          leanY: -lean.y,
          key: {
            x: face.left + face.width / 2 - stage.left,
            y: face.top + face.height / 2 - stage.top,
            w: face.width * 0.52,
            h: face.height * 0.5,
          },
        });
      }
      /* Somebody who only scrolls still sees it write, once. */
      if (s > 2.86 && !presses.current) {
        press();
        setTimeout(release, 150);
      }
    }
  });

  const screen = SCREENS[Math.max(0, turn - 1) % SCREENS.length];
  const letters = [...screen.reply];

  return (
    <section className="recall" id="recall" ref={section} aria-labelledby="recall-title">
      <div className="recall-stage">
        <canvas ref={canvas} className="recall-dust" aria-hidden="true" />

        <div className="recall-depth" aria-hidden="true">
          {MOMENTS.map((moment, i) => (
            <article key={moment.id} ref={(node) => { cards.current[i] = node; }} className={`moment moment-${moment.id}`}>
              <div className="moment-screen">
                {moment.id === 'title' && <b>Lucas Duys</b>}
                {moment.id === 'cap0' && <><b>2 of 10,000</b><i>Backed by Antler</i></>}
                {moment.id === 'cap1' && <><b>2nd of 70</b><i>TU/e Contest 2026</i></>}
                {moment.id === 'cap2' && <><b>500×</b><i>Agent engineering</i></>}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {moment.id === 'talk' && <img src="/images/me/talk.webp" alt="" width={2216} height={1416} loading="lazy" />}
                {moment.id === 'stealth' && (
                  <>
                    <b>STEALTH</b>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/me/back-lucas.webp" alt="" width={849} height={1056} loading="lazy" />
                  </>
                )}
              </div>
              <p><span>{moment.name}</span> <span ref={(node) => { times.current[i] = node; }} /></p>
            </article>
          ))}
        </div>

        <div ref={notch} className="recall-notch" aria-hidden="true" data-look="ahead">
          {['left', 'ahead', 'right', 'happy'].map((pose) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={pose} data-pose={pose} src={`/doug/${pose}.svg`} alt="" width={44} height={44} loading="lazy" />
          ))}
        </div>

        <div className="recall-words frame">
          <div className="recall-act" ref={(node) => { acts.current[0] = node; }}>
            <h2 id="recall-title">This page is already a memory.</h2>
            <p>Recall is my Mac app that remembers what was on your screen. This is what was on yours.</p>
          </div>
          <div className="recall-act" ref={(node) => { acts.current[1] = node; }}>
            <h3>Mention it, and it comes back.</h3>
            <p>Tab, tab, and Claude Code or Codex gets the picture instead of your description of it.</p>
          </div>
          <div className="recall-act" ref={(node) => { acts.current[2] = node; }}>
            <h3>One key writes the reply.</h3>
            <p className="recall-hint">Press Option on your keyboard, or this one. You still press send.</p>
          </div>
        </div>

        <div ref={prompt} className="recall-prompt" aria-hidden="true">
          <p className="prompt-line">
            <span className="prompt-mark">❯</span>{' '}
            <span ref={(node) => { typed.current[0] = node; }} />
            <span className="prompt-find" ref={(node) => { typed.current[1] = node; }} />
            <i className="caret" />
          </p>
          <span ref={tabs} className="prompt-tabs"><kbd>tab</kbd> <kbd>tab</kbd></span>
          <p ref={chip} className="prompt-chip">1. On stage, lucasduys.com <span>[Image #1]</span></p>
        </div>

        <div ref={desk} className="recall-desk">
          <div className="reply">
            <p className="reply-app">{screen.app}</p>
            <p className="reply-in"><b>{screen.from}</b> {screen.says}</p>
            <div className="reply-out">
              <p key={turn} aria-live="polite">
                <span className="sr-only">{turn ? screen.reply : 'No reply yet'}</span>
                <span aria-hidden="true">
                  {turn > 0 && letters.map((letter, i) => (
                    <span
                      key={i}
                      className={letter === '\n' ? 'line' : 'letter'}
                      style={{
                        animationDelay: `${70 + i * (letters.length > 40 ? 7 : 16)}ms`,
                        ['--dx' as string]: `${(((i * 47) % 29) - 14) * 9}px`,
                        ['--dy' as string]: `${60 + ((i * 31) % 17) * 9}px`,
                        ['--spin' as string]: `${((i * 53) % 41) - 20}deg`,
                      }}
                    >
                      {letter === '\n' ? '' : letter}
                    </span>
                  ))}
                  <i className="caret" />
                </span>
              </p>
              <a href="#contact" data-on={turn > 0 || undefined}>Send</a>
            </div>
          </div>

          <div className="key-well">
            <button
              ref={key}
              type="button"
              className="key"
              aria-label="Option key: write a reply"
              onPointerDown={press}
              onPointerUp={release}
              onPointerLeave={release}
              onKeyDown={(event) => { if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) { event.preventDefault(); press(); } }}
              onKeyUp={release}
            >
              <span className="key-cap">
                {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ transform: `translateZ(${i * 3.4}px)` }} />)}
                <span className="key-face"><span>⌥</span><span>option</span></span>
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

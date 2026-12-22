// The photo grows to the edges during the first 65 percent of a screen. Nothing else moves.
const hero = document.querySelector('.hero'), root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
let last = -1; const run = () => { const p = Math.min(1, Math.max(0, scrollY / Math.max(1, (hero.offsetHeight - innerHeight) * .8))), g = calm.matches ? 0 : p * p * (3 - 2 * p); if (g !== last) root.style.setProperty('--g', last = g); };
addEventListener('scroll', run, { passive: true }); addEventListener('resize', run); run();

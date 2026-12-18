/**
 * Hero orchestration: intro counter, particle-to-glass crossfade, text and
 * callout entrances, Lenis smooth scrolling and the custom cursor.
 */
import gsap from 'gsap';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

declare global {
  interface Window { __heroStarted?: boolean; __lenis?: { stop(): void; start(): void } }
}

const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero = document.querySelector<HTMLElement>('[data-hero]');

function endIntro() {
  html.classList.add('intro-in');
  setTimeout(() => html.classList.remove('intro'), 1600);
}

/* ---------- Smooth scrolling ---------- */
if (!reduced) {
  const header = document.querySelector<HTMLElement>('.header');
  window.__lenis = new Lenis({
    autoRaf: true,
    lerp: 0.09,
    anchors: { offset: -((header?.offsetHeight ?? 0) + 16) },
  });
}

/* ---------- Custom cursor: a dot that opens into a ring over anything clickable ---------- */
if (!reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const el = document.createElement('div');
  el.className = 'cursor';
  el.setAttribute('aria-hidden', 'true');
  document.body.append(el);
  html.classList.add('has-cursor');
  let x = -100, y = -100, cx = -100, cy = -100;
  window.addEventListener('pointermove', (e) => {
    x = e.clientX; y = e.clientY;
    if (cx < -50) { cx = x; cy = y; }
    el.classList.add('is-on');
  }, { passive: true });
  document.addEventListener('pointerleave', () => el.classList.remove('is-on'));
  document.addEventListener('pointerover', (e) => {
    const t = (e.target as Element).closest?.('a, button, summary, [role="button"], label');
    el.classList.toggle('is-ring', !!t);
  });
  const tick = () => {
    cx += (x - cx) * 0.35;
    cy += (y - cy) * 0.35;
    el.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    requestAnimationFrame(tick);
  };
  tick();
}

/* ---------- Hero ---------- */
if (hero) startHero(hero).catch((err) => {
  console.error('[hero]', err);
  hero.classList.add('no-webgl');
  endIntro();
});

async function startHero(hero: HTMLElement) {
  const canvas = hero.querySelector<HTMLCanvasElement>('[data-hero-canvas]')!;
  const counter = hero.querySelector<HTMLElement>('[data-counter]');
  const preloader = hero.querySelector<HTMLElement>('[data-preloader]');
  const playIntro = html.classList.contains('intro');

  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('WebGL unavailable');

  const { createHeroScene } = await import('./scene');
  const scn = createHeroScene({
    canvas,
    host: hero,
    photo: { large: hero.dataset.photoLarge!, small: hero.dataset.photoSmall! },
    reducedMotion: reduced,
    modelUrl: hero.dataset.heartModel || undefined,
  });

  const callouts = setupCallouts(hero, scn);

  if (!playIntro) {
    // Reduced motion (or the intro was skipped): show the finished hero straight away.
    Object.assign(scn.state, { gather: 1, particles: 0, solid: 1, reveal: 1 });
    callouts.forEach((c) => (c.progress = 1));
    await scn.ready;
    hero.classList.add('is-live');
    scn.renderOnce();
    return;
  }

  window.__heroStarted = true;
  hero.classList.add('is-live');
  const c = { v: 0 };
  const paint = () => {
    if (counter) counter.firstChild!.textContent = String(Math.round(c.v));
    scn.state.gather = c.v / 100;
  };

  // Count while the particles gather; hold short of 100 until the photo and shaders are ready.
  await Promise.all([gsap.to(c, { v: 92, duration: 2.1, ease: 'power1.inOut', onUpdate: paint }), scn.ready]);
  await gsap.to(c, { v: 100, duration: 0.4, ease: 'power2.out', onUpdate: paint });

  const tl = gsap.timeline();
  tl.to(counter, { opacity: 0, y: -8, duration: 0.6, ease: 'power2.out' }, 0)
    .to(scn.state, { solid: 1, duration: 1.5, ease: 'power2.inOut' }, 0.1)
    .to(scn.state, { particles: 0, duration: 1.7, ease: 'power2.inOut' }, 0.15)
    .to(scn.state, { reveal: 1, duration: 1.9, ease: 'power2.inOut' }, 0.1)
    .to(preloader, { opacity: 0, duration: 1.9, ease: 'power2.inOut' }, 0.1)
    .add(endIntro, 0.45)
    .set(preloader, { display: 'none' });

  // Callouts fade up and their leaders draw in, 300 ms apart, once the heart is solid.
  callouts.forEach((co, i) => {
    tl.fromTo(co.el, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1, ease: 'power3.out' }, 1.55 + i * 0.3);
    tl.to(co, { progress: 1, duration: 1.1, ease: 'power2.inOut' }, 1.55 + i * 0.3);
  });
}

interface Callout { el: HTMLElement; line: SVGLineElement; dot: SVGCircleElement; key: 'upper' | 'lower'; progress: number }

function setupCallouts(hero: HTMLElement, scn: import('./scene').HeroScene): Callout[] {
  const svg = hero.querySelector<SVGSVGElement>('[data-leaders]');
  const layer = hero.querySelector<HTMLElement>('[data-callouts]');
  if (!svg || !layer) return [];
  const list: Callout[] = [...hero.querySelectorAll<HTMLElement>('[data-callout]')].map((el) => ({
    el,
    key: el.dataset.callout as 'upper' | 'lower',
    line: svg.querySelector<SVGLineElement>(`[data-line="${el.dataset.callout}"]`)!,
    dot: svg.querySelector<SVGCircleElement>(`[data-dot="${el.dataset.callout}"]`)!,
    progress: 0,
  }));

  // Label boxes in hero space, cached: transforms don't change offsets.
  let boxes = list.map(() => ({ x: 0, y: 0, w: 0, h: 0 }));
  const measure = () => {
    boxes = list.map(({ el }) => {
      const num = el.firstElementChild as HTMLElement;
      return { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: num.offsetHeight };
    });
  };
  new ResizeObserver(measure).observe(hero);
  measure();

  scn.onFrame(() => {
    // The callouts ride with the heart, which scrolls up slower than the page.
    const shift = Math.max(0, Math.min(window.scrollY, hero.clientHeight * 1.2)) * 0.42;
    layer.style.transform = `translate3d(0, ${shift}px, 0)`;
    list.forEach((c, i) => {
      const a = scn.anchors[c.key];
      const b = boxes[i];
      const toRight = a.x > b.x + b.w / 2;
      const x1 = toRight ? b.x + b.w + 14 : b.x - 14;
      const y1 = b.y + b.h * 0.55 + shift;
      const p = c.progress;
      c.line.setAttribute('x1', x1.toFixed(1));
      c.line.setAttribute('y1', y1.toFixed(1));
      c.line.setAttribute('x2', (x1 + (a.x - x1) * p).toFixed(1));
      c.line.setAttribute('y2', (y1 + (a.y - y1) * p).toFixed(1));
      c.dot.setAttribute('cx', a.x.toFixed(1));
      c.dot.setAttribute('cy', a.y.toFixed(1));
      c.dot.style.opacity = String(Math.max(0, (p - 0.85) / 0.15) * (a.visible ? 1 : 0.25));
    });
  });
  return list;
}

export {};

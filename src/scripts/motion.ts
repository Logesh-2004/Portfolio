// Page motion: hero intro, scroll reveals and card tilt.
// Tokens and rules from design-system/logesh-v-portfolio/MASTER.md (Motion & 3D).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

const EASE = 'expo.out';
const DUR = { base: 0.6, slow: 0.9 };
const STAGGER = 0.05;

export function initMotion() {
  const root = document.documentElement;
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    heroIntro();
    sectionReveals();
  });

  // Tilt only where there is a real pointer to follow.
  mm.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', () =>
    cardTilt(),
  );

  // Hero items are hidden by CSS until this point; from here GSAP owns them.
  root.classList.add('motion-ready');
}

function heroIntro() {
  const title = document.querySelector<HTMLElement>('[data-hero-title]');
  const items = gsap.utils.toArray<HTMLElement>('[data-hero-item]');
  const tl = gsap.timeline({ defaults: { ease: EASE } });

  if (title) {
    const split = SplitText.create(title, { type: 'chars', aria: 'auto' });
    gsap.set(title, { perspective: 600 });
    tl.from(split.chars, {
      autoAlpha: 0,
      yPercent: 70,
      rotateX: -80,
      transformOrigin: '50% 100%',
      duration: DUR.slow,
      stagger: 0.035,
      onComplete: () => split.revert(),
    });
  }

  tl.from(
    items,
    { autoAlpha: 0, y: 16, duration: DUR.base, stagger: 0.06, clearProps: 'transform' },
    title ? '-=0.6' : 0,
  );

  return () => tl.revert();
}

function sectionReveals() {
  for (const section of gsap.utils.toArray<HTMLElement>('.reveal')) {
    const label = section.querySelector('h2');
    // Lists marked data-stagger reveal item by item; everything else reveals as one block.
    const blocks = gsap.utils
      .toArray<HTMLElement>(section.querySelectorAll(':scope > div > *:not([data-stagger]), [data-stagger] > *'))
      .filter((el) => el !== label);

    const tl = gsap.timeline({
      defaults: { ease: EASE, duration: DUR.base },
      scrollTrigger: { trigger: section, start: 'top 85%', once: true },
    });
    if (label) tl.from(label, { autoAlpha: 0, x: -12 });
    tl.from(blocks, { autoAlpha: 0, y: 16, stagger: STAGGER, clearProps: 'transform' }, label ? '<0.1' : 0);
  }
}

function cardTilt() {
  const cleanups: (() => void)[] = [];
  const MAX = 6;

  for (const card of gsap.utils.toArray<HTMLElement>('[data-tilt]')) {
    const rotX = gsap.quickTo(card, 'rotationX', { duration: 0.5, ease: 'power3.out' });
    const rotY = gsap.quickTo(card, 'rotationY', { duration: 0.5, ease: 'power3.out' });
    gsap.set(card, { transformPerspective: 900 });

    const onMove = (e: PointerEvent) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      rotY((px - 0.5) * MAX * 2);
      rotX((0.5 - py) * MAX * 2);
      card.style.setProperty('--mx', `${px * 100}%`);
      card.style.setProperty('--my', `${py * 100}%`);
    };
    const onLeave = () => {
      rotX(0);
      rotY(0);
    };

    card.addEventListener('pointermove', onMove);
    card.addEventListener('pointerleave', onLeave);
    cleanups.push(() => {
      card.removeEventListener('pointermove', onMove);
      card.removeEventListener('pointerleave', onLeave);
      gsap.set(card, { clearProps: 'transform' });
    });
  }

  return () => cleanups.forEach((fn) => fn());
}

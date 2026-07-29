import Lenis from 'lenis';

// Nav condense — every page, regardless of motion prefs (cheap, no parallax).
const nav = document.querySelector('.site-nav');
const onScrollNav = () => nav?.classList.toggle('is-scrolled', window.scrollY > 80);
if (nav) {
  onScrollNav();
  window.addEventListener('scroll', onScrollNav, { passive: true });
}

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData = (navigator as any).connection?.saveData;

// The homepage reel manages its own (snapped) scroll — Lenis would fight snap.
// So smooth-scroll only the non-reel pages (menu, gallery).
const isReel = !!document.querySelector('[data-reel]') &&
  window.matchMedia('(min-width: 820px)').matches;

if (!reduce && !saveData && !isReel) {
  const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
  const raf = (t: number) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}

// Magnetic buttons — desktop pointer only. Button trails the cursor, springs back on leave.
if (!reduce && matchMedia('(hover: hover) and (min-width: 820px)').matches) {
  const pull = 0.4;
  document.querySelectorAll<HTMLElement>('.btn-outline').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2);
      const y = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate(${x * pull}px, ${y * pull}px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

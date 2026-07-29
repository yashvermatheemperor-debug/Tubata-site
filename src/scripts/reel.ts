// Homepage transition reel: hero + beats + reserve become full-viewport panels
// stacked in a pinned stage. Scroll (snapped) scrubs a cinematic transition
// between each adjacent pair. Desktop + motion only; otherwise normal flow.

const reel = document.querySelector<HTMLElement>('[data-reel]');

if (reel) {
  const stage = reel.querySelector<HTMLElement>('[data-reel-stage]')!;
  const track = reel.querySelector<HTMLElement>('[data-reel-track]')!;
  const panels = Array.from(stage.querySelectorAll<HTMLElement>('[data-panel]'));

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = (navigator as any).connection?.saveData;
  const canReel = matchMedia('(min-width: 820px)').matches && !reduce && !saveData;

  let smooth = 0;
  let active = -1;

  // ---- transition helpers -------------------------------------------------
  function set(
    el: HTMLElement,
    { o = 1, sc = 1, bl = 0, clip = 'none', z = 1, x = 0, y = 0 }: Record<string, number | string> = {}
  ) {
    el.style.opacity = String(o);
    el.style.filter = bl ? `blur(${bl}px)` : 'none';
    el.style.transform = `translate(${x}%, ${y}%) scale(${sc})`;
    el.style.clipPath = clip as string;
    el.style.zIndex = String(z);
  }
  const hide = (el: HTMLElement) => { el.style.opacity = '0'; el.style.zIndex = '0'; el.style.clipPath = 'none'; };
  const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const ease = (t: number) => t * t * (3 - 2 * t);

  // a = outgoing, b = incoming, f = 0→1
  const FX: Record<string, (a: HTMLElement, b: HTMLElement, f: number) => void> = {
    // Pure crossfade — no scaling, so crisp titles never enlarge/clip or GPU-blur.
    dissolve: (a, b, f) => { set(a, { o: 1 - f, z: 2 }); set(b, { o: f, z: 1 }); },
    depth:    (a, b, f) => { set(a, { o: 1 - f, sc: 1 - 0.16 * f, bl: 6 * f, z: 2 }); set(b, { o: f, sc: 0.86 + 0.14 * f, bl: 6 * (1 - f), z: 1 }); },
    iris:     (a, b, f) => { set(a, { o: 1, sc: 1 - 0.04 * f, z: 1 }); set(b, { o: 1, z: 2, clip: `circle(${ease(f) * 85}% at 50% 50%)` }); },
    curtain:  (a, b, f) => { const g = ease(f); set(a, { o: 1, sc: 1 - 0.05 * g, bl: 2 * g, z: 1 }); set(b, { o: 1, y: (1 - g) * 100, z: 2 }); },
    portal:   (a, b, f) => { const g = ease(f); set(a, { o: 1 - g, sc: 1 + 1.4 * g, bl: 5 * g, z: 2 }); set(b, { o: g, sc: 0.25 + 0.75 * g, z: 1 }); },
    rack:     (a, b, f) => { set(a, { o: 1 - f, bl: 10 * f, z: 2 }); set(b, { o: f, bl: 10 * (1 - f), z: 1 }); },
  };

  function render(p: number) {
    const idx = Math.max(0, Math.min(panels.length - 2, Math.floor(p)));
    const f = smoother(Math.max(0, Math.min(1, p - idx)));
    panels.forEach(hide);
    const fx = FX[panels[idx + 1].dataset.fx || 'depth'] || FX.depth;
    fx(panels[idx], panels[idx + 1], f);
    if (f < 0.001) { hide(panels[idx + 1]); set(panels[idx], { o: 1, z: 2 }); }

    const now = f > 0.5 ? idx + 1 : idx;
    if (now !== active) { syncVideos(now); active = now; }
  }

  function syncVideos(now: number) {
    panels.forEach((pnl, i) => {
      const v = pnl.querySelector('video');
      if (!v) return;
      if (Math.abs(i - now) <= 1) v.play?.().catch(() => {});
      else v.pause?.();
    });
  }

  function startReel() {
    const loop = () => {
      const target = window.scrollY / window.innerHeight;
      smooth += (target - smooth) * 0.14;
      if (Math.abs(target - smooth) < 0.0005) smooth = target;
      render(smooth);
      requestAnimationFrame(loop);
    };
    loop();
    addEventListener('resize', () => render(smooth));
  }

  // Fallback (mobile / reduced-motion): normal flow, play the in-view panel's clip.
  function watchInView() {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        const v = e.target.querySelector('video');
        if (!v) return;
        e.isIntersecting ? v.play?.().catch(() => {}) : v.pause?.();
      }),
      { threshold: 0.4 }
    );
    panels.forEach((p) => io.observe(p));
  }

  // ---- logo intro ---------------------------------------------------------
  function playIntro() {
    const intro = document.querySelector<HTMLElement>('[data-intro]');
    if (!intro) return;
    if (reduce || sessionStorage.getItem('tubataIntro')) { intro.remove(); return; }

    const video = intro.querySelector('video');
    document.body.style.overflow = 'hidden';
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      intro.classList.add('is-done');
      document.body.style.overflow = '';
      sessionStorage.setItem('tubataIntro', '1');
      setTimeout(() => intro.remove(), 1200);
    };

    if (video) {
      video.play?.().catch(() => {});
      video.addEventListener('ended', close);
      setTimeout(close, 6800); // hard cap in case 'ended' never fires
    } else {
      close();
    }
    intro.addEventListener('click', close); // click/tap to skip
  }

  // ---- run ---------------------------------------------------------------
  playIntro();

  if (canReel) {
    document.documentElement.classList.add('reel-on');
    panels.forEach(() => {
      const s = document.createElement('div');
      s.className = 'snap-pt';
      track.appendChild(s);
    });
    startReel();
  } else {
    watchInView();
  }
}

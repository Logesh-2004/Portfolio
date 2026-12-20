// Floor fog for the hero stage: soft puffs drifting sideways on a low-res 2D canvas.
// Cheap by design: one pre-rendered sprite, ~20 draws a frame, paused when not visible.

type Puff = { x: number; y: number; r: number; speed: number; alpha: number; phase: number };

function puffSprite() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(196, 194, 214, 1)');
  g.addColorStop(0.5, 'rgba(170, 168, 196, 0.45)');
  g.addColorStop(1, 'rgba(150, 148, 180, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

export function mountFog(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { start() {}, stop() {} };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 767px)').matches;
  const sprite = puffSprite();
  const SCALE = 0.5; // fog is soft, so half resolution is plenty

  const puffs: Puff[] = Array.from({ length: small ? 12 : 26 }, () => ({
    x: Math.random(),
    y: 0.35 + Math.random() * 0.65,
    r: 0.18 + Math.random() * 0.22,
    speed: (Math.random() < 0.5 ? -1 : 1) * (0.006 + Math.random() * 0.012),
    alpha: (small ? 0.07 : 0.1) + Math.random() * 0.1,
    phase: Math.random() * Math.PI * 2,
  }));

  let w = 0;
  let h = 0;
  const resize = () => {
    w = canvas.width = Math.max(1, Math.round(canvas.clientWidth * SCALE));
    h = canvas.height = Math.max(1, Math.round(canvas.clientHeight * SCALE));
    if (reduced || !running) draw(0);
  };

  const draw = (t: number) => {
    ctx.clearRect(0, 0, w, h);
    for (const p of puffs) {
      const rx = p.r * w;
      const ry = rx * 0.42;
      const y = p.y * h + Math.sin(t * 0.25 + p.phase) * h * 0.04;
      ctx.globalAlpha = p.alpha;
      ctx.drawImage(sprite, p.x * w - rx, y - ry, rx * 2, ry * 2);
    }
  };

  let frame = 0;
  let running = false;
  let last = 0;
  const tick = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    for (const p of puffs) {
      p.x += p.speed * dt;
      if (p.x < -p.r) p.x = 1 + p.r;
      if (p.x > 1 + p.r) p.x = -p.r;
    }
    draw(now / 1000);
    frame = requestAnimationFrame(tick);
  };

  // `wanted` is what the page asked for; the loop also pauses while the tab is hidden.
  let wanted = true;
  const run = () => {
    if (running || reduced || !wanted || document.hidden) return;
    running = true;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const halt = () => {
    running = false;
    cancelAnimationFrame(frame);
  };

  new ResizeObserver(resize).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? halt() : run()));
  resize();
  run();

  return {
    start() {
      wanted = true;
      run();
    },
    stop() {
      wanted = false;
      halt();
    },
  };
}

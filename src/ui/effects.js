/**
 * Original, offline visual effects: procedural confetti for rewards.
 * No external assets, no copied artwork, respects reduced-motion settings.
 */

const CONFETTI_COLORS = ['#58cc02', '#1cb0f6', '#ffc800', '#ff4b4b', '#ce82ff', '#ff9600', '#89e219'];

export function confettiBurst({ count = 110, duration = 2200 } = {}) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;
  const root = document.documentElement;
  const reduced = root.classList.contains('reduce-motion')
    || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return null;

  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return null;
  }

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const pieces = Array.from({ length: count }, (_, i) => {
    const left = i % 3 === 0;
    const right = i % 3 === 1;
    const originX = left ? w * 0.12 : right ? w * 0.88 : w * (0.35 + Math.random() * 0.3);
    const originY = h * (left || right ? 0.78 : 0.42);
    const angle = left ? -Math.PI / 3 - Math.random() * 0.5
      : right ? (-Math.PI * 2) / 3 + Math.random() * 0.5
        : -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
    const speed = 7 + Math.random() * 13;
    return {
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 6 + Math.random() * 8,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.32,
      tilt: Math.random() * Math.PI,
      born: performance.now(),
      life: duration * (0.65 + Math.random() * 0.45),
      shape: i % 4 === 0 ? 'circle' : i % 4 === 1 ? 'strip' : 'rect',
    };
  });

  let raf = 0;
  let stopped = false;
  let last = performance.now();

  const stop = () => {
    stopped = true;
    if (raf) cancelAnimationFrame(raf);
    canvas.remove();
  };

  const frame = (now) => {
    if (stopped) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    let alive = 0;
    for (const p of pieces) {
      const age = now - p.born;
      if (age > p.life) continue;
      alive += 1;
      p.vy += 18 * dt;
      p.vx *= 0.995;
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.rot += p.spin;
      const fade = Math.min(1, (p.life - age) / 350);
      ctx.save();
      ctx.globalAlpha = Math.max(0, fade);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'strip') {
        ctx.fillRect(-p.size * 0.8, -p.size * 0.22, p.size * 1.6, p.size * 0.44);
      } else {
        ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7 * Math.abs(Math.cos(p.tilt + p.rot)));
      }
      ctx.restore();
    }
    if (alive > 0) {
      raf = requestAnimationFrame(frame);
    } else {
      stop();
    }
  };
  raf = requestAnimationFrame(frame);
  return { stop };
}

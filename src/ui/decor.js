/**
 * Small canvas decorations: splash mascot logo, ambient floating dots, results
 * badge and share card. All drawn procedurally, no image files. Light theme.
 */
import { hashString } from '../core/util.js';

/** Original fox mascot, drawn locally (no third-party character). */
export function drawLogo(canvas, time = 0) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width || 192;
  const h = canvas.height || 192;
  ctx.clearRect(0, 0, w, h);
  const u = w / 120;
  const cx = w / 2;
  const cy = h / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(u, u);

  const dark = document.documentElement.classList.contains('dark-theme');

  // Soft badge backdrop
  ctx.fillStyle = dark ? '#1b3018' : '#f1ffe4';
  ctx.beginPath();
  ctx.arc(0, 2, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = dark ? '#426a33' : '#d7ffb8';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Orbiting sparkles
  const a = time * 0.9;
  const dots = [
    { angle: a, radius: 59, color: '#ffc800' },
    { angle: a + 2.1, radius: 57, color: '#1cb0f6' },
    { angle: a + 4.2, radius: 58, color: '#ce82ff' },
  ];
  for (const d of dots) {
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(Math.cos(d.angle) * d.radius, Math.sin(d.angle) * d.radius + 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bobbing fox mascot
  const bob = Math.sin(time * 2) * 2;
  ctx.save();
  ctx.translate(0, bob - 2);

  // ears
  ctx.fillStyle = '#ff9600';
  ctx.beginPath(); ctx.moveTo(-30, -16); ctx.lineTo(-36, -50); ctx.lineTo(-8, -34); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(30, -16); ctx.lineTo(36, -50); ctx.lineTo(8, -34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd8a8';
  ctx.beginPath(); ctx.moveTo(-29, -25); ctx.lineTo(-32, -42); ctx.lineTo(-18, -33); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(29, -25); ctx.lineTo(32, -42); ctx.lineTo(18, -33); ctx.closePath(); ctx.fill();

  // head
  ctx.fillStyle = '#ff9600';
  ctx.beginPath(); ctx.ellipse(0, 4, 40, 36, 0, 0, Math.PI * 2); ctx.fill();

  // muzzle
  ctx.fillStyle = '#fff8f0';
  ctx.beginPath();
  ctx.moveTo(-39, 9);
  ctx.quadraticCurveTo(0, -12, 39, 9);
  ctx.quadraticCurveTo(34, 41, 0, 41);
  ctx.quadraticCurveTo(-34, 41, -39, 9);
  ctx.closePath();
  ctx.fill();

  // eyes
  ctx.fillStyle = '#3c3c3c';
  ctx.beginPath(); ctx.arc(-16, -3, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(16, -3, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-14.4, -4.6, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(17.6, -4.6, 1.5, 0, Math.PI * 2); ctx.fill();

  // nose and smile
  ctx.fillStyle = '#3c3c3c';
  ctx.beginPath(); ctx.ellipse(0, 10, 5, 3.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3c3c3c';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 14); ctx.quadraticCurveTo(0, 24, -10, 22);
  ctx.moveTo(0, 14); ctx.quadraticCurveTo(0, 24, 10, 22);
  ctx.stroke();

  // cheeks
  ctx.fillStyle = 'rgba(255, 200, 0, .55)';
  ctx.beginPath(); ctx.arc(-26, 14, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(26, 14, 5, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
  ctx.restore();
}

export class AmbientField {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.time = 0;
    this.running = false;
    this.reduced = false;
    this.resize();
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.max(1, Math.round(w * dpr));
    this.canvas.height = Math.max(1, Math.round(h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = w;
    this.height = h;
    const target = Math.round(Math.min(60, (w * h) / 26000));
    this.particles = Array.from({ length: Math.max(16, target) }, (_, i) => {
      const seed = hashString(`amb${i}`);
      return {
        x: (seed % 1000) / 1000,
        y: ((seed >> 10) % 1000) / 1000,
        speed: 0.004 + ((seed >> 5) % 100) / 42000,
        size: (seed % 4) + 1,
        tone: seed % 5,
      };
    });
  }

  start() {
    if (this.running) return;
    this.running = true;
    let last = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.time += dt;
      this.render(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  render(dt) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    if (this.reduced) return;
    const colors = ['rgba(88,204,2,', 'rgba(28,176,246,', 'rgba(255,200,0,', 'rgba(206,130,255,', 'rgba(255,150,0,'];
    for (const p of this.particles) {
      p.y -= p.speed * dt * 16;
      if (p.y < -0.02) p.y = 1.02;
      const x = (p.x + Math.sin(this.time * 0.2 + p.size) * 0.004) * this.width;
      const y = p.y * this.height;
      const radius = 2 + (p.size % 4) * 1.4;
      ctx.fillStyle = `${colors[p.tone]}${0.12 + (p.size % 3) * 0.06})`;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  setReduced(reduced) { this.reduced = Boolean(reduced); }
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function drawResultsBadge(canvas, { grade = 'C', percent = 0 }) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  const u = Math.max(2, Math.round(w / 32));
  const cx = w / 2;
  const cy = h / 2;

  const dark = document.documentElement.classList.contains('dark-theme');
  ctx.fillStyle = dark ? '#202a35' : '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = dark ? '#53616f' : '#e5e5e5';
  ctx.lineWidth = u;
  ctx.strokeRect(u, u, w - u * 2, h - u * 2);

  // pixel trophy (yellow / orange)
  ctx.fillStyle = '#ffc800';
  ctx.fillRect(cx - u * 5, cy - u * 10, u * 10, u * 6);
  ctx.fillStyle = '#e08600';
  ctx.fillRect(cx - u * 3, cy - u * 4, u * 6, u * 2);
  ctx.fillRect(cx - u * 1, cy - u * 2, u * 2, u * 3);
  ctx.fillStyle = '#ffc800';
  ctx.fillRect(cx - u * 4, cy + u * 1, u * 8, u * 2);
  ctx.fillStyle = '#fff8f0';
  ctx.fillRect(cx - u * 6, cy - u * 12, u * 2, u * 4);
  ctx.fillRect(cx + u * 4, cy - u * 12, u * 2, u * 4);

  const colors = dark
    ? { S: '#ffdb69', A: '#a6ef7f', B: '#8bdcff', C: '#dfaaff', D: '#ff9299' }
    : { S: '#e5a700', A: '#46a302', B: '#1899d6', C: '#8a4db8', D: '#ea2b2b' };
  ctx.fillStyle = colors[grade] || '#3c3c3c';
  ctx.font = `bold ${Math.round(w / 3.2)}px "DejaVu Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(grade, cx, cy + h * 0.3);
  ctx.fillStyle = dark ? '#c0cbd5' : '#9a9a9a';
  ctx.font = `bold ${Math.round(w / 12)}px "DejaVu Sans", sans-serif`;
  ctx.fillText(`${percent}%`, cx, h - u * 4);
}

/** Local, offline result card. No external image is used; Quicksand when available. */
export function drawShareCard(canvas, { result = {}, name = 'Explorer' } = {}) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const dark = document.documentElement.classList.contains('dark-theme');
  ctx.fillStyle = dark ? '#121820' : '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = dark ? '#53616f' : '#e5e5e5';
  ctx.lineWidth = 16;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Top banner
  ctx.fillStyle = '#58cc02';
  ctx.fillRect(8, 8, w - 16, 216);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 64px Quicksand, "DejaVu Sans", sans-serif';
  ctx.fillText('ENGLISH CLUB QUIZ', w / 2, 128);
  ctx.fillStyle = '#d7ffb8';
  ctx.font = '700 30px Quicksand, "DejaVu Sans", sans-serif';
  ctx.fillText(String(name || 'Explorer').slice(0, 16), w / 2, 184);

  ctx.fillStyle = dark ? '#a6ef7f' : '#46a302';
  ctx.font = '700 200px Quicksand, "DejaVu Sans", sans-serif';
  ctx.fillText(String(result.grade || 'C'), w / 2, 450);
  ctx.fillStyle = dark ? '#f1f5f8' : '#3c3c3c';
  ctx.font = '700 76px Quicksand, "DejaVu Sans", sans-serif';
  ctx.fillText(`${result.score ?? 0} / ${result.maxScore ?? 0}`, w / 2, 566);
  ctx.fillStyle = dark ? '#8bdcff' : '#1899d6';
  ctx.font = '700 44px Quicksand, "DejaVu Sans", sans-serif';
  ctx.fillText(`${result.percent ?? 0}% · Level ${result.level || 'A1'} · Stage ${result.stage || 1}`, w / 2, 646);

  let y = 736;
  for (const [key, stat] of Object.entries(result.skills || {}).slice(0, 5)) {
    const pct = Math.max(0, Math.min(100, Number(stat.percent) || 0));
    ctx.fillStyle = dark ? '#c0cbd5' : '#6f6f6f';
    ctx.font = '700 28px Quicksand, "DejaVu Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(stat.name || key).toUpperCase(), 120, y);
    ctx.fillStyle = dark ? '#303c48' : '#efefef';
    roundRect(ctx, 120, y + 16, w - 240, 24, 12);
    ctx.fill();
    if (pct > 0) {
      ctx.fillStyle = '#58cc02';
      roundRect(ctx, 120, y + 16, Math.max(12, Math.round((w - 240) * pct / 100)), 24, 12);
      ctx.fill();
    }
    ctx.fillStyle = dark ? '#f1f5f8' : '#3c3c3c';
    ctx.font = '700 26px Quicksand, "DejaVu Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${pct}%`, w - 120, y);
    y += 80;
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = dark ? '#a6ef7f' : '#46a302';
  ctx.font = '700 34px Quicksand, "DejaVu Sans", sans-serif';
  ctx.fillText('No ads · No trackers · Works offline', w / 2, h - 190);
  ctx.fillStyle = dark ? '#c0cbd5' : '#9a9a9a';
  ctx.font = '700 26px Quicksand, "DejaVu Sans", sans-serif';
  ctx.fillText('Developed by Ronus Eldo', w / 2, h - 130);
  ctx.fillStyle = dark ? '#c0cbd5' : '#9a9a9a';
  ctx.font = '600 24px Quicksand, "DejaVu Sans", sans-serif';
  ctx.fillText('English Club Quiz · A1 · A2 · B1', w / 2, h - 86);
}

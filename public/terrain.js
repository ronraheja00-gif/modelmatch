// A loss landscape: the surface a model travels down while it trains.
// The point moves from the rim to the lowest place as `progress` goes from 0 to 1.
const ROWS = 46;
const COLS = 110;
const LOW = { x: 0.12, y: 0.25 };

function height(x, y, time = 0) {
  const dx = x - LOW.x; const dy = y - LOW.y;
  const d = dx * dx + dy * dy;
  const bumps = 0.16 * Math.sin(5.1 * x + 1.3) * Math.cos(4.3 * y - 0.6) + 0.07 * Math.sin(11 * x - 4 * y) + 0.05 * Math.cos(9 * y + 7 * x);
  const ripple = time ? 0.05 * Math.sin(16 * Math.sqrt(d) - time * 7) : 0;
  return 0.75 * (1 - Math.exp(-2.6 * d)) + bumps * Math.min(1, d * 3) + ripple - 0.25;
}
// An illustrated descent, curling into the lowest place. It is a drawn path, not a real training run.
const START = { x: 0.8, y: -0.75 };
const PATH = Array.from({ length: 241 }, (_, i) => {
  const t = i / 240;
  const left = (1 - t) ** 1.25;
  const turn = 2.6 * t;
  const dx = (START.x - LOW.x) * left; const dy = (START.y - LOW.y) * left;
  return [LOW.x + dx * Math.cos(turn) - dy * Math.sin(turn) * 0.8, LOW.y + dx * Math.sin(turn) + dy * Math.cos(turn)];
});

export function createTerrain(canvas) {
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let shown = 0; let target = 0; let rise = still.matches ? 1 : 0; let busy = false; let frame = 0; let last = 0;

  function draw(time) {
    const w = canvas.clientWidth; const h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const wave = busy && !still.matches ? time / 1000 : 0;
    const lift = Math.min(h * 0.42, w * 0.4) * (1 - (1 - rise) ** 3);
    const project = (x, y) => {
      const near = (y + 1) / 2;
      return [w * (0.5 + x * (0.42 + 0.26 * near)), h * (0.36 + 0.52 * near ** 1.15) - height(x, y, wave) * lift];
    };
    for (let r = 0; r < ROWS; r++) {
      const y = -1 + (2 * r) / (ROWS - 1);
      ctx.beginPath();
      for (let c = 0; c <= COLS; c++) { const [px, py] = project(-1 + (2 * c) / COLS, y); if (c) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.strokeStyle = `rgba(255,255,255,${0.1 + 0.42 * (r / ROWS)})`;
      ctx.lineWidth = 1;
      ctx.stroke();
      // Hide the lines behind this one.
      ctx.lineTo(w * 1.3, h * 1.2); ctx.lineTo(-w * 0.3, h * 1.2); ctx.closePath();
      if (r < ROWS - 1) { ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.translate(0, 1.5); ctx.fill(); ctx.restore(); }
    }
    const end = Math.round(shown * (PATH.length - 1));
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i <= end; i++) { const [px, py] = project(...PATH[i]); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.stroke();
    const [bx, by] = project(...PATH[end]);
    const glow = ctx.createRadialGradient(bx, by, 0, bx, by, 34);
    glow.addColorStop(0, 'rgba(255,255,255,0.55)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(bx - 34, by - 34, 68, 68);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, 5.5, 0, 7); ctx.fill();
  }
  // Runs only while something is changing, then stops.
  function tick(time) {
    const dt = Math.min(0.05, (time - (last || time)) / 1000); last = time;
    rise = Math.min(1, rise + dt / 1.1);
    shown += (target - shown) * (1 - Math.exp(-dt * 4));
    if (still.matches || Math.abs(target - shown) < 0.002) shown = target;
    draw(time);
    frame = rise < 1 || shown !== target || (busy && !still.matches) ? requestAnimationFrame(tick) : 0;
    if (!frame) last = 0;
  }
  const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };
  new ResizeObserver(wake).observe(canvas);
  return {
    progress(value) { target = value; wake(); },
    busy(value) { busy = value; wake(); },
  };
}

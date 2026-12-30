// =========================================================
// Muhammad Mobeen · Portfolio script (lanyard design)
// =========================================================
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

// ============ 0. LIGHT / DARK THEME ============
const root = document.documentElement;
const themeBtn = document.getElementById("themeBtn");
let dark = root.dataset.theme === "dark";
function applyTheme(on) {
  dark = on;
  if (dark) root.dataset.theme = "dark"; else delete root.dataset.theme;
  themeBtn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  document.querySelector('meta[name="theme-color"]').content = dark ? "#0b0b0b" : "#ffffff";
}
applyTheme(dark);
themeBtn.addEventListener("click", () => {
  const next = !dark;
  try { localStorage.setItem("mm-theme", next ? "dark" : "light"); } catch (e) {}
  const change = () => {
    applyTheme(next);
    draw();                                       // the cord and roots have their own colours per theme
    drawAllRopes(performance.now() / 1000);
    dotFields.forEach((f) => f.recolour());
  };
  if (!document.startViewTransition || reduceMotion) { change(); return; }
  const r = themeBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(change).ready.then(() => {
    root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
      { duration: 650, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" });
  }).catch(() => {});
});

// ============ 1. YEAR ============
document.querySelectorAll(".year").forEach((el) => (el.textContent = new Date().getFullYear()));

// ============ 1b. BIG NAMES ALWAYS FIT THE SCREEN WIDTH ============
function fitText(el) {
  el.style.fontSize = "";
  const max = parseFloat(getComputedStyle(el).fontSize);
  const avail = el.clientWidth;
  // measure the words' natural width at the CSS size, then shrink to fit
  const words = [...el.children];
  const ws = words.map((w) => w.getBoundingClientRect().width);
  const stacked = getComputedStyle(el).flexDirection === "column";
  const used = (stacked ? Math.max(...ws) : ws.reduce((s, w) => s + w, 0)) * 1.06;
  const text = words.length ? used : el.scrollWidth * 1.03;
  if (text > avail) el.style.fontSize = `${Math.floor(max * avail / text)}px`;
}
const fitTargets = document.querySelectorAll(".hero__name, .foot__name");
const fitAll = () => fitTargets.forEach(fitText);
fitAll();
window.addEventListener("resize", fitAll);
document.fonts && document.fonts.addEventListener("loadingdone", fitAll);
document.fonts && document.fonts.ready.then(fitAll);

// ============ 2. MENU PANEL ============
const panel = document.getElementById("panel");
const scrim = document.getElementById("scrim");
const menuBtn = document.getElementById("menuBtn");
function setMenu(open) {
  panel.classList.toggle("open", open);
  scrim.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", open);
  panel.setAttribute("aria-hidden", !open);
}
menuBtn.addEventListener("click", () => setMenu(true));
document.getElementById("menuClose").addEventListener("click", () => setMenu(false));
scrim.addEventListener("click", () => setMenu(false));
panel.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

// ============ 3. FADE-UP ON SCROLL ============
const revealer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("visible");
    revealer.unobserve(entry.target);
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((el) => revealer.observe(el));

// ============ 4. COUNTING STATS ============
function countUp(el) {
  const target = Number(el.dataset.target);
  const start = performance.now();
  (function step(now) {
    const p = Math.min((now - start) / 1500, 1);
    el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  })(start);
}
new IntersectionObserver((entries, obs) => {
  if (!entries[0].isIntersecting) return;
  entries[0].target.querySelectorAll(".count").forEach(countUp);
  obs.disconnect();
}, { threshold: 0.4 }).observe(document.getElementById("stats"));

// ============ 5. HERO: LANYARD + BADGE (simple verlet physics) ============
// The red strap hangs from the top, a short black cord joins it to the badge.
// The badge is two points (hole + bottom) so it swings like a real card.
// Pulling the badge reveals the real photo behind the silhouette.
const hero = document.getElementById("home");
const cord = document.getElementById("cord");
const ctx = cord.getContext("2d");
const badge = document.getElementById("badge");
const badgeBody = badge.querySelector(".badge__body");
const hint = document.getElementById("hint");

const ROPE_SEGS = 6;
let W = 0, H = 0, scale = 1, segLen = 12, cardLen = 400, clipY = 86;
let pts = [];          // rope points: 0 = strap clip (pinned) ... last = badge hole
let bottom = null;     // bottom-centre point of the badge
let drag = null;       // { t, dx, dy } while the badge is held
let pointer = { x: 0, y: 0 };
let reveal = 0, revealHoldUntil = 0, ry = 0, heroVisible = true;

function point(x, y) { return { x, y, px: x, py: y }; }

function layout() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  W = hero.clientWidth;
  H = hero.clientHeight;
  cord.width = W * ratio;
  cord.height = H * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  scale = clamp(Math.min(H * 0.6 / 420, W * 0.62 / 290), 0.62, 1);
  // phones: keep the card above the intro text (and the location box on tall phones)
  if (W <= 760) scale = clamp((H - W * 0.56 - 174 - (H >= 780 ? 44 : 0)) / 474, 0.5, scale);
  clipY = W < 760 ? 70 : 86;
  segLen = 12 * scale;
  cardLen = (badge.offsetHeight - 18) * scale;

  const cx = W / 2;
  pts = [];
  for (let i = 0; i <= ROPE_SEGS; i++) pts.push(point(cx, clipY + i * segLen));
  const hole = pts[ROPE_SEGS];
  bottom = point(cx + 0.001, hole.y + cardLen);
  if (!reduceMotion) {                         // start with a small swing
    bottom.px -= 9;
    hole.px -= 3;
  }
}

function relax(a, b, len, wa = 0.5, wb = 0.5) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 0.0001;
  const diff = (d - len) / d;
  a.x += dx * diff * wa; a.y += dy * diff * wa;
  b.x -= dx * diff * wb; b.y -= dy * diff * wb;
}

function step() {
  const g = 0.55 * scale;
  const all = [...pts.slice(1), bottom];
  all.forEach((p) => {                          // verlet integration with damping
    const vx = (p.x - p.px) * 0.978, vy = (p.y - p.py) * 0.978;
    p.px = p.x; p.py = p.y;
    p.x += vx; p.y += vy + g;
  });
  const anchor = pts[0];
  anchor.x = W / 2; anchor.y = clipY;

  for (let k = 0; k < 14; k++) {
    for (let i = 0; i < ROPE_SEGS; i++) relax(pts[i], pts[i + 1], segLen, i === 0 ? 0 : 0.5, i === 0 ? 1 : 0.5);
    relax(pts[ROPE_SEGS], bottom, cardLen, 0.2, 0.8);   // the badge is heavier at the bottom
    if (drag) {                                          // keep the grabbed spot under the pointer
      const hole = pts[ROPE_SEGS];
      const gx = hole.x + (bottom.x - hole.x) * drag.t;
      const gy = hole.y + (bottom.y - hole.y) * drag.t;
      const mx = pointer.x - drag.dx - gx, my = pointer.y - drag.dy - gy;
      hole.x += mx; hole.y += my; bottom.x += mx; bottom.y += my;
    }
  }
}

function drawStrap(hole) {
  const cx = W / 2;
  const sway = clamp((hole.x - cx) * 0.05, -16, 16);
  const top = { x: cx - sway * 0.2, y: -20 };
  const clip = { x: cx + sway * 0.25, y: clipY };
  pts[0].x = clip.x;
  const ang = Math.atan2(clip.y - top.y, clip.x - top.x) - Math.PI / 2;
  const len = Math.hypot(clip.x - top.x, clip.y - top.y);
  const sw = 26 * scale;

  ctx.save();
  ctx.translate(top.x, top.y);
  ctx.rotate(ang);
  const grad = ctx.createLinearGradient(-sw / 2, 0, sw / 2, 0);
  grad.addColorStop(0, "#0a5a30");
  grad.addColorStop(0.5, "#1fb565");
  grad.addColorStop(1, "#0a5a30");
  ctx.fillStyle = grad;
  ctx.fillRect(-sw / 2, 0, sw, len - 10 * scale);
  // woven name on the strap
  ctx.save();
  ctx.translate(0, len * 0.42);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.font = `600 ${11 * scale}px "Geist Mono", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("M O B E E N", 0, 0);
  ctx.restore();
  // metal clip
  const cy = len - 14 * scale;
  const mg = ctx.createLinearGradient(-sw / 2, 0, sw / 2, 0);
  mg.addColorStop(0, "#777");
  mg.addColorStop(0.5, "#f2f2f2");
  mg.addColorStop(1, "#6a6a6a");
  ctx.fillStyle = mg;
  ctx.fillRect(-sw / 2 - 2, cy, sw + 4, 12 * scale);
  ctx.fillStyle = "#222";
  for (let i = -2; i <= 2; i++) ctx.fillRect(i * 4 * scale - 0.5, cy + 3 * scale, 1, 6 * scale);
  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  const hole = pts[ROPE_SEGS];
  drawStrap(hole);

  // black cord (a smooth curve through the rope points)
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = dark ? "#2c332f" : "#050505";
  ctx.lineWidth = 6 * scale;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  ctx.lineTo(hole.x, hole.y);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.18)";    // little highlight on the cord
  ctx.lineWidth = 1.2 * scale;
  ctx.stroke();

  // the badge follows the two physics points
  const ang = Math.atan2(bottom.y - hole.y, bottom.x - hole.x) - Math.PI / 2;
  const vx = bottom.x - bottom.px;
  ry += (clamp(-vx * 2.2, -38, 38) - ry) * 0.15;
  const bw = badge.offsetWidth;
  badge.style.transform =
    `translate(${hole.x - bw / 2}px, ${hole.y - 18}px) rotate(${ang}rad) scale(${scale}) perspective(900px) rotateY(${ry}deg)`;
  badgeBody.style.setProperty("--shine", `${clamp(ry * 2.5, -60, 60)}%`);

  // reveal the real photo while the badge is pulled
  const restY = clipY + ROPE_SEGS * segLen;
  const pull = Math.hypot(hole.x - W / 2, hole.y - restY);
  const now = performance.now();
  let target = 0;
  if (drag) {
    target = clamp(0.75 + pull / (220 * scale), 0, 1);
    revealHoldUntil = now + 2600;               // stay revealed a moment after letting go
  } else if (now < revealHoldUntil) {
    target = reveal;
  }
  reveal += (target - reveal) * (target > reveal ? 0.18 : 0.06);
  badge.style.setProperty("--reveal", `${(reveal * 80).toFixed(1)}%`);
  badge.style.setProperty("--revealN", reveal.toFixed(3));
}

// ============ 5b. HERO: LIVING TREE ROOTS WITH GREEN LIGHT INSIDE ============
// Each root is a curve through 4 points (x, y from 0 to 1 of the screen).
// w = thickness, tip = true makes it end in a thin point, hairs = small side roots,
// sway = how far it moves, seed = any number (changes its shape and rhythm).
const ROOTS_BACK = [
  { p: [[0.03, -0.1], [0.06, 0.2], [0.00, 0.5], [0.05, 0.9]], w: 22, sway: 0.04, seed: 11 },
  { p: [[0.13, -0.1], [0.10, 0.2], [0.17, 0.5], [0.12, 0.9]], w: 15, sway: 0.05, seed: 12 },
  { p: [[0.24, -0.1], [0.28, 0.2], [0.21, 0.5], [0.26, 0.9]], w: 24, sway: 0.04, seed: 13 },
  { p: [[0.37, -0.1], [0.33, 0.2], [0.40, 0.5], [0.35, 0.9]], w: 14, sway: 0.05, seed: 14 },
  { p: [[0.61, -0.1], [0.66, 0.2], [0.59, 0.5], [0.64, 0.9]], w: 18, sway: 0.05, seed: 15 },
  { p: [[0.75, -0.1], [0.71, 0.2], [0.79, 0.5], [0.74, 0.9]], w: 24, sway: 0.04, seed: 16 },
  { p: [[0.87, -0.1], [0.91, 0.2], [0.84, 0.5], [0.89, 0.9]], w: 15, sway: 0.05, seed: 17 },
  { p: [[0.97, -0.1], [0.94, 0.2], [1.00, 0.5], [0.96, 0.9]], w: 22, sway: 0.04, seed: 18 },
];
const ROOTS_FRONT = [
  // hanging roots
  { p: [[0.02, -0.05], [0.06, 0.18], [-0.01, 0.38], [0.05, 0.60]], w: 15, tip: true, hairs: 5, sway: 0.05, seed: 21 },
  { p: [[0.21, -0.05], [0.18, 0.14], [0.25, 0.28], [0.20, 0.46]], w: 11, tip: true, hairs: 4, sway: 0.06, seed: 22 },
  { p: [[0.42, -0.05], [0.46, 0.16], [0.39, 0.34], [0.44, 0.54]], w: 14, tip: true, hairs: 5, sway: 0.05, seed: 28 },
  { p: [[0.62, -0.05], [0.66, 0.14], [0.58, 0.30], [0.63, 0.48]], w: 12, tip: true, hairs: 4, sway: 0.06, seed: 23 },
  { p: [[0.84, -0.05], [0.80, 0.18], [0.87, 0.36], [0.81, 0.58]], w: 16, tip: true, hairs: 5, sway: 0.05, seed: 24 },
  { p: [[1.06, -0.05], [1.10, 0.14], [1.03, 0.28], [1.08, 0.44]], w: 11, tip: true, hairs: 4, sway: 0.06, seed: 29 },
  // endless roots flowing across the screen (flow = height, wave = how much they rise and fall)
  { flow: 0.17, wave: 0.10, speed: 0.85, w: 18, sway: 0.05, seed: 25 },
  { flow: 0.31, wave: 0.10, speed: 1.15, w: 20, sway: 0.05, seed: 26 },
  { flow: 0.49, wave: 0.07, speed: 1, w: 24, sway: 0.04, seed: 27 },
];
const ROOTS_CARD = [
  { p: [[0.04, -0.1], [0.12, 0.3], [-0.02, 0.6], [0.06, 1.1]], w: 17, sway: 0.05, seed: 31 },
  { p: [[0.94, -0.1], [0.84, 0.3], [1.00, 0.6], [0.90, 1.1]], w: 20, sway: 0.05, seed: 32 },
  { p: [[0.70, -0.1], [0.78, 0.3], [0.62, 0.7], [0.74, 1.1]], w: 14, sway: 0.06, seed: 33 },
  { flow: 0.70, wave: 0.05, w: 15, sway: 0.03, seed: 34 },
];
// A surge of light runs through a root, rests, then comes back. Small sparks always glimmer.
const LIGHT_RUN = 3.4, LIGHT_REST = 1.4, LIGHT_CYCLE = (LIGHT_RUN + LIGHT_REST) * 2;
const ROOT_SPEED = 34;                            // how fast the roots travel sideways, in pixels a second
const timeStart = Math.random() * 500;            // every visit starts at a different moment

// where the surge is: 0 = start of the root, 1 = end, null = resting
function lightAt(time, offset) {
  const t = (time + offset * LIGHT_CYCLE) % LIGHT_CYCLE;
  const half = LIGHT_RUN + LIGHT_REST;
  if (t < LIGHT_RUN) return t / LIGHT_RUN;
  if (t >= half && t < half + LIGHT_RUN) return 1 - (t - half) / LIGHT_RUN;
  return null;
}

// smooth random numbers (0 to 1), so the roots never repeat the same movement
const noiseTable = Array.from({ length: 512 }, (_, i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); });
function noise(x, seed) {
  x += seed * 37.31;
  const i = Math.floor(x), f = x - i, s = f * f * f * (f * (f * 6 - 15) + 10);   // extra smooth, no sudden turns
  const a = noiseTable[i & 511], b = noiseTable[(i + 1) & 511];
  return a + (b - a) * s;
}
const wob = (x, seed) => noise(x, seed) * 2 - 1;  // same, from -1 to 1

const GLOW_STEPS = [                              // dim green ... hot yellow-green
  "rgb(22,140,66)", "rgb(38,190,84)", "rgb(74,235,98)", "rgb(150,255,112)", "rgb(228,255,160)",
];

// draws one root from a list of points { x, y, r } (r = half thickness)
function paintRoot(c, pts, seed, time, surge, soft, fibres, mist, from) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    pts[i].nx = -(b.y - a.y) / d;
    pts[i].ny = (b.x - a.x) / d;
  }
  // knobbly outline
  const body = new Path2D();
  for (let i = 0; i < n; i++) { const q = pts[i], r = q.r * (0.86 + 0.34 * noise((i + from) * 0.42, seed + 1)); body.lineTo(q.x + q.nx * r, q.y + q.ny * r); }
  for (let i = n - 1; i >= 0; i--) { const q = pts[i], r = q.r * (0.86 + 0.34 * noise((i + from) * 0.42, seed + 2)); body.lineTo(q.x - q.nx * r, q.y - q.ny * r); }
  body.closePath();
  if (!soft) {
    c.save();
    c.translate(5, 11);
    c.fillStyle = "rgba(6,50,28,0.09)";
    c.fill(body);
    c.restore();
  }
  c.fillStyle = soft ? (dark ? "#26302a" : "#1c211e") : "#080a09";
  c.fill(body);

  // fibres twisting around the root; the ones in front can carry light
  const glow = GLOW_STEPS.map(() => new Path2D()), used = GLOW_STEPS.map(() => false);
  const halo = new Path2D();
  const bark = [];                                // [shade * 4 + thickness]
  let hasHalo = false, rMax = 0;
  for (const q of pts) rMax = Math.max(rMax, q.r);
  for (let k = 0; k < fibres; k++) {
    const loose = k === fibres - 1 && fibres > 3;   // one stray fibre that peels away from the root
    const pos = [];
    for (let i = 0; i < n; i++) {
      const q = pts[i];
      const a = (i + from) * 0.26 + (k * Math.PI * 2) / fibres + wob((i + from) * 0.13, seed + k * 3) * 1.8;
      const o = Math.sin(a) * q.r * (loose ? 1.75 : 0.88);
      pos.push({ x: q.x + q.nx * o, y: q.y + q.ny * o, z: Math.cos(a), r: q.r });
    }
    // bark: every piece goes into a group by shade and thickness, so a root needs only a few strokes
    for (let s = 0; s < n - 1; s += 6) {
      const e = Math.min(n - 1, s + 6), mid = pos[(s + e) >> 1];
      const shade = mid.z > 0.25 ? 2 : mid.z > -0.3 ? 1 : 0;
      const thick = loose ? 0 : Math.min(3, 1 + Math.floor((mid.r / rMax) * 2.99));
      const g = bark[shade * 4 + thick] || (bark[shade * 4 + thick] = new Path2D());
      g.moveTo(pos[s].x, pos[s].y);
      for (let i = s + 1; i <= e; i++) g.lineTo(pos[i].x, pos[i].y);
    }
    // light: sparks that drift, plus the travelling surge
    for (let i = 0; i < n - 1; i++) {
      if (pos[i].z < -0.15) continue;
      const u = i / (n - 1);
      let v = Math.max(0, noise((i + from) * 0.3 - time * 0.55, seed + k * 5) - 0.62) * 1.9 * (0.35 + 0.9 * noise(time * 0.35 + u * 2, seed + 9));
      if (surge !== null) { const d = (u - surge) / 0.13; v += Math.exp(-d * d) * (0.35 + 0.8 * noise((i + from) * 0.55 + time, seed + k)); }
      if (v < 0.08) continue;
      const b = Math.min(4, Math.floor(v * 5));
      glow[b].moveTo(pos[i].x, pos[i].y);
      glow[b].lineTo(pos[i + 1].x, pos[i + 1].y);
      used[b] = true;
      if (b >= 2) { halo.moveTo(pos[i].x, pos[i].y); halo.lineTo(pos[i + 1].x, pos[i + 1].y); hasHalo = true; }
    }
  }
  const shades = soft ? (dark ? ["#1b231e", "#2d3831", "#46544b"] : ["#0f1211", "#242a27", "#3d4541"]) : ["#030403", "#111413", "#1f2422"];
  bark.forEach((path, i) => {
    const shade = i >> 2, r = rMax * [0.4, 0.2, 0.5, 0.83][i & 3];
    c.strokeStyle = shades[shade];
    c.lineWidth = Math.max(0.7, r * 0.5);
    c.stroke(path);
    if (!soft && shade === 2 && r > 2) {          // thin lit edge on top of the front fibres
      c.translate(-r * 0.1, -r * 0.13);
      c.lineWidth = Math.max(0.5, r * 0.11);
      c.strokeStyle = "rgba(150,165,156,0.45)";
      c.stroke(path);
      c.translate(r * 0.1, r * 0.13);
    }
  });
  if (hasHalo) {
    if (mist) {                                     // soft light around the root (this canvas is blurred in CSS)
      mist.strokeStyle = "rgba(40,245,105,0.55)";
      mist.lineWidth = Math.max(4, rMax * 2.6);
      mist.stroke(halo);
    }
    c.strokeStyle = "rgba(50,255,110,0.2)";
    c.lineWidth = rMax * 1.5;
    c.stroke(halo);
  }
  glow.forEach((path, b) => {
    if (!used[b]) return;
    c.strokeStyle = GLOW_STEPS[b];
    c.lineWidth = Math.max(0.8, rMax * (0.16 + b * 0.05));
    c.stroke(path);
  });
}

// ---- sharp roots in front: real bark, drawn by the graphics card (WebGL) ----
// If a browser has no WebGL, the simpler roots above are used instead.
const BARK_VERT = `
attribute vec2 aPos, aUv, aNor;
attribute vec2 aLook;                 // x = brightness (-1 = shadow), y = light inside
uniform vec2 uSize;
varying vec2 vUv, vNor, vLook;
void main() {
  vUv = aUv; vNor = aNor; vLook = aLook;
  gl_Position = vec4(aPos.x / uSize.x * 2.0 - 1.0, 1.0 - aPos.y / uSize.y * 2.0, 0.0, 1.0);
}`;
const BARK_FRAG = `
precision highp float;
uniform sampler2D uBark;              // r = height, g = slope
uniform float uRim;                   // light on the edges: strong in the dark theme
varying vec2 vUv, vNor, vLook;
void main() {
  float v = vUv.y, a = abs(v);
  if (vLook.x < 0.0) {                // soft shadow on the background
    float s = 1.0 - a;
    gl_FragColor = vec4(0.01, 0.10, 0.05, 1.0) * s * s * 0.17;
    return;
  }
  vec4 t = texture2D(uBark, vec2(vUv.x, v * 0.5 + 0.5));
  float h = t.r, slope = t.g * 2.0 - 1.0;
  float rough = texture2D(uBark, vec2(vUv.x * 2.0 + 0.3, 0.5)).r;
  float edge = clamp((1.0 - a) / (0.10 + 0.25 * rough), 0.0, 1.0);
  float up = sqrt(max(0.0, 1.0 - v * v));                                   // round shape
  float lit = up * 0.72 + dot(normalize(vNor) * v, vec2(-0.42, -0.72));     // sun from the top left
  float body = 0.13 + 0.87 * max(0.0, lit);
  h = mix(0.62, h, 0.45);                                                   // keeps only a hint of grain, so it is not woody
  float crack = clamp((h - 0.30) * 3.0, 0.10, 1.0);
  float l = clamp((body * (0.30 + 0.80 * h) * crack + slope * 0.55 * up * body) * vLook.x, 0.0, 1.0);
  // black skin: near-black body, a soft grey shine on top and a thin light rim so it shows on a black page
  float shine = pow(max(0.0, lit * (0.72 + 0.28 * h) + slope * 0.12), 5.0);
  float rim = pow(a, 5.0) * edge * uRim;
  vec3 col = vec3(0.010, 0.012, 0.011) + vec3(0.085, 0.092, 0.088) * l + vec3(0.40, 0.43, 0.41) * shine * 0.55 * vLook.x + vec3(0.10, 0.30, 0.18) * rim;
  float g = vLook.y * 1.3 * (0.35 + 1.05 * h) * (0.35 + 0.65 * up);               // light shines through the fibres
  col += vec3(0.05, 0.62, 0.20) * g;
  col = mix(col, vec3(0.80, 1.0, 0.50), smoothstep(0.55, 1.25, g) * 0.7);
  gl_FragColor = vec4(min(col, 1.0), 1.0) * edge;
}`;

// bark picture (height, slope, moss), made once when the page opens
function makeBark() {
  const W0 = 512, H0 = 128, px = new Uint8Array(W0 * H0 * 4);
  const n2 = (x, y, cells) => {                     // smooth noise that repeats sideways
    x = (x / W0) * cells;
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const at = (a, b) => noiseTable[((a % cells) * 73 + b * 151 + cells * 19) & 511];
    const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * sx;
    const low = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * sx;
    return top + (low - top) * sy;
  };
  const ridge = (v) => 1 - Math.abs(v * 2 - 1);
  const map = new Float32Array(W0 * (H0 + 2));
  for (let y = 0; y < H0 + 2; y++) for (let x = 0; x < W0; x++) {
    const v = y / H0 + n2(x, y / 40, 9) * 0.22;     // long fibres, thin cracks, small grain
    map[y * W0 + x] = ridge(n2(x, v * 6, 10)) * 0.44 + ridge(n2(x, v * 14 + 9, 24)) * 0.32
      + n2(x, v * 30 + 20, 70) * 0.16 + noiseTable[(x * 31 + y * 97 + ((x * y) >> 3)) & 511] * 0.08;
  }
  for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) {
    const o = (y * W0 + x) * 4, h = map[y * W0 + x];
    px[o] = clamp(h, 0, 1) * 255;
    px[o + 1] = clamp(0.5 + (map[(y + 2) * W0 + x] - h) * 1.6, 0, 1) * 255;
    px[o + 2] = n2(x, y / 50 + 40, 7) * 255;
    px[o + 3] = 255;
  }
  return { W0, H0, px };
}

function createRootPainter(canvas) {
  const gl = canvas.getContext("webgl", { antialias: true, alpha: true });
  if (!gl) return null;
  const SIZE = 8, MAX = 60000;
  const verts = new Float32Array(MAX * SIZE), index = new Uint16Array(MAX * 6);
  const bark = makeBark();
  let nv = 0, ni = 0, uSize = null, uRim = null, ok = false;

  function setup() {
    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, BARK_VERT], [gl.FRAGMENT_SHADER, BARK_FRAG]].forEach(([type, code]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      gl.attachShader(program, s);
    });
    gl.linkProgram(program);
    ok = gl.getProgramParameter(program, gl.LINK_STATUS);
    if (!ok) return;
    gl.useProgram(program);
    uSize = gl.getUniformLocation(program, "uSize");
    uRim = gl.getUniformLocation(program, "uRim");
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    ["aPos", "aUv", "aNor", "aLook"].forEach((name, i) => {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 2, gl.FLOAT, false, SIZE * 4, i * 8);
    });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, bark.W0, bark.H0, 0, gl.RGBA, gl.UNSIGNED_BYTE, bark.px);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
  }
  setup();
  if (!ok) return null;
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); ok = false; });
  canvas.addEventListener("webglcontextrestored", setup);

  // adds a ribbon of bark along a line of points { x, y, r, look, glow }; returns its first corner
  function ribbon(line, start, from = 0, thick = 0) {
    const first = nv, n = line.length;
    if (nv + n * 2 > MAX) return -1;
    // endless roots: bark is pinned to the root, so it travels with it
    const per = thick ? 7 / (thick * 12) : 0;
    let u = start + ((from * per) % 1);
    for (let i = 0; i < n; i++) {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], q = line[i];
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / d, ny = (b.x - a.x) / d;
      const r = Math.max(0.7, q.r);
      if (i) u += per || Math.hypot(q.x - a.x, q.y - a.y) / (r * 12);
      for (let side = -1; side <= 1; side += 2) {
        const o = nv++ * SIZE;
        verts[o] = q.x + nx * r * side; verts[o + 1] = q.y + ny * r * side;
        verts[o + 2] = u; verts[o + 3] = side;
        verts[o + 4] = nx; verts[o + 5] = ny;
        verts[o + 6] = q.look; verts[o + 7] = q.glow;
      }
    }
    return first;
  }
  function pieces(first, n, show) {
    if (first < 0) return;
    for (let i = 0; i < n - 1; i++) {
      if (show && !show(i)) continue;
      const k = first + i * 2;
      index[ni++] = k; index[ni++] = k + 1; index[ni++] = k + 2;
      index[ni++] = k + 1; index[ni++] = k + 3; index[ni++] = k + 2;
    }
  }

  function root(pts, seed, time, surge, fibres, mist, from) {
    const n = pts.length, main = fibres > 2, halo = new Path2D();
    let rMax = 0, hasHalo = false;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      pts[i].nx = -(b.y - a.y) / d;
      pts[i].ny = (b.x - a.x) / d;
      rMax = Math.max(rMax, pts[i].r);
    }
    // light at point i of strand k: drifting sparks plus the travelling surge
    const light = (i, k) => {
      const u = i / (n - 1);
      let v = Math.max(0, noise((i + from) * 0.21 - time * 0.55, seed + k * 5) - 0.6) * 1.9 * (0.35 + 0.9 * noise(time * 0.35 + u * 2, seed + 9));
      if (surge !== null) { const d = (u - surge) / 0.13; v += Math.exp(-d * d) * (0.3 + 0.8 * noise((i + from) * 0.4 + time, seed + k)); }
      return Math.min(1.2, v);
    };
    pieces(ribbon(pts.map((q) => ({ x: q.x + 5, y: q.y + 12, r: q.r * 1.8, look: -1, glow: 0 })), 0), n);

    const strands = [];
    const core = pts.map((q, i) => ({ x: q.x, y: q.y, r: q.r * (main ? 1 : 1.15), look: main ? 0.8 : 1.35, glow: main ? 0 : light(i, 0) * 0.8 }));
    if (main) {
      for (let k = 0; k < fibres; k++) {
        const loose = k === fibres - 1;             // one stray strand that peels away from the root
        const s = pts.map((q, i) => {
          const a = (i + from) * 0.13 + (k * Math.PI * 2) / fibres + wob((i + from) * 0.09, seed + k * 3) * 1.9;
          const o = Math.sin(a) * q.r * (loose ? 1.5 : 0.72), z = Math.cos(a);
          const glow = z > -0.4 ? light(i, k) : 0;
          core[i].glow += glow * 0.16;
          return { x: q.x + q.nx * o, y: q.y + q.ny * o, z, glow, look: 1.02 + z * 0.5, r: q.r * (loose ? 0.2 : 0.34 + 0.24 * noise((i + from) * 0.12, seed + k * 7)) };
        });
        strands.push(s);
      }
    }
    pieces(ribbon(core, seed * 0.37, from, from ? rMax * 0.85 : 0), n);
    const starts = strands.map((s, k) => ribbon(s, seed * 0.21 + k * 0.29, from, from ? rMax * 0.4 : 0));
    strands.forEach((s, k) => pieces(starts[k], n, (i) => s[i].z > -0.4 && s[i].z <= 0.25));
    strands.forEach((s, k) => pieces(starts[k], n, (i) => s[i].z > 0.25));

    (main ? strands : [core]).forEach((s) => {
      for (let i = 0; i < n - 1; i++) if (s[i].glow > 0.3) { halo.moveTo(s[i].x, s[i].y); halo.lineTo(s[i + 1].x, s[i + 1].y); hasHalo = true; }
    });
    if (hasHalo) {                                  // light around the root (this canvas is blurred in CSS)
      mist.strokeStyle = "rgba(40,245,105,0.5)";
      mist.lineWidth = Math.max(4, rMax * 2.4);
      mist.stroke(halo);
    }
  }

  return {
    root,
    begin() { nv = ni = 0; },
    end(w, h) {
      if (!ok) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uSize, w, h);
      gl.uniform1f(uRim, dark ? 1 : 0.15);
      gl.bufferData(gl.ARRAY_BUFFER, verts.subarray(0, nv * SIZE), gl.DYNAMIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index.subarray(0, ni), gl.DYNAMIC_DRAW);
      gl.drawElements(gl.TRIANGLES, ni, gl.UNSIGNED_SHORT, 0);
    },
  };
}
const rootPainter = createRootPainter(document.getElementById("ropesFront"));

// works out where every root is now, then paints it. c = 2D canvas, or null to use the graphics card
function drawRoots(c, w, h, roots, time, size, soft, mist, pace = 1) {
  const step = c ? 10 : 7;
  const paint = c
    ? (pts, seed, surge, fibres, from) => paintRoot(c, pts, seed, time, surge, soft, fibres, mist, from)
    : (pts, seed, surge, fibres, from) => rootPainter.root(pts, seed, time, surge, fibres, mist, from);
  if (c) { c.clearRect(0, 0, w, h); c.lineJoin = c.lineCap = "round"; } else rootPainter.begin();
  if (mist) { mist.clearRect(0, 0, w, h); mist.lineJoin = mist.lineCap = "round"; }
  roots.forEach((root, ri) => {
    const travel = time * ROOT_SPEED * size * pace * (root.speed || 1);
    const amp = root.sway * Math.min(h, 900);
    const sd = root.seed;
    // each root speeds up, slows down and pulls at its own random moments
    const t = time * 0.42 + wob(time * 0.09, sd + 40) * 1.1;
    const pull = 0.6 + 0.8 * noise(time * 0.13, sd + 41);
    const surge = lightAt(time, ri / roots.length);

    const pts = [];
    const joints = [];                              // where side roots grow: { at, id }
    let n, from = 0;                                // from = number of the first point, for endless roots
    if (root.flow !== undefined) {
      // endless root: the window slides along it, so shape, bark and side roots all travel together
      const edge = soft ? 40 : 210;
      from = Math.floor((travel - edge) / step) + 4000;
      n = Math.ceil((w + edge * 2) / step) + 1;
      for (let i = 0; i < n; i++) {
        const X = (from + i) * step, X0 = X / size;
        const y = root.flow * h + wob(X0 / 300, sd) * root.wave * h
          + (wob(X0 / 80, sd + 7) * 15 + wob(X0 / 34, sd + 8) * 5) * size
          + (wob(X0 / 330 + t, sd + 5) * 0.9 + wob(X0 / 150 - t * 1.3, sd + 6) * 0.3) * amp * pull;
        pts.push({ x: X - 4000 * step - travel, y, r: root.w * 0.5 * size * (0.78 + 0.5 * noise(X0 / 150, sd + 3)) });
      }
      if (!soft) {
        const every = Math.round((125 * size) / step);
        for (let id = Math.floor(from / every); id * every < from + n; id++) {
          const at = id * every + Math.floor(noise(id * 3.7, sd + 20) * every * 0.7) - from;
          if (at > 0 && at < n - 2) joints.push({ at, id: id % 97 });
        }
      }
    } else {
      // hanging root: leaves on the left, comes back on the right
      const edge = soft ? 70 : 260, span = w + edge * 2, home = root.p[0][0] * span;
      const shift = ((((home - travel) % span) + span) % span) - edge - root.p[0][0] * w;
      const [a, b, d, e] = root.p.map(([x, y]) => [x * w + shift, y * h]);
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(d[0] - b[0], d[1] - b[1]) + Math.hypot(e[0] - d[0], e[1] - d[1]);
      n = Math.round(clamp(length / step, 20, 200));
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), v = 1 - u;
        const b0 = v * v * v, b1 = 3 * v * v * u, b2 = 3 * v * u * u, b3 = u * u * u;
        let x = a[0] * b0 + b[0] * b1 + d[0] * b2 + e[0] * b3;
        let y = a[1] * b0 + b[1] * b1 + d[1] * b2 + e[1] * b3;
        const free = root.tip ? u * 1.5 : 0.3 + Math.sin(u * Math.PI) * 0.9;   // ends move less, loose tips move more
        const move = (wob(u * 2.1 - t, sd) * 0.75 + wob(u * 4.3 + t * 1.4, sd + 5) * 0.3) * amp * free * pull;
        const along = wob(u * 1.7 + t * 0.8, sd + 6) * amp * 0.35 * free;
        const s = (i * step) / 34;                                               // fixed crooked shape
        const bend = (wob(s * 0.42, sd + 7) * 15 + wob(s, sd + 8) * 5) * size;
        x += move + bend;
        y += along;
        const taper = root.tip ? Math.pow(1 - u, 0.7) * 0.95 + 0.05 : 1;
        pts.push({ x, y, r: root.w * 0.5 * size * taper * (0.78 + 0.5 * noise(u * 7, sd + 3)) });
      }
      for (let k = 0; k < (root.hairs || 0); k++) joints.push({ at: Math.floor(n * (0.12 + 0.8 * ((k + noise(k * 3.7, sd + 20) * 0.7) / root.hairs))), id: k });
    }

    // small side roots growing out of the main one
    for (const { at, id: k } of joints) {
      const q = pts[Math.min(at, n - 2)], q2 = pts[Math.min(at + 1, n - 1)];
      const side = noise(k * 5.3, sd + 21) > 0.5 ? 1 : -1;
      let ang = Math.atan2(q2.y - q.y, q2.x - q.x) + side * (0.45 + 0.5 * noise(k * 2.9, sd + 22));
      const m = 12 + Math.floor(noise(k * 4.1, sd + 23) * 14);
      const hair = [];
      let x = q.x, y = q.y;
      for (let i = 0; i < m; i++) {
        const u = i / (m - 1);
        hair.push({ x, y, r: Math.max(0.35, q.r * 0.42 * (1 - u)) });
        ang += wob(i * 0.45, sd + 24 + k) * 0.3 + wob(t * 1.3 + i * 0.12, sd + 30 + k) * 0.07;
        ang += Math.sin(Math.PI / 2 - ang) * 0.035;                          // gravity
        x += Math.cos(ang) * 7 * size;
        y += Math.sin(ang) * 7 * size;
      }
      const near = surge !== null && Math.abs(surge - at / n) < 0.12 ? (0.12 - Math.abs(surge - at / n)) * 8 : null;
      paint(hair, sd + 50 + k, near, 2, 0);
    }
    paint(pts, sd, surge, 5, from);
  });
  if (!c) rootPainter.end(w, h);
}

const ropeLayers = [
  { el: document.getElementById("ropesBack"), ropes: ROOTS_BACK, maxRatio: 0.5, pace: 0.45 },   // blurred, so low resolution is enough
  { el: document.getElementById("ropesFront"), ropes: ROOTS_FRONT, maxRatio: 1, mist: document.getElementById("ropesGlow") },
  { el: document.getElementById("ropesCard"), ropes: ROOTS_CARD, maxRatio: 1, card: true, pace: 0.4 },
];
function layoutRopes() {
  ropeLayers.forEach((l) => {
    const ratio = Math.min(window.devicePixelRatio || 1, l.maxRatio);
    l.w = l.el.clientWidth;
    l.h = l.el.clientHeight;
    l.el.width = Math.round(l.w * ratio);
    l.el.height = Math.round(l.h * ratio);
    l.c = l.mist && rootPainter ? null : l.el.getContext("2d");   // null = drawn by the graphics card
    if (l.c) l.c.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (l.mist) {                                 // light is blurred, so a small canvas is enough
      l.mist.width = Math.round(l.w * 0.25);
      l.mist.height = Math.round(l.h * 0.25);
      l.m = l.mist.getContext("2d");
      l.m.setTransform(0.25, 0, 0, 0.25, 0, 0);
    }
    l.size = l.card ? 1 : clamp(l.w / 1280, 0.72, 1.3);
  });
  drawAllRopes(performance.now() / 1000);         // first frame (the only one with reduced motion)
}
const drawLayer = (l, time) => drawRoots(l.c, l.w, l.h, l.ropes, time + timeStart, l.size, l.card, l.m, l.pace);
function drawAllRopes(time) { ropeLayers.forEach((l) => drawLayer(l, time)); }
// The front roots are drawn every frame so they glide; the blurred layers take turns.
let rootsLast = 0, rootsTurn = 0, frameLast = 0, slowFrames = 0, lite = false;
function goLite() {
  lite = true;
  ropeLayers[1].maxRatio = 0.45;
  hero.classList.add("lite");
}
if ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4) goLite();
function animateRoots(now) {
  // slow device: draw sharp roots at a lower resolution and less often
  const gap = now - frameLast;
  frameLast = now;
  if (!lite && gap < 500) {
    slowFrames = gap > 34 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames > 45) { goLite(); layoutRopes(); }
  }
  if (now - rootsLast < (lite ? 30 : 11)) return;   // 60 a second (72 on 144 Hz screens), always evenly spaced
  rootsLast = now;
  drawLayer(ropeLayers[1], now / 1000);
  const turn = rootsTurn++ % 2;
  if (turn === 0 && !lite) drawLayer(ropeLayers[0], now / 1000);   // slow device: the blurred roots behind stay still
  if (turn === 1) drawLayer(ropeLayers[2], now / 1000);
}
layoutRopes();

// Runs only while the hero is on screen. The movement is the same speed on every
// screen: 60 steps a second, whether the display refreshes 60, 120 or 144 times.
const STEP_MS = 1000 / 60;
// draws the badge part-way between its last two steps, so it glides on fast screens too
function drawBetween(part) {
  if (part === 1) { draw(); return; }
  const all = [...pts, bottom], real = all.map((p) => [p.x, p.y]);
  all.forEach((p) => { p.x = p.px + (p.x - p.px) * part; p.y = p.py + (p.y - p.py) * part; });
  draw();
  all.forEach((p, i) => { [p.x, p.y] = real[i]; });
}
let looping = false, loopLast = 0, owed = 0;
function loop(now) {
  if (!heroVisible && !drag) { looping = false; return; }
  const gap = now - loopLast;
  loopLast = now;
  const steady = Math.abs(gap - STEP_MS) < 3;     // a normal 60 Hz screen: exactly one step a frame
  owed = steady ? STEP_MS : Math.min(owed + gap, STEP_MS * 3);
  while (owed >= STEP_MS) { step(); owed -= STEP_MS; }
  drawBetween(steady ? 1 : owed / STEP_MS);
  if (!reduceMotion) animateRoots(now);
  requestAnimationFrame(loop);
}
function startLoop() {
  if (looping) return;
  looping = true;
  loopLast = performance.now();
  requestAnimationFrame(loop);
}

function toLocal(e) {
  const r = hero.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

badge.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  badge.setPointerCapture(e.pointerId);
  const p = toLocal(e);
  const hole = pts[ROPE_SEGS];
  // how far down the badge the user grabbed it (0 = hole, 1 = bottom)
  const ax = bottom.x - hole.x, ay = bottom.y - hole.y;
  const t = clamp(((p.x - hole.x) * ax + (p.y - hole.y) * ay) / (ax * ax + ay * ay), 0, 1);
  const gx = hole.x + ax * t, gy = hole.y + ay * t;
  drag = { t, dx: p.x - gx, dy: p.y - gy };
  pointer = p;
  badge.classList.add("grab");
  hint.classList.add("gone");
});
badge.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const p = toLocal(e);
  // don't let the badge be thrown off the page
  const maxR = segLen * ROPE_SEGS + cardLen + 140;
  const dx = p.x - W / 2, dy = p.y - clipY;
  const d = Math.hypot(dx, dy);
  pointer = d > maxR ? { x: W / 2 + dx / d * maxR, y: clipY + dy / d * maxR } : p;
});
function release() {
  if (!drag) return;
  drag = null;
  badge.classList.remove("grab");
}
badge.addEventListener("pointerup", release);
badge.addEventListener("pointercancel", release);

layout();
// phones fire "resize" while scrolling (the address bar hides), so redo the layout only if the hero really changed
window.addEventListener("resize", () => {
  if (hero.clientWidth === W && hero.clientHeight === H) return;
  layout();
  layoutRopes();
});
new IntersectionObserver((entries) => {
  heroVisible = entries[entries.length - 1].isIntersecting;
  if (heroVisible) startLoop();
}).observe(hero);
if (reduceMotion) { step(); draw(); }
startLoop();
// the fonts change the strap text, so redraw once they load
document.fonts && document.fonts.ready.then(() => draw());

// ============ 6. WORK: ONE DESIGN AT A TIME ============
const masonry = document.getElementById("masonry");
const tiles = [...masonry.querySelectorAll(".tile")];
const showThumbs = document.getElementById("showThumbs");
const showCap = document.getElementById("showCap");
const showNum = document.getElementById("showNum");
const showTotal = document.getElementById("showTotal");
const showBar = document.getElementById("showBar");
const pad2 = (n) => String(n).padStart(2, "0");
let shown = [], showIndex = 0;

function goShow(i) {
  if (!shown.length) return;
  showIndex = (i + shown.length) % shown.length;
  shown.forEach((t, k) => t.classList.toggle("on", k === showIndex));
  const t = shown[showIndex];
  const cap = t.querySelector("figcaption");
  showCap.innerHTML = cap.innerHTML;
  showNum.textContent = pad2(showIndex + 1);
  showBar.style.width = `${((showIndex + 1) / shown.length) * 100}%`;
  [...showThumbs.children].forEach((b, k) => b.classList.toggle("active", k === showIndex));
  const active = showThumbs.children[showIndex];
  if (active) showThumbs.scrollTo({ left: active.offsetLeft - showThumbs.clientWidth / 2 + active.clientWidth / 2, behavior: "smooth" });
}

function setCategory(cat) {
  tiles.forEach((t) => { t.classList.toggle("hide", t.dataset.cat !== cat); t.classList.remove("on"); });
  shown = tiles.filter((t) => t.dataset.cat === cat);
  showTotal.textContent = pad2(shown.length);
  showThumbs.innerHTML = "";
  shown.forEach((t, k) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", t.querySelector("img").alt);
    const full = t.querySelector("img");
    const small = new Image();
    small.alt = "";
    small.loading = "lazy";
    small.decoding = "async";
    small.onerror = () => { small.onerror = null; small.src = full.src; };
    small.src = full.getAttribute("src").replace("images/web/", "images/thumb/");
    b.append(small);
    b.addEventListener("click", () => goShow(k));
    showThumbs.append(b);
  });
  goShow(0);
}
setCategory("uiux");

document.querySelectorAll("#filters button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelector("#filters .active").classList.remove("active");
    btn.classList.add("active");
    setCategory(btn.dataset.cat);
  });
});
document.getElementById("showPrev").addEventListener("click", () => goShow(showIndex - 1));
document.getElementById("showNext").addEventListener("click", () => goShow(showIndex + 1));

// swipe on phones
let swipeX = null;
masonry.addEventListener("pointerdown", (e) => (swipeX = e.clientX));
masonry.addEventListener("pointerup", (e) => {
  if (swipeX === null) return;
  const moved = e.clientX - swipeX;
  swipeX = null;
  if (Math.abs(moved) > 50) { masonry.dataset.swiped = "1"; goShow(showIndex + (moved < 0 ? 1 : -1)); }
});

// arrow keys move the showcase while it is on screen
document.addEventListener("keydown", (e) => {
  if (document.getElementById("lightbox").classList.contains("open")) return;
  const r = masonry.getBoundingClientRect();
  if (r.bottom < 0 || r.top > window.innerHeight) return;
  if (e.key === "ArrowRight") goShow(showIndex + 1);
  if (e.key === "ArrowLeft") goShow(showIndex - 1);
});

// ============ 7. ABOUT: WORDS LIGHT UP ============
const lead = document.getElementById("aboutLead");
lead.innerHTML = lead.textContent.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : `<span class="w">${w}</span>`)).join("");
const words = [...lead.querySelectorAll(".w")];
function updateLead() {
  const r = lead.getBoundingClientRect();
  const p = clamp((window.innerHeight * 0.85 - r.top) / (r.height + window.innerHeight * 0.35), 0, 1);
  const lit = Math.round(p * words.length);
  words.forEach((w, i) => w.classList.toggle("on", i < lit));
}

// ============ 8. SKILLS: THE ONE IN THE MIDDLE LIGHTS UP ============
const skills = [...document.querySelectorAll(".skill")];
function updateSkills() {
  const mid = window.innerHeight * 0.5;
  let best = null, bestD = Infinity;
  skills.forEach((s) => {
    const r = s.getBoundingClientRect();
    const d = Math.abs(r.top + r.height / 2 - mid);
    if (d < bestD) { bestD = d; best = s; }
  });
  skills.forEach((s) => s.classList.toggle("on", s === best && bestD < window.innerHeight * 0.4));
}

// ============ 8b. EXPERIENCE TIMELINE ============
const exp = document.getElementById("exp");
const expItems = [...exp.querySelectorAll(".exp__item")];
const expBar = document.getElementById("expBar");
function updateExp() {
  const r = exp.getBoundingClientRect(), mid = window.innerHeight * 0.6;
  if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
  const tops = expItems.map((it) => { const q = it.getBoundingClientRect(); return q.top + Math.min(q.height / 2, 120); });
  expBar.style.setProperty("--p", clamp((mid - r.top) / r.height, 0, 1).toFixed(4));
  expItems.forEach((it, i) => it.classList.toggle("on", tops[i] < mid));
}
exp.addEventListener("pointermove", (e) => {
  const card = e.target.closest(".exp__card");
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty("--mx", `${e.clientX - r.left}px`);
  card.style.setProperty("--my", `${e.clientY - r.top}px`);
});

// ============ 9. ONE SCROLL LOOP ============
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    updateLead();
    updateSkills();
    updateExp();
    ticking = false;
  });
}
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);
onScroll();

// ============ 10. LIGHTBOX ============
const lightbox = document.getElementById("lightbox");
const lbImg = document.getElementById("lbImg");
const lbCaption = document.getElementById("lbCaption");
let gallery = [], lbIndex = 0;

function showImage() {
  const item = gallery[lbIndex];
  lbImg.src = item.src;
  lbImg.alt = item.caption;
  lbCaption.textContent = `${item.caption}  ·  ${lbIndex + 1} / ${gallery.length}`;
}
function openGallery(items, i) {
  gallery = items;
  lbIndex = i;
  showImage();
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
}
function closeLightbox() {
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
}
function moveLightbox(s) {
  lbIndex = (lbIndex + s + gallery.length) % gallery.length;
  showImage();
}
masonry.addEventListener("click", (e) => {
  if (masonry.dataset.swiped) { delete masonry.dataset.swiped; return; }
  const tile = e.target.closest(".tile");
  if (!tile || !e.target.closest("img")) return;
  // gallery = this category in sequence
  const items = shown.map((t) => ({ src: t.querySelector("img").src, caption: t.querySelector("figcaption").firstChild.textContent.trim() }));
  openGallery(items, shown.indexOf(tile));
});
lightbox.querySelector(".lb-close").addEventListener("click", closeLightbox);
lightbox.querySelector(".lb-prev").addEventListener("click", () => moveLightbox(-1));
lightbox.querySelector(".lb-next").addEventListener("click", () => moveLightbox(1));
lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener("keydown", (e) => {
  if (!lightbox.classList.contains("open")) return;
  if (e.key === "ArrowRight") moveLightbox(1);
  if (e.key === "ArrowLeft") moveLightbox(-1);
  if (e.key === "Escape") closeLightbox();
});
let lbStartX = null;
lightbox.addEventListener("pointerdown", (e) => (lbStartX = e.clientX));
lightbox.addEventListener("pointerup", (e) => {
  if (lbStartX === null) return;
  const moved = e.clientX - lbStartX;
  if (Math.abs(moved) > 50) moveLightbox(moved < 0 ? 1 : -1);
  lbStartX = null;
});

// ============ 11. 3D MODEL SWITCHER ============
const viewer = document.getElementById("modelViewer");
// the 3D viewer is a big download, so fetch it only when the visitor gets near this section
new IntersectionObserver((entries, obs) => {
  if (!entries.some((e) => e.isIntersecting)) return;
  obs.disconnect();
  const s = document.createElement("script");
  s.type = "module";
  s.crossOrigin = "anonymous";
  s.integrity = "sha384-Ftcjj/GNLxPvzNDftO/oryXB9aGxsGZY9JGqsXG0uUKgQDl9RfDgsx9NJ/4IVNPe";   // blocks the file if anyone changes it
  s.src = "https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js";
  document.head.append(s);
}, { rootMargin: "900px 0px" }).observe(viewer);
const modelProgress = document.getElementById("modelProgress");
viewer.addEventListener("progress", (e) => {
  const p = e.detail.totalProgress;
  modelProgress.style.width = `${p * 100}%`;
  modelProgress.parentElement.classList.toggle("done", p === 1);
});
viewer.addEventListener("load", () => {             // every model starts from its front
  viewer.resetTurntableRotation(0);
  viewer.cameraOrbit = "auto auto auto";
  viewer.jumpCameraToGoal();
});
const modelBtns = [...document.querySelectorAll("#modelList button")];
const viewerWin = document.getElementById("viewerWin");
let modelIndex = 0;

function showModel(i) {
  modelIndex = (i + modelBtns.length) % modelBtns.length;
  const btn = modelBtns[modelIndex];
  viewer.setAttribute("src", btn.dataset.model);
  modelBtns.forEach((b) => b.classList.toggle("active", b === btn));
  document.getElementById("modelName").textContent = btn.lastChild.textContent.trim();
  document.getElementById("modelCat").textContent = btn.dataset.cat;
  document.getElementById("modelNum").textContent = String(modelIndex + 1).padStart(2, "0");
  // keep the chosen model visible in the list (it scrolls sideways on phones)
  const list = btn.parentElement;
  if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: btn.offsetLeft - 8, behavior: "smooth" });
}
modelBtns.forEach((btn, i) => btn.addEventListener("click", () => showModel(i)));
document.getElementById("modelPrev").addEventListener("click", () => showModel(modelIndex - 1));
document.getElementById("modelNext").addEventListener("click", () => showModel(modelIndex + 1));

const btnRotate = document.getElementById("btnRotate");
btnRotate.addEventListener("click", () => {
  const on = !viewer.hasAttribute("auto-rotate");
  viewer.toggleAttribute("auto-rotate", on);
  btnRotate.classList.toggle("on", on);
  btnRotate.setAttribute("aria-pressed", on);
});
document.getElementById("btnReset").addEventListener("click", () => {
  viewer.cameraOrbit = "auto auto auto";
  viewer.cameraTarget = "auto auto auto";
  viewer.fieldOfView = "auto";
  if (viewer.jumpCameraToGoal) viewer.jumpCameraToGoal();
});
const btnFull = document.getElementById("btnFull");
btnFull.addEventListener("click", () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (viewerWin.requestFullscreen) viewerWin.requestFullscreen();
});
document.addEventListener("fullscreenchange", () => btnFull.classList.toggle("on", document.fullscreenElement === viewerWin));
// ============ 12. DECAL MAP SWITCHER ============
document.querySelectorAll(".decal").forEach((card) => {
  const img = card.querySelector("img");
  card.querySelectorAll(".maps button").forEach((btn) => {
    btn.addEventListener("click", () => {
      img.src = `images/decals/${card.dataset.decal}-${btn.dataset.map}.jpg`;
      card.querySelector(".maps .active").classList.remove("active");
      btn.classList.add("active");
    });
  });
});

// ============ 13. SMALL RED DOT THAT FOLLOWS THE MOUSE ============
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const dot = document.createElement("div");
  dot.className = "cursor-dot";
  document.body.append(dot);
  let x = -100, y = -100, dx = -100, dy = -100, moving = false;
  document.addEventListener("pointermove", (e) => {
    x = e.clientX;
    y = e.clientY;
    dot.classList.add("on");
    if (!moving) { moving = true; requestAnimationFrame(follow); }
  });
  document.addEventListener("pointerleave", () => dot.classList.remove("on"));
  document.addEventListener("mouseover", (e) => {
    dot.classList.toggle("big", !!e.target.closest("a, button, .tile, .badge"));
  });
  function follow() {
    dx += (x - dx) * (reduceMotion ? 1 : 0.35);
    dy += (y - dy) * (reduceMotion ? 1 : 0.35);
    dot.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    moving = Math.abs(x - dx) + Math.abs(y - dy) > 0.2;   // rest when the mouse rests
    if (moving) requestAnimationFrame(follow);
  }
}

// ============ 14. DOT PARTICLES ============
// A field of small dots that breathes slowly and moves away from the mouse.
// Each field only runs while its section is on the screen.
const dotFields = [];
function dotField(section, { clearTo = 0, onGreen = false } = {}) {
  const cv = document.createElement("canvas");
  cv.className = "dots";
  cv.setAttribute("aria-hidden", "true");
  section.classList.add("has-dots");
  section.prepend(cv);
  const c = cv.getContext("2d");
  const LEVELS = 6, REACH = 120;
  let W = 0, H = 0, gap = 26, cols = 0, rows = 0, dots = [], paint = {};
  let near = false, raf = 0, last = 0, mx = -1e4, my = -1e4, wake = 0;
  let cost = 0, drawn = 0, still = reduceMotion;

  function recolour() {
    paint = onGreen
      ? { base: "0,0,0", max: 0.3, hot: "rgba(255,255,255,0.95)", spark: "rgba(255,255,255,0.75)" }
      : { base: dark ? "255,255,255" : "11,11,11", max: dark ? 0.36 : 0.34, hot: dark ? "#2fd47c" : "#179a55", spark: dark ? "#ff3b47" : "#e11d2e" };
    if (W) frame(performance.now(), true);
  }
  function build() {
    const w = section.clientWidth, h = section.clientHeight;
    if (w === W && Math.abs(h - H) < 70) return;      // the skills list grows and shrinks a little by itself
    W = w; H = h;
    gap = W < 760 ? 24 : 28;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.width = `${W}px`;
    cv.style.height = `${H}px`;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / gap);
    rows = Math.ceil(H / gap);
    dots = [];
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const x = (q + 0.5) * W / cols, y = (r + 0.5) * gap;
      const edge = onGreen ? 1 : clamp(Math.min(y, H - y) / 170, 0, 1);            // fades out at the top and bottom
      const side = clearTo ? (W > 1000 ? 0.4 + 0.6 * clamp((x / W - clearTo) / 0.15, 0, 1) : 0.55) : 1;   // softer behind the text
      dots.push({ x, y, ox: 0, oy: 0, vx: 0, vy: 0, k: edge * side, spark: side === 1 && edge > 0.5 && (r * 31 + q * 17 + ((r * q) % 7) * 5) % 43 === 0 });
    }
    frame(performance.now(), true);
  }
  function frame(now, once) {
    const box = section.getBoundingClientRect();
    const r0 = still ? 0 : clamp(Math.floor((-box.top - 160) / gap), 0, rows);       // only the rows on the screen
    const r1 = still ? rows : clamp(Math.ceil((innerHeight - box.top + 160) / gap), 0, rows);
    const step = once ? 0 : clamp((now - last) / 16.7, 0.5, 2.2);
    const t = still ? 0 : now / 1000;
    const px = mx - box.left, py = my - box.top;
    const base = Array.from({ length: LEVELS }, () => new Path2D()), hot = new Path2D(), spark = new Path2D();
    const damp = Math.pow(0.86, step);
    for (let i = r0 * cols; i < r1 * cols; i++) {
      const d = dots[i];
      if (d.k < 0.03) continue;
      const dx = d.x + d.ox - px, dy = d.y + d.oy - py, dist = Math.hypot(dx, dy);
      const pull = dist < REACH ? 1 - dist / REACH : 0;
      if (step) {
        const push = pull * pull * 2.6 / (dist || 1);
        d.vx = (d.vx + (dx * push - d.ox * 0.045) * step) * damp;
        d.vy = (d.vy + (dy * push - d.oy * 0.045) * step) * damp;
        d.ox += d.vx * step;
        d.oy += d.vy * step;
      }
      const wave = 0.5 + 0.5 * Math.sin(d.x * 0.011 + d.y * 0.007 - t * 0.9) * Math.cos(d.y * 0.012 - d.x * 0.004 + t * 0.5);
      const x = d.x + d.ox, y = d.y + d.oy + (wave - 0.5) * 7;
      const big = pull > 0.12;
      const size = 1 + wave * 0.7 + pull * 1.5 + (d.spark ? 0.5 : 0);
      const path = big ? hot : d.spark ? spark : base[Math.min(LEVELS - 1, Math.floor(d.k * (0.3 + 0.7 * wave) * LEVELS))];
      path.moveTo(x + size, y);
      path.arc(x, y, size, 0, 6.2832);
    }
    c.clearRect(0, r0 * gap - 200, W, (r1 - r0) * gap + 400);
    base.forEach((p, i) => { c.fillStyle = `rgba(${paint.base},${(paint.max * (i + 0.7) / LEVELS).toFixed(3)})`; c.fill(p); });
    c.fillStyle = paint.spark; c.fill(spark);
    c.fillStyle = paint.hot; c.fill(hot);
  }
  function loop(now) {
    if (!near || !W || still) { raf = 0; return; }
    raf = requestAnimationFrame(loop);
    if (now > wake && now - last < 30) return;        // half speed while the mouse is away
    const t0 = performance.now();
    frame(now, false);
    last = now;
    cost += performance.now() - t0;
    if (++drawn === 60) { if (cost / 60 > 8) { still = true; frame(now, true); } cost = drawn = 0; }   // slow device: the dots stay still
  }
  new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    if (!near) {                                       // off the screen: give the memory back
      W = H = cv.width = cv.height = 0;
      cv.style.width = cv.style.height = "0";
      dots = [];
      return;
    }
    build();
    if (still) frame(performance.now(), true);
    else if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }, { rootMargin: "120px 0px" }).observe(section);
  let wait = 0;
  new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => near && build(), 180); }).observe(section);
  section.addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; wake = performance.now() + 1500; }, { passive: true });
  ["pointerleave", "pointercancel"].forEach((n) => section.addEventListener(n, () => { mx = my = -1e4; }));
  recolour();
  dotFields.push({ recolour });
}
dotField(document.getElementById("about"), { clearTo: 0.46 });          // text ends at about 46% of the width
dotField(document.getElementById("skills"), { clearTo: 0.62 });
dotField(document.getElementById("contact"), { onGreen: true });

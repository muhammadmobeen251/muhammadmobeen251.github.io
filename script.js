// =========================================================
// Muhammad Mobeen · Portfolio script (lanyard design)
// =========================================================
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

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
  ctx.strokeStyle = "#050505";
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

function loop() {
  if (heroVisible || drag) {
    step();
    draw();
  }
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
window.addEventListener("resize", layout);
new IntersectionObserver(([entry]) => (heroVisible = entry.isIntersecting)).observe(hero);
if (reduceMotion) { step(); draw(); }
requestAnimationFrame(loop);
// the fonts change the strap text, so redraw once they load
document.fonts && document.fonts.ready.then(() => draw());

// ============ 6. WORK: MASONRY + FILTERS + PARALLAX ============
const masonry = document.getElementById("masonry");
const tiles = [...masonry.querySelectorAll(".tile")];
let cols = [];

let currentCat = "uiux";
// Game UI comes in pairs (screen + its mockup), so it uses 2 columns to keep each pair side by side
const colCount = () => (window.innerWidth <= 760 || currentCat === "game" ? 2 : 3);
function buildMasonry() {
  const n = colCount();
  cols.forEach((c) => c.remove());
  cols = Array.from({ length: n }, () => {
    const c = document.createElement("div");
    c.className = "masonry__col";
    masonry.append(c);
    return c;
  });
  const shown = tiles.filter((t) => !t.classList.contains("hide"));
  shown.forEach((t, i) => cols[i % n].append(t));
  tiles.filter((t) => t.classList.contains("hide")).forEach((t) => cols[0].append(t));
}
buildMasonry();
let lastCols = cols.length;
window.addEventListener("resize", () => {
  const n = colCount();
  if (n !== lastCols) { lastCols = n; buildMasonry(); }
});

document.querySelectorAll("#filters button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelector("#filters .active").classList.remove("active");
    btn.classList.add("active");
    const cat = (currentCat = btn.dataset.cat);
    tiles.forEach((t) => t.classList.toggle("hide", cat !== "all" && t.dataset.cat !== cat));
    buildMasonry();
    lastCols = cols.length;
  });
});

function updateParallax() {
  if (reduceMotion || !cols.length) return;
  const r = masonry.getBoundingClientRect();
  const p = clamp((window.innerHeight - r.top) / (window.innerHeight + r.height), 0, 1) - 0.5;
  // no parallax for the Game UI pairs, so each screen stays level with its mockup
  const speeds = currentCat === "game" ? [0, 0, 0] : [-60, 60, -30];
  cols.forEach((c, i) => (c.style.transform = `translateY(${p * speeds[i % 3]}px)`));
}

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

// ============ 9. ONE SCROLL LOOP ============
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    updateParallax();
    updateLead();
    updateSkills();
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
  const tile = e.target.closest(".tile");
  if (!tile) return;
  // gallery = visible tiles in reading order
  const shown = tiles.filter((t) => !t.classList.contains("hide"));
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
const modelProgress = document.getElementById("modelProgress");
viewer.addEventListener("progress", (e) => {
  const p = e.detail.totalProgress;
  modelProgress.style.width = `${p * 100}%`;
  modelProgress.parentElement.classList.toggle("done", p === 1);
});
const modelBtns = [...document.querySelectorAll("#modelList button")];
const viewerWin = document.getElementById("viewerWin");
let modelIndex = 0;

function showModel(i) {
  modelIndex = (i + modelBtns.length) % modelBtns.length;
  const btn = modelBtns[modelIndex];
  viewer.src = btn.dataset.model;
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
  let x = -100, y = -100, dx = -100, dy = -100;
  document.addEventListener("pointermove", (e) => {
    x = e.clientX;
    y = e.clientY;
    dot.classList.add("on");
  });
  document.addEventListener("pointerleave", () => dot.classList.remove("on"));
  document.addEventListener("mouseover", (e) => {
    dot.classList.toggle("big", !!e.target.closest("a, button, .tile, .badge"));
  });
  (function follow() {
    dx += (x - dx) * (reduceMotion ? 1 : 0.35);
    dy += (y - dy) * (reduceMotion ? 1 : 0.35);
    dot.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    requestAnimationFrame(follow);
  })();
}






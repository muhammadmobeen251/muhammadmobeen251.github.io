// ============ 1. MOBILE MENU ============
const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");

menuBtn.addEventListener("click", () => {
  navLinks.classList.toggle("open");
  menuBtn.classList.toggle("open");
});

// Close the menu after clicking a link
navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuBtn.classList.remove("open");
  });
});

// ============ 2. BLUE WAVE LINES IN THE HERO ============
// We draw several sine waves on a <canvas> and move them a little every frame.
const canvas = document.getElementById("waveCanvas");
const ctx = canvas.getContext("2d");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function resizeCanvas() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = canvas.offsetWidth * ratio;
  canvas.height = canvas.offsetHeight * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0); // draw in normal CSS pixels
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

function drawWaves(time) {
  const w = canvas.offsetWidth;
  const h = canvas.offsetHeight;
  ctx.clearRect(0, 0, w, h);

  // 6 lines, each a bit different in height, speed and color
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    const baseY = h * 0.55 + i * 18;
    const amplitude = 40 + i * 8;
    const speed = time * 0.0004 * (1 + i * 0.15);

    for (let x = 0; x <= w; x += 8) {
      const y = baseY + Math.sin(x * 0.004 + speed + i) * amplitude
                      + Math.sin(x * 0.009 - speed * 1.3) * (amplitude * 0.3);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    const alpha = 0.5 - i * 0.07;
    ctx.strokeStyle = i % 2 ? `rgba(47, 191, 143, ${alpha})` : `rgba(20, 120, 92, ${alpha})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  if (!reduceMotion) requestAnimationFrame(drawWaves);
}
requestAnimationFrame(drawWaves);

// ============ 3. SCROLL ANIMATION + COUNTING STATS ============
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("visible");
      observer.unobserve(entry.target); // animate only once
    });
  },
  { threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

// Count each number up from 0 to its data-target
function countUp(el) {
  const target = Number(el.dataset.target);
  const start = performance.now();
  function step(now) {
    const progress = Math.min((now - start) / 1500, 1); // 1.5 seconds
    el.textContent = Math.round(target * progress);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
document.querySelectorAll(".count").forEach(countUp);

// ============ 4. SKILL TABS ============
// Each tab button shows the slider whose id matches data-panel
const tabs = document.querySelectorAll(".skill-tabs button");
tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    document.querySelectorAll(".slider").forEach((s) => s.classList.remove("active"));
    document.getElementById(tab.dataset.panel).classList.add("active");
  });
});

// ============ 5. SLIDERS ============
// Turns every .slider into a slideshow with arrows, counter, thumbnails and swipe.
const sliders = {};

document.querySelectorAll(".slider").forEach((slider) => {
  const stage = slider.querySelector(".slider-stage");
  const slides = [...stage.querySelectorAll("figure")];
  let index = 0;

  // Wrap the stage in a "viewport" that hides the slides that are off-screen
  const viewport = document.createElement("div");
  viewport.className = "slider-viewport";
  stage.before(viewport);
  viewport.append(stage);

  // Arrow buttons and the "1 / 6" counter
  viewport.insertAdjacentHTML("beforeend", `
    <button class="slide-btn prev" aria-label="Previous">‹</button>
    <button class="slide-btn next" aria-label="Next">›</button>
    <span class="slide-count"></span>`);
  const counter = viewport.querySelector(".slide-count");

  // A small thumbnail for every slide
  const thumbs = document.createElement("div");
  thumbs.className = "slide-thumbs";
  slides.forEach((fig, i) => {
    const btn = document.createElement("button");
    btn.setAttribute("aria-label", `Show image ${i + 1}`);
    btn.innerHTML = `<img src="${fig.querySelector("img").src}" alt="" loading="lazy">`;
    btn.addEventListener("click", () => goTo(i));
    thumbs.append(btn);
  });
  slider.append(thumbs);

  function goTo(i) {
    index = (i + slides.length) % slides.length; // wraps around at both ends
    viewport.scrollLeft = 0; // safety: keep the frame from drifting sideways
    stage.style.transform = `translateX(-${index * 100}%)`;
    counter.textContent = `${index + 1} / ${slides.length}`;
    thumbs.querySelectorAll("button").forEach((b, n) => b.classList.toggle("active", n === index));
    // Scroll only the thumbnail strip (not the whole page) to show the active thumbnail
    const thumb = thumbs.children[index];
    thumbs.scrollTo({ left: thumb.offsetLeft - thumbs.clientWidth / 2 + thumb.offsetWidth / 2, behavior: "smooth" });
  }

  viewport.querySelector(".prev").addEventListener("click", () => goTo(index - 1));
  viewport.querySelector(".next").addEventListener("click", () => goTo(index + 1));

  // Swipe on phones (and drag with a mouse)
  let startX = null;
  stage.addEventListener("pointerdown", (e) => (startX = e.clientX));
  stage.addEventListener("pointerup", (e) => {
    if (startX === null) return;
    const moved = e.clientX - startX;
    if (Math.abs(moved) > 50) goTo(index + (moved < 0 ? 1 : -1));
    else if (e.target.tagName === "IMG") openLightbox(slider.id, index); // a tap opens full size
    startX = null;
  });

  goTo(0);
  sliders[slider.id] = { slides, goTo: (i) => goTo(i), get index() { return index; } };
});

// ============ 6. LIGHTBOX (full-size view) ============
const lightbox = document.getElementById("lightbox");
const lbImg = document.getElementById("lbImg");
const lbCaption = document.getElementById("lbCaption");
let lbSlider = null;
let lbIndex = 0;

function showLightboxImage() {
  const fig = sliders[lbSlider].slides[lbIndex];
  lbImg.src = fig.querySelector("img").src;
  lbImg.alt = fig.querySelector("img").alt;
  lbCaption.textContent = `${fig.querySelector("figcaption").textContent}  ·  ${lbIndex + 1} / ${sliders[lbSlider].slides.length}`;
}

function openLightbox(sliderId, i) {
  lbSlider = sliderId;
  lbIndex = i;
  showLightboxImage();
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
}

function closeLightbox() {
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
  sliders[lbSlider].goTo(lbIndex); // keep the slider on the same image
}

function moveLightbox(step) {
  const total = sliders[lbSlider].slides.length;
  lbIndex = (lbIndex + step + total) % total;
  showLightboxImage();
}

lightbox.querySelector(".lb-close").addEventListener("click", closeLightbox);
lightbox.querySelector(".lb-prev").addEventListener("click", () => moveLightbox(-1));
lightbox.querySelector(".lb-next").addEventListener("click", () => moveLightbox(1));
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) closeLightbox(); // click the dark background to close
});

// Keyboard: arrows move, Escape closes
document.addEventListener("keydown", (e) => {
  if (lightbox.classList.contains("open")) {
    if (e.key === "ArrowRight") moveLightbox(1);
    if (e.key === "ArrowLeft") moveLightbox(-1);
    if (e.key === "Escape") closeLightbox();
    return;
  }
  const active = document.querySelector(".slider.active");
  const workTop = document.getElementById("work").getBoundingClientRect();
  const workOnScreen = workTop.top < window.innerHeight && workTop.bottom > 0;
  if (active && workOnScreen) {
    const s = sliders[active.id];
    if (e.key === "ArrowRight") s.goTo(s.index + 1);
    if (e.key === "ArrowLeft") s.goTo(s.index - 1);
  }
});

// ============ 7. 3D MODEL SWITCHER ============
const viewer = document.getElementById("modelViewer");
const progressBar = document.getElementById("modelProgress");

// model-viewer reports download progress from 0 to 1
viewer.addEventListener("progress", (e) => {
  const p = e.detail.totalProgress;
  progressBar.style.width = `${p * 100}%`;
  progressBar.parentElement.classList.toggle("done", p === 1);
});
document.querySelectorAll(".model-list button").forEach((btn) => {
  btn.addEventListener("click", () => {
    viewer.src = btn.dataset.model;
    document.querySelector(".model-list button.active").classList.remove("active");
    btn.classList.add("active");
  });
});

// ============ 8. DECAL MAP SWITCHER ============
// Clicking Color / Normal / Opacity swaps the image to that texture map.
document.querySelectorAll(".decal").forEach((card) => {
  const img = card.querySelector("img");
  const name = card.dataset.decal; // e.g. "fp-single"

  card.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      img.src = `images/decals/${name}-${btn.dataset.map}.jpg`;
      card.querySelector("button.active").classList.remove("active");
      btn.classList.add("active");
    });
  });
});

// ============ 9. NEON LIGHT THAT FOLLOWS THE MOUSE ============
// Only on devices with a real mouse; phones skip it.
if (window.matchMedia("(hover: hover)").matches && !reduceMotion) {
  const glow = document.createElement("div");
  glow.className = "cursor-glow";
  document.body.append(glow);
  document.addEventListener("pointermove", (e) => {
    glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  });
}

// ============ 10. FOOTER YEAR ============
document.getElementById("year").textContent = new Date().getFullYear();


/* ============ GREEN LIGHTNING IN THE BACKGROUND ============ */
// Bright, irregular storm: random gaps (sometimes quick, sometimes a long pause), random start points
// and angles, random thickness. Each bolt flashes on/off like real lightning, plus some sheet flashes.
(() => {
  const cv = document.getElementById("bgLightning");
  if (!cv || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ctx = cv.getContext("2d");
  const rnd = (a, b) => a + Math.random() * (b - a);
  let W = 0, H = 0, bolts = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  // jagged path from (x, y) along angle 'ang' (radians from straight down), with random branches
  function makeBolt(x, y, len, width, ang, depth) {
    const pts = [[x, y]];
    const steps = Math.floor(rnd(10, 26));
    const seg = len / steps;
    const branches = [];
    let px = x, py = y, a = ang;
    for (let i = 1; i <= steps; i++) {
      a = ang + rnd(-0.75, 0.75);                         // every kink points a different way
      px += Math.sin(a) * seg * rnd(0.6, 1.4);
      py += Math.cos(a) * seg * rnd(0.6, 1.4);
      pts.push([px, py]);
      if (depth < 2 && Math.random() < (depth ? 0.12 : 0.22)) {
        branches.push(makeBolt(px, py, len * rnd(0.15, 0.45), width * 0.5, ang + rnd(-1.1, 1.1), depth + 1));
      }
    }
    return { pts, width, branches };
  }

  // Real lightning: the bolt flashes in, vanishes, comes back on the same path a few times
  // (return strokes), then fades out. Each bolt gets its own random on/off timeline in ms.
  function timeline() {
    const t = [["on", rnd(120, 260)]];
    const strokes = Math.floor(rnd(1, 4));               // 1-3 return strokes
    for (let k = 0; k < strokes; k++) {
      t.push(["off", rnd(140, 380)]);
      t.push(["on", rnd(90, 220)]);
    }
    t.push(["fade", rnd(500, 1100)]);
    return t;
  }

  function alphaAt(b, now) {
    let t = now - b.start;
    for (const [state, dur] of b.tl) {
      if (t < dur) {
        if (state === "on") return rnd(0.85, 1);
        if (state === "off") return 0;
        return 1 - t / dur;                               // fade
      }
      t -= dur;
    }
    return -1;                                            // finished
  }

  function addBolt() {
    const fromSide = Math.random() < 0.25;              // some strikes enter from the left/right edge
    const x = fromSide ? (Math.random() < 0.5 ? -20 : W + 20) : rnd(0.03, 0.97) * W;
    const y = fromSide ? rnd(0, 0.5) * H : -20;
    const ang = fromSide ? (x < 0 ? rnd(0.6, 1.4) : rnd(-1.4, -0.6)) : rnd(-0.45, 0.45);
    bolts.push({
      bolt: makeBolt(x, y, H * rnd(0.35, 1.05), rnd(2.2, 4.6), ang, 0),
      start: performance.now(),
      tl: timeline(),
      glow: rnd(0.6, 1),
    });
  }

  function storm() {
    const r = Math.random();
    if (r < 0.12) {
      sheets.push({ start: performance.now(), tl: timeline(), glow: rnd(0.4, 0.8) });  // sheet lightning: glow only
    } else {
      addBolt();
      const extra = r > 0.82 ? Math.floor(rnd(1, 3)) : 0; // sometimes a second/third strike nearby in time
      for (let k = 0; k < extra; k++) setTimeout(addBolt, rnd(500, 1600));
    }
    // irregular gaps: sometimes quick, usually a few seconds, sometimes a long quiet spell
    const gap = Math.random() < 0.2 ? rnd(1800, 3200) : Math.random() < 0.7 ? rnd(3500, 7500) : rnd(8000, 14000);
    setTimeout(storm, gap);
  }

  function drawBolt(b, a) {
    ctx.beginPath();
    b.pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // wide green glow pass
    ctx.shadowBlur = 30;
    ctx.shadowColor = `rgba(60, 255, 170, ${a * 0.6})`;
    ctx.strokeStyle = `rgba(60, 230, 160, ${a * 0.5})`;
    ctx.lineWidth = b.width * 2.8;
    ctx.stroke();
    // bright near-white core
    ctx.shadowBlur = 14;
    ctx.strokeStyle = `rgba(215, 255, 235, ${a * 0.7})`;
    ctx.lineWidth = b.width * 1.2;
    ctx.stroke();
    b.branches.forEach((br) => drawBolt(br, a * 0.8));
  }

  let sheets = [];
  function frame(now) {
    ctx.clearRect(0, 0, W, H);
    let flash = 0;
    const live = [];
    bolts.forEach((b) => {
      const a = alphaAt(b, now);
      if (a < 0) return;
      live.push([b, a]);
      flash = Math.max(flash, a * b.glow);
    });
    sheets = sheets.filter((s) => {
      const a = alphaAt(s, now);
      if (a < 0) return false;
      flash = Math.max(flash, a * s.glow);
      return true;
    });
    if (flash > 0) {                                      // sky lights up only while a stroke is on
      ctx.fillStyle = `rgba(47, 210, 150, ${0.1 * flash})`;
      ctx.fillRect(0, 0, W, H);
    }
    live.forEach(([b, a]) => a > 0 && drawBolt(b.bolt, a));
    bolts = live.map(([b]) => b);
    requestAnimationFrame(frame);
  }
  setTimeout(storm, rnd(400, 1500));
  requestAnimationFrame(frame);
})();
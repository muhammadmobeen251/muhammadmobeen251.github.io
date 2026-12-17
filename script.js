// =========================================================
// Muhammad Mobeen · Portfolio script
// =========================================================
const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

// ============ 1. WELCOME SCREEN ============
// "Welcome" hides the intro and starts the hero animation.
const introBtn = document.getElementById("introBtn");
function enterSite() {
  root.classList.add("entered");
  window.scrollTo(0, 0);
}
introBtn.addEventListener("click", enterSite);
document.addEventListener("keydown", (e) => {
  if (!root.classList.contains("entered") && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    enterSite();
  }
});

// ============ 2. YEAR ============
document.querySelectorAll(".year").forEach((el) => (el.textContent = new Date().getFullYear()));

// ============ 3. MOBILE MENU ============
const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");
menuBtn.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  menuBtn.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", open);
});
navLinks.querySelectorAll("a").forEach((link) =>
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuBtn.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", false);
  })
);

// ============ 4. NAV: GLASS ON SCROLL + ACTIVE LINK ============
const nav = document.getElementById("nav");
const navAnchors = [...navLinks.querySelectorAll("a")];
const spy = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navAnchors.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${entry.target.id}`));
  });
}, { rootMargin: "-45% 0px -50% 0px" });
document.querySelectorAll("main section[id]").forEach((sec) => spy.observe(sec));

// ============ 5. FADE-UP ON SCROLL ============
const revealer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("visible");
    revealer.unobserve(entry.target);
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((el) => revealer.observe(el));

// ============ 6. COUNTING STATS ============
function countUp(el) {
  const target = Number(el.dataset.target);
  const start = performance.now();
  function step(now) {
    const p = Math.min((now - start) / 1500, 1);
    el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
const counter = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.querySelectorAll(".count").forEach(countUp);
    counter.unobserve(entry.target);
  });
}, { threshold: 0.4 });
counter.observe(document.getElementById("stats"));

// ============ 7. HERO: FLOWING NEON LINES ============
// Thin sine-wave lines drawn on a canvas; CSS blurs them and adds the neon glow.
const hero = document.getElementById("home");
const linesCanvas = document.getElementById("heroLines");
const lctx = linesCanvas.getContext("2d");
let linesW = 0;
let linesH = 0;
let heroOnScreen = true;

function sizeLines() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  linesW = linesCanvas.offsetWidth;
  linesH = linesCanvas.offsetHeight;
  linesCanvas.width = linesW * ratio;
  linesCanvas.height = linesH * ratio;
  lctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function drawLines(time) {
  lctx.clearRect(0, 0, linesW, linesH);
  const count = linesW < 700 ? 11 : 18;          // fewer lines on phones
  for (let i = 0; i < count; i++) {
    const k = i / (count - 1);                    // 0 → 1 from top line to bottom line
    const middle = Math.sin(k * Math.PI);         // 0 at the edges, 1 in the middle
    const baseY = linesH * (0.28 + k * 0.5);
    const amp = 28 + 46 * middle;
    const t = time * 0.00022 * (1 + k * 0.6);
    lctx.beginPath();
    for (let x = 0; x <= linesW + 10; x += 10) {
      const y = baseY
        + Math.sin(x * 0.0034 + t + i * 0.42) * amp
        + Math.sin(x * 0.008 - t * 1.4 + i) * amp * 0.35;
      if (x === 0) lctx.moveTo(x, y);
      else lctx.lineTo(x, y);
    }
    const alpha = 0.12 + 0.55 * middle * middle;  // the middle lines glow most
    lctx.strokeStyle = i % 3 === 0 ? `rgba(62, 240, 168, ${alpha})` : `rgba(23, 181, 125, ${alpha * 0.8})`;
    lctx.lineWidth = i % 3 === 0 ? 1.2 : 0.8;
    lctx.stroke();
  }
}

function linesLoop(time) {
  if (heroOnScreen) drawLines(time);
  requestAnimationFrame(linesLoop);
}

sizeLines();
window.addEventListener("resize", sizeLines);
new IntersectionObserver(([entry]) => (heroOnScreen = entry.isIntersecting)).observe(hero);
if (reduceMotion) drawLines(0);                   // still picture for reduced motion
else requestAnimationFrame(linesLoop);

// ============ 7b. SMALL NEON CIRCLE THAT FOLLOWS THE MOUSE ============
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
    dot.classList.toggle("big", !!e.target.closest("a, button, .slider-stage img, .chip, .svc-pill"));
  });

  // the circle glides after the mouse instead of jumping
  (function follow() {
    dx += (x - dx) * (reduceMotion ? 1 : 0.35);
    dy += (y - dy) * (reduceMotion ? 1 : 0.35);
    dot.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    requestAnimationFrame(follow);
  })();
}

// ============ 8. APPROACH: WORDS LIGHT UP ============
const statement = document.getElementById("approach");
const statementText = document.getElementById("statementText");
[...statementText.childNodes].forEach((node) => {
  if (node.nodeType === Node.TEXT_NODE) {
    const frag = document.createDocumentFragment();
    node.textContent.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) frag.append(part);
      else {
        const span = document.createElement("span");
        span.className = "w";
        span.textContent = part;
        frag.append(span);
      }
    });
    node.replaceWith(frag);
  } else {
    node.classList.add("w");               // the italic accent word
  }
});
const words = [...statementText.querySelectorAll(".w")];

function updateStatement() {
  const r = statement.getBoundingClientRect();
  const total = statement.offsetHeight - window.innerHeight;
  const p = clamp(-r.top / (total * 0.85), 0, 1);
  const lit = Math.round(p * words.length);
  words.forEach((w, i) => w.classList.toggle("on", i < lit));
}

// Lightbox elements (used by the sliders below and section 12)
const lightbox = document.getElementById("lightbox");
const lbImg = document.getElementById("lbImg");
const lbCaption = document.getElementById("lbCaption");

// ============ 9. WORK: SKILL TABS + SLIDERS ============
// Each tab shows the slider whose id matches data-panel
const tabs = document.querySelectorAll(".skill-tabs button");
tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    document.querySelectorAll(".slider").forEach((s) => s.classList.remove("active"));
    document.getElementById(tab.dataset.panel).classList.add("active");
  });
});

// Turns every .slider into a slideshow with arrows, counter, thumbnails and swipe
const sliders = {};
document.querySelectorAll(".slider").forEach((slider) => {
  const stage = slider.querySelector(".slider-stage");
  const slides = [...stage.querySelectorAll("figure")];
  let index = 0;

  const viewport = document.createElement("div");
  viewport.className = "slider-viewport";
  stage.before(viewport);
  viewport.append(stage);
  viewport.insertAdjacentHTML("beforeend", `
    <button class="slide-btn prev" aria-label="Previous">‹</button>
    <button class="slide-btn next" aria-label="Next">›</button>
    <span class="slide-count"></span>`);
  const count = viewport.querySelector(".slide-count");

  const thumbs = document.createElement("div");
  thumbs.className = "slide-thumbs";
  slides.forEach((fig, i) => {
    const btn = document.createElement("button");
    btn.setAttribute("aria-label", `Show image ${i + 1}`);
    btn.innerHTML = `<img src="${fig.querySelector("img").getAttribute("src")}" alt="" loading="lazy">`;
    btn.addEventListener("click", () => goTo(i));
    thumbs.append(btn);
  });
  slider.append(thumbs);

  function goTo(i) {
    index = (i + slides.length) % slides.length;
    viewport.scrollLeft = 0;
    stage.style.transform = `translateX(-${index * 100}%)`;
    count.textContent = `${index + 1} / ${slides.length}`;
    thumbs.querySelectorAll("button").forEach((b, n) => b.classList.toggle("active", n === index));
    const thumb = thumbs.children[index];
    thumbs.scrollTo({ left: thumb.offsetLeft - thumbs.clientWidth / 2 + thumb.offsetWidth / 2, behavior: "smooth" });
  }

  viewport.querySelector(".prev").addEventListener("click", () => goTo(index - 1));
  viewport.querySelector(".next").addEventListener("click", () => goTo(index + 1));

  // Swipe on phones (and drag with a mouse); a tap opens the image full size
  const items = slides.map((fig) => ({
    src: fig.querySelector("img").getAttribute("src"),
    caption: fig.querySelector("figcaption").textContent.trim(),
  }));
  let startX = null;
  stage.addEventListener("pointerdown", (e) => (startX = e.clientX));
  stage.addEventListener("pointerup", (e) => {
    if (startX === null) return;
    const moved = e.clientX - startX;
    if (Math.abs(moved) > 50) goTo(index + (moved < 0 ? 1 : -1));
    else if (e.target.tagName === "IMG") openGallery(items, index, goTo);
    startX = null;
  });

  goTo(0);
  sliders[slider.id] = { goTo, get index() { return index; } };
});

// Arrow keys move the slider that is on screen
document.addEventListener("keydown", (e) => {
  if (lightbox.classList.contains("open")) return;
  const active = document.querySelector(".slider.active");
  const r = document.getElementById("work").getBoundingClientRect();
  if (!active || r.top > window.innerHeight || r.bottom < 0) return;
  const s = sliders[active.id];
  if (e.key === "ArrowRight") s.goTo(s.index + 1);
  if (e.key === "ArrowLeft") s.goTo(s.index - 1);
});

// ============ 10. EXPERIENCE: TIMELINE FILLS ============
const timeline = document.getElementById("timeline");
const tlFill = document.getElementById("tlFill");
const tlDot = document.getElementById("tlDot");
const tlRows = [...timeline.querySelectorAll(".tl__row")];

function updateTimeline() {
  const r = timeline.getBoundingClientRect();
  const fill = clamp(window.innerHeight * 0.6 - r.top, 0, r.height);
  tlFill.style.height = `${fill}px`;
  tlDot.style.top = `${fill}px`;
  timeline.classList.toggle("is-active", fill > 0 && fill < r.height);
  tlRows.forEach((row) => row.classList.toggle("passed", row.offsetTop + row.offsetHeight / 2 < fill));
}

// ============ 11. ONE SCROLL LOOP FOR EVERYTHING ============
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    nav.classList.toggle("scrolled", window.scrollY > 40);
    updateStatement();
    updateTimeline();
    ticking = false;
  });
}
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);
window.addEventListener("load", onScroll);
onScroll();

// ============ 12. LIGHTBOX (full-size view of a slider) ============
let gallery = [];
let lbIndex = 0;
let lbOnClose = null;                    // keeps the slider on the same image

function showImage() {
  const item = gallery[lbIndex];
  lbImg.src = item.src;
  lbImg.alt = item.caption;
  lbCaption.textContent = `${item.caption}  ·  ${lbIndex + 1} / ${gallery.length}`;
}
function openGallery(items, i = 0, onClose = null) {
  gallery = items;
  lbIndex = i;
  lbOnClose = onClose;
  showImage();
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
}
function closeLightbox() {
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
  if (lbOnClose) lbOnClose(lbIndex);
}
function moveLightbox(step) {
  lbIndex = (lbIndex + step + gallery.length) % gallery.length;
  showImage();
}

lightbox.querySelector(".lb-close").addEventListener("click", closeLightbox);
lightbox.querySelector(".lb-prev").addEventListener("click", () => moveLightbox(-1));
lightbox.querySelector(".lb-next").addEventListener("click", () => moveLightbox(1));
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) closeLightbox();
});
document.addEventListener("keydown", (e) => {
  if (!lightbox.classList.contains("open")) return;
  if (e.key === "ArrowRight") moveLightbox(1);
  if (e.key === "ArrowLeft") moveLightbox(-1);
  if (e.key === "Escape") closeLightbox();
});

// Swipe inside the lightbox on phones
let lbStartX = null;
lightbox.addEventListener("pointerdown", (e) => (lbStartX = e.clientX));
lightbox.addEventListener("pointerup", (e) => {
  if (lbStartX === null) return;
  const moved = e.clientX - lbStartX;
  if (Math.abs(moved) > 50) moveLightbox(moved < 0 ? 1 : -1);
  lbStartX = null;
});

// ============ 13. 3D MODEL SWITCHER ============
const viewer = document.getElementById("modelViewer");
const modelProgress = document.getElementById("modelProgress");
viewer.addEventListener("progress", (e) => {
  const p = e.detail.totalProgress;
  modelProgress.style.width = `${p * 100}%`;
  modelProgress.parentElement.classList.toggle("done", p === 1);
});
document.querySelectorAll(".model-list button").forEach((btn) => {
  btn.addEventListener("click", () => {
    viewer.src = btn.dataset.model;
    document.querySelector(".model-list button.active").classList.remove("active");
    btn.classList.add("active");
  });
});

// ============ 14. DECAL MAP SWITCHER ============
document.querySelectorAll(".decal").forEach((card) => {
  const img = card.querySelector("img");
  const name = card.dataset.decal;
  card.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      img.src = `images/decals/${name}-${btn.dataset.map}.jpg`;
      card.querySelector("button.active").classList.remove("active");
      btn.classList.add("active");
    });
  });
});

// ============ 15. FOOTER LIGHT FOLLOWS THE CURSOR ============
const footer = document.getElementById("footer");
const spotLight = document.getElementById("spotLight");
footer.addEventListener("pointermove", (e) => {
  const r = footer.getBoundingClientRect();
  spotLight.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px)`;
});

// ============ 16. SKILLS: PILLS FALL WITH PHYSICS (Matter.js) ============
// If Matter.js can't load, the pills simply stay in a wrapped row.
const phys = document.getElementById("svcPhys");

function startPhysics() {
  const M = window.Matter;
  if (!M || reduceMotion || phys.classList.contains("is-phys")) return;
  try {
    buildPhysics(M);
  } catch (err) {
    phys.classList.remove("is-phys");          // fall back to the plain row of pills
    phys.querySelectorAll(".svc-pill").forEach((el) => (el.style.transform = ""));
    console.warn("Skills physics skipped:", err);
  }
}

function buildPhysics(M) {
  const { Engine, Bodies, Body, Composite, Mouse, MouseConstraint, Events } = M;

  phys.classList.add("is-phys");
  const W = () => phys.clientWidth;
  const H = () => phys.clientHeight;
  const engine = Engine.create({ gravity: { y: 1 } });

  // floor and side walls (thick, just outside the box)
  const T = 200;
  const floor = Bodies.rectangle(W() / 2, H() + T / 2, W() * 3, T, { isStatic: true });
  const left = Bodies.rectangle(-T / 2, H() / 2, T, H() * 4, { isStatic: true });
  const right = Bodies.rectangle(W() + T / 2, H() / 2, T, H() * 4, { isStatic: true });
  Composite.add(engine.world, [floor, left, right]);

  // one rounded body per pill, dropped from above at random spots
  const pills = [...phys.querySelectorAll(".svc-pill")].map((el, i) => {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const body = Bodies.rectangle(
      clamp(Math.random() * W(), w / 2, W() - w / 2),
      -80 - i * 70,
      w,
      h,
      { chamfer: { radius: h / 2 - 1 }, restitution: 0.35, friction: 0.3, angle: (Math.random() - 0.5) * 0.6 }
    );
    Composite.add(engine.world, body);
    return { el, body, w, h };
  });

  // drag pills with the mouse (touch keeps normal page scrolling)
  const mouse = Mouse.create(phys);
  mouse.element.removeEventListener("mousewheel", mouse.mousewheel);
  mouse.element.removeEventListener("DOMMouseScroll", mouse.mousewheel);
  mouse.element.removeEventListener("wheel", mouse.mousewheel);
  ["touchstart", "touchmove"].forEach((t) => mouse.element.removeEventListener(t, t === "touchstart" ? mouse.mousedown : mouse.mousemove));
  mouse.element.removeEventListener("touchend", mouse.mouseup);
  const drag = MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.2, render: { visible: false } } });
  Composite.add(engine.world, drag);
  Events.on(drag, "startdrag", () => phys.classList.add("is-grab"));
  Events.on(drag, "enddrag", () => phys.classList.remove("is-grab"));
  document.addEventListener("mouseup", mouse.mouseup);   // let go even outside the box

  window.addEventListener("resize", () => {
    Body.setPosition(floor, { x: W() / 2, y: H() + T / 2 });
    Body.setPosition(right, { x: W() + T / 2, y: H() / 2 });
  });

  // simple loop: step the physics, copy positions to the pills
  let visible = true;
  new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(phys);
  function frame() {
    if (visible) {
      Engine.update(engine, 1000 / 60);
      pills.forEach(({ el, body, w, h }) => {
        el.style.transform = `translate(${body.position.x - w / 2}px, ${body.position.y - h / 2}px) rotate(${body.angle}rad)`;
      });
    }
    requestAnimationFrame(frame);
  }
  frame();
}

// start once the pills scroll into view
new IntersectionObserver((entries, obs) => {
  if (!entries[0].isIntersecting) return;
  const tryStart = () => (window.Matter ? startPhysics() : setTimeout(tryStart, 300));
  tryStart();
  obs.disconnect();
}, { threshold: 0.25 }).observe(phys);

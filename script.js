// =========================================================
// Muhammad Mobeen · Portfolio script
// =========================================================
const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDesktop = () => window.matchMedia("(min-width: 901px)").matches;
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

// ============ 7. HERO: CURSOR SHOWS THE ORIGINAL COLOURS ============
const hero = document.getElementById("home");
const portrait = document.getElementById("heroPortrait");
hero.addEventListener("pointermove", (e) => {
  const r = portrait.getBoundingClientRect();
  portrait.style.setProperty("--mx", `${e.clientX - r.left}px`);
  portrait.style.setProperty("--my", `${e.clientY - r.top}px`);
  hero.classList.add("is-lit");
});
hero.addEventListener("pointerleave", () => {
  hero.classList.remove("is-lit");
  portrait.style.setProperty("--mx", "50%");
  portrait.style.setProperty("--my", "40%");
});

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

// ============ 9. WORK: SIDEWAYS SCROLL ============
const work = document.getElementById("work");
const workTrack = document.getElementById("workTrack");
const workViewport = work.querySelector(".workx__viewport");
const workProgress = document.getElementById("workProgress");
let workDistance = 0;

function sizeWork() {
  if (isDesktop()) {
    workDistance = Math.max(workTrack.scrollWidth - window.innerWidth, 0);
    work.style.height = `${workDistance + window.innerHeight}px`;
  } else {
    work.style.height = "";
    workTrack.style.transform = "";
  }
}

function updateWork() {
  if (isDesktop()) {
    const top = work.getBoundingClientRect().top;
    const p = workDistance ? clamp(-top / workDistance, 0, 1) : 0;
    workTrack.style.transform = `translate3d(${-p * workDistance}px, 0, 0)`;
    workProgress.style.width = `${p * 100}%`;
  }
}
workViewport.addEventListener("scroll", () => {
  if (isDesktop()) return;
  const max = workViewport.scrollWidth - workViewport.clientWidth;
  workProgress.style.width = `${max ? (workViewport.scrollLeft / max) * 100 : 0}%`;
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
    updateWork();
    updateTimeline();
    ticking = false;
  });
}
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", () => {
  sizeWork();
  onScroll();
});
window.addEventListener("load", () => {
  sizeWork();
  onScroll();
});
sizeWork();
onScroll();

// ============ 12. LIGHTBOX (gallery of each work card) ============
const lightbox = document.getElementById("lightbox");
const lbImg = document.getElementById("lbImg");
const lbCaption = document.getElementById("lbCaption");
let gallery = [];
let lbIndex = 0;

function showImage() {
  const item = gallery[lbIndex];
  lbImg.src = item.src;
  lbImg.alt = item.caption;
  lbCaption.textContent = `${item.caption}  ·  ${lbIndex + 1} / ${gallery.length}`;
}
function openGallery(items, i = 0) {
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
function moveLightbox(step) {
  lbIndex = (lbIndex + step + gallery.length) % gallery.length;
  showImage();
}

document.querySelectorAll(".workx__card").forEach((card) => {
  const items = [...card.querySelectorAll(".workx__gallery li")].map((li) => ({
    src: li.dataset.src,
    caption: li.textContent.trim(),
  }));
  card.querySelector(".workx__media").addEventListener("click", () => openGallery(items));
});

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

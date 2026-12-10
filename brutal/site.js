// ---- Edit these two links before launch -------------------------------------------------------
const INVITE_URL = "https://discord.com/oauth2/authorize?client_id=1480719023384826019&permissions=8&scope=bot+applications.commands";
const SUPPORT_URL = ""; // e.g. "https://discord.gg/yourcode". Leave empty to hide the support buttons.
// ------------------------------------------------------------------------------------------------

document.documentElement.classList.add("js");

document.querySelectorAll("[data-invite]").forEach(a => { a.href = INVITE_URL; a.target = "_blank"; a.rel = "noopener"; });
document.querySelectorAll("[data-support]").forEach(a => {
  if (SUPPORT_URL) { a.href = SUPPORT_URL; a.target = "_blank"; a.rel = "noopener"; } else a.remove();
});
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
const NS = "http://www.w3.org/2000/svg";
const $ = id => document.getElementById(id);

// ---- clock in the top strip ----
const clock = $("clock");
if (clock) {
  const tick = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }); };
  tick(); setInterval(tick, 15000);
}

// =================================================================================================
// Reveal on scroll (content stays visible without JS: hidden state needs the .js class)
// =================================================================================================
// Checked with getBoundingClientRect, not IntersectionObserver: the hidden state uses a clip-path
// wipe, and IntersectionObserver counts a fully clipped element as never intersecting.
let pendingReveals = [...document.querySelectorAll(".reveal")];

// stagger siblings inside grids
document.querySelectorAll(".cat, .stats-in, .rules, .faq").forEach(group => {
  [...group.children].forEach((el, i) => el.style.setProperty("--d", `${(i % 4) * 0.08}s`));
});

function checkReveals() {
  if (!pendingReveals.length) return;
  const line = innerHeight * 0.92;
  pendingReveals = pendingReveals.filter(el => {
    const r = el.getBoundingClientRect();
    if (r.top < line && r.bottom > 0) {
      el.classList.add("in");
      const n = el.querySelector("[data-count]");
      if (n) countUp(n);
      return false;
    }
    // jumped past it (anchor link, fast scroll): show it without waiting
    if (r.bottom <= 0) { el.classList.add("in"); return false; }
    return true;
  });
}
checkReveals();
addEventListener("resize", checkReveals);
addEventListener("scroll", checkReveals, { passive: true });

function countUp(el) {
  const end = +el.dataset.count, suffix = el.dataset.suffix || "";
  if (REDUCE || end === 0) { el.textContent = end + suffix; return; }
  const t0 = performance.now(), dur = 1100;
  const step = t => {
    const p = Math.min(1, (t - t0) / dur);
    el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suffix;
    if (p < 1) requestAnimationFrame(step);
  };
  el.textContent = "0" + suffix;
  requestAnimationFrame(step);
}

// =================================================================================================
// Prompt tapes
// =================================================================================================
const PROMPTS = [
  "make a private staff channel for Moderators", "set up self-roles for colours and pronouns", "rate my server",
  "we're being raided, lock everything", "post a welcome message with a banner", "turn on anti-nuke",
  "set up tickets in #support", "timeout @spammer for 30 minutes", "backup the server", "undo that",
  "make #announcements read-only", "game night reminder every friday 6pm",
  "add a Clips category with a forum", "set up onboarding questions", "is my server secure?",
];
const star = '<svg aria-hidden="true"><use href="#star"/></svg>';
function fillTape(el, list) {
  if (!el) return;
  const html = list.map(p => `<span class="chip"><b>@ARA</b>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;")}${star}</span>`).join("");
  el.innerHTML = html + html; // doubled → seamless wrap
}
const tapeA = $("tapeA"), tapeB = $("tapeB");
fillTape(tapeA, PROMPTS);
fillTape(tapeB, [...PROMPTS].reverse());

// =================================================================================================
// Generated wireframe objects
// =================================================================================================
// Project a 3D point. yaw spins around the vertical (z) axis, elev tilts the camera up.
function project(x, y, z, yaw, elev, scale) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const X = x * cy - y * sy, Y = x * sy + y * cy;
  const se = Math.sin(elev), ce = Math.cos(elev);
  return [X * scale, -(Y * se + z * ce) * scale, Y * ce - z * se]; // [sx, sy, depth(+ = far)]
}
const f1 = n => n.toFixed(1);

function makePath(svg, cls) {
  const p = document.createElementNS(NS, "path");
  p.setAttribute("class", cls);
  svg.appendChild(p);
  return p;
}

// Surface mesh z = fn(x, y, phase) over [-1,1]^2
function meshRenderer(svg, { fn, n = 22, samples = 44, yaw = 0.6, elev = 0.55, scale = 120, yShift = 0 }) {
  if (!svg) return null;
  const path = makePath(svg, "mesh");
  return phase => {
    let d = "";
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i <= n; i++) {
        const a = -1 + (2 * i) / n;
        for (let j = 0; j <= samples; j++) {
          const b = -1 + (2 * j) / samples;
          const x = pass ? a : b, y = pass ? b : a;
          const [sx, sy] = project(x, y, fn(x, y, phase), yaw + phase * 0.15, elev, scale);
          d += (j ? "L" : "M") + f1(sx) + " " + f1(sy + yShift);
        }
      }
    }
    path.setAttribute("d", d);
  };
}

// Gravity well with a ripple driven by scroll
const renderWell = meshRenderer($("well"), {
  n: 20, samples: 40, scale: 118, elev: 0.5, yaw: 0.78, yShift: -6,
  fn: (x, y, ph) => {
    const r = Math.hypot(x, y);
    return -0.95 / (1 + (r * 3.4) ** 2) + 0.035 * Math.sin(r * 16 - ph * 6) * Math.max(0, 1 - r);
  },
});

// Rolling terrain for the dark section
const renderWave = meshRenderer($("wave"), {
  n: 18, samples: 60, scale: 190, elev: 0.32, yaw: 0, yShift: 10,
  fn: (x, y, ph) => 0.13 * Math.sin(x * 3.2 + ph * 4) + 0.09 * Math.cos(y * 4.4 - ph * 3) + 0.05 * Math.sin((x + y) * 6 + ph * 2),
});

// Wire globe with hidden-line split (front solid, back dashed)
const globeSvg = $("globe");
let renderGlobe = null;
if (globeSvg) {
  const back = makePath(globeSvg, "mesh-back");
  const front = makePath(globeSvg, "mesh");
  const rim = document.createElementNS(NS, "ellipse");
  rim.setAttribute("class", "mesh"); rim.setAttribute("rx", 112); rim.setAttribute("ry", 62); rim.style.strokeWidth = "2.6";
  globeSvg.appendChild(rim);
  const R = 1, SX = 112, SY = 62, ELEV = 0.38;
  renderGlobe = spin => {
    let df = "", db = "";
    const seg = (pts) => {
      let pf = false, pb = false;
      pts.forEach(([x, y, z]) => {
        const [sx, sy, depth] = project(x, y, z, spin, ELEV, 1);
        const px = f1(sx * SX), py = f1(sy * SY);
        if (depth <= 0) { df += (pf ? "L" : "M") + px + " " + py; pf = true; pb = false; }
        else { db += (pb ? "L" : "M") + px + " " + py; pb = true; pf = false; }
      });
    };
    for (let lat = -60; lat <= 60; lat += 30) {
      const pts = [], la = lat * Math.PI / 180;
      for (let k = 0; k <= 72; k++) { const lo = (k / 72) * Math.PI * 2; pts.push([R * Math.cos(la) * Math.cos(lo), R * Math.cos(la) * Math.sin(lo), R * Math.sin(la)]); }
      seg(pts);
    }
    for (let lon = 0; lon < 180; lon += 22.5) {
      const pts = [], lo = lon * Math.PI / 180;
      for (let k = 0; k <= 72; k++) { const la = (k / 72) * Math.PI * 2; pts.push([R * Math.cos(la) * Math.cos(lo), R * Math.cos(la) * Math.sin(lo), R * Math.sin(la)]); }
      seg(pts);
    }
    front.setAttribute("d", df); back.setAttribute("d", db);
  };
}

// Stippled spiral galaxy (deterministic)
const galaxy = $("galaxy");
if (galaxy) {
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const g = document.createElementNS(NS, "g");
  g.setAttribute("class", "galaxy-spin");
  let html = "";
  for (let k = 0; k < 1500; k++) {
    const arm = k % 3, t = Math.pow(rnd(), 0.75);
    const ang = t * 5.2 + arm * (Math.PI * 2 / 3) + gauss() * 0.28 * (1 - t * 0.5);
    const r = 8 + t * 92 + gauss() * 7;
    const x = Math.cos(ang) * r, y = Math.sin(ang) * r;
    html += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${(0.55 + rnd() * 1.1 * (1 - t * 0.6)).toFixed(2)}"/>`;
  }
  for (let k = 0; k < 420; k++) { // dense core
    const r = Math.abs(gauss()) * 16, a = rnd() * Math.PI * 2;
    html += `<circle cx="${f1(Math.cos(a) * r)}" cy="${f1(Math.sin(a) * r)}" r="${(0.7 + rnd()).toFixed(2)}"/>`;
  }
  g.innerHTML = html;
  galaxy.appendChild(g);
}

// =================================================================================================
// Scroll-driven motion (single rAF loop, only while things are on screen)
// =================================================================================================
const visible = new Set();
const visIO = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)), { rootMargin: "120px" });
const watch = el => el && visIO.observe(el);
const wellEl = $("well"), waveEl = $("wave"), tapesEl = document.querySelector(".tapes"), slideEl = document.querySelector(".slide-text");
[wellEl, waveEl, globeSvg, tapesEl, slideEl].forEach(watch);

const progress = $("progress");
const slideInner = document.querySelector(".slide-inner");
let lastY = scrollY, vel = 0, tapeX = 0, spin = 0.4, lastT = performance.now();

// initial static frames (also the final state for reduced motion)
renderWell && renderWell(0);
renderWave && renderWave(0);
renderGlobe && renderGlobe(spin);

function sectionProgress(el) {
  const r = el.getBoundingClientRect();
  return (innerHeight - r.top) / (innerHeight + r.height); // 0 → entering, 1 → leaving
}

function frame(t) {
  const dt = Math.min(64, t - lastT); lastT = t;
  const y = scrollY;
  const max = document.documentElement.scrollHeight - innerHeight;
  if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

  if (y !== lastY) checkReveals();
  vel += ((y - lastY) - vel) * 0.18; lastY = y;

  if (!REDUCE) {
    // tapes: constant drift, boosted and steered by scroll speed
    if (visible.has(tapesEl)) {
      tapeX += dt * 0.05 + Math.abs(vel) * 0.6;
      [tapeA, tapeB].forEach(tr => {
        if (!tr) return;
        const w = tr.scrollWidth / 2 || 1;
        const off = tapeX % w;
        tr.style.transform = `translateX(${tr.dataset.dir === "1" ? off - w : -off}px) skewX(${Math.max(-12, Math.min(12, -vel * 0.4))}deg)`;
      });
    }
    // giant outline text slides with section progress
    if (slideInner && visible.has(slideEl)) {
      const p = sectionProgress(slideEl);
      slideInner.style.transform = `translateX(${-p * 45}%)`;
    }
    if (renderWell && visible.has(wellEl)) renderWell(y / 900);
    if (renderWave && visible.has(waveEl)) renderWave(sectionProgress(waveEl) * 2 + t / 9000);
    if (renderGlobe && visible.has(globeSvg)) { spin += dt * 0.00035 + vel * 0.002; renderGlobe(spin); }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// =================================================================================================
// Discord demo
// =================================================================================================
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const rich = s => esc(s)
  .replace(/@Ara/g, '<span class="mention">@Ara</span>')
  .replace(/@(spammer|Moderators?)/g, '<span class="mention">@$1</span>')
  .replace(/#([a-z][\w-]*)/g, '<span class="chan">#$1</span>');

const SCENES = [
  { chan: "staff-chat", steps: [
    { who: "user", text: "@Ara set up a gaming server: rules, announcements, clips, voice rooms and self-roles" },
    { who: "ara", wait: 1500, lines: [
      ["ok", "Created 3 categories and 9 channels"], ["ok", "#announcements and #rules are read-only"],
      ["ok", "Posted a self-role panel (colours on top)"], ["ok", "Join-to-create voice is live"],
      ["muted", "Say “undo that” to roll it all back."]] },
  ]},
  { chan: "mod-room", steps: [
    { who: "user", text: "@Ara ban @spammer for scam links and delete their messages from today" },
    { who: "ara", wait: 1100, confirm: true, lines: [["", "Please confirm: ban spammer · delete 24h of messages"]] },
    { who: "ara", wait: 1600, lines: [["ok", "Banned spammer (reason: scam links)"], ["ok", "Deleted 14 messages"]] },
  ]},
  { chan: "staff-chat", steps: [
    { who: "user", text: "@Ara rate my server" },
    { who: "ara", wait: 1400, lines: [
      ["score", "86 / 100 · B"], ["muted", "Top fixes:"],
      ["", "1. Lock #rules so only staff can post"], ["", "2. Turn on verification for new members"],
      ["muted", "Want me to fix both?"]] },
    { who: "user", text: "yes do it", wait: 900 },
    { who: "ara", wait: 1200, lines: [["ok", "#rules is read-only"], ["ok", "Verification set to Medium"]] },
  ]},
];

const demo = $("demo"), typing = $("typing"), chanEl = $("demo-chan"), inputEl = $("demo-input");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const now = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

function addMsg(step) {
  const el = document.createElement("div");
  el.className = "msg";
  const user = step.who === "user";
  const av = user ? '<div class="av">Y</div>' : '<div class="av ara"><svg aria-hidden="true"><use href="#mark"/></svg></div>';
  const name = user ? '<div class="m-name">you</div>'
    : `<div class="m-name">Ara <span class="app">APP</span><span class="time">Today ${now()}</span></div>`;
  let body;
  if (user) body = rich(step.text);
  else body = step.lines.map(([k, t]) => {
    if (k === "ok") return `<div class="ok"><b>✓</b><span>${rich(t)}</span></div>`;
    if (k === "score") return `<div>Health score: <span class="score">${esc(t)}</span></div>`;
    return `<div class="${k}">${rich(t)}</div>`;
  }).join("");
  if (step.confirm) body += '<div class="d-btns"><span class="d-btn go">✓ Confirm</span><span class="d-btn">Cancel</span></div>';
  el.innerHTML = `${av}<div>${name}<div class="m-text">${body}</div></div>`;
  demo.appendChild(el);
  while (demo.children.length > 5) demo.removeChild(demo.firstChild);
  return el;
}

async function typeInto(text) {
  for (let i = 1; i <= text.length; i++) {
    inputEl.textContent = text.slice(0, i);
    await sleep(18 + Math.random() * 22);
  }
  await sleep(250);
  inputEl.textContent = `Message #${chanEl.textContent}`;
}

async function play() {
  if (REDUCE) { SCENES[0].steps.forEach(addMsg); return; }
  for (;;) {
    for (const scene of SCENES) {
      demo.innerHTML = "";
      chanEl.textContent = scene.chan;
      inputEl.textContent = `Message #${scene.chan}`;
      await sleep(600);
      for (const step of scene.steps) {
        if (step.who === "user") {
          await sleep(step.wait || 0);
          await typeInto(step.text);
          addMsg(step);
        } else {
          typing.innerHTML = '<span class="blk"></span>Ara is working…';
          await sleep(step.wait || 1200);
          typing.innerHTML = "";
          const el = addMsg(step);
          if (step.confirm) {
            await sleep(1100);
            el.querySelector(".d-btn.go").classList.add("pressed");
            await sleep(500);
          }
        }
        await sleep(700);
      }
      await sleep(3200);
    }
  }
}
if (demo) play();

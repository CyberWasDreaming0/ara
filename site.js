// ---- Edit these two links before launch -------------------------------------------------------
const INVITE_URL = "https://discord.com/oauth2/authorize?client_id=1582043991484932279&permissions=8866461766385655&scope=bot+applications.commands";
const SUPPORT_URL = ""; // e.g. "https://discord.gg/yourcode". Leave empty to hide the support buttons.
// ------------------------------------------------------------------------------------------------

document.querySelectorAll("[data-invite]").forEach(a => { a.href = INVITE_URL; a.target = "_blank"; a.rel = "noopener"; });
document.querySelectorAll("[data-support]").forEach(a => {
  if (SUPPORT_URL) { a.href = SUPPORT_URL; a.target = "_blank"; a.rel = "noopener"; } else (a.closest("[data-support-wrap]") || a).remove();
});
document.getElementById("year") && (document.getElementById("year").textContent = new Date().getFullYear());

// ---- Prompt marquee ----
const PROMPTS = [
  "make a private staff channel for Moderators", "set up self-roles for colours and pronouns", "rate my server",
  "we're being raided, lock everything", "post a beautiful welcome message with a banner", "turn on anti-nuke",
  "set up tickets in #support", "timeout @spammer for 30 minutes", "backup the server", "undo that",
  "make #announcements read-only", "remind everyone about game night every friday 6pm",
  "add a Clips category with a forum", "set up onboarding questions", "is my server secure?",
];
const track = document.getElementById("track");
if (track) {
  const html = PROMPTS.map(p => `<span class="chip"><b>@Ara</b> ${p}</span>`).join("");
  track.innerHTML = html + html; // doubled for a seamless loop
}

// ---- Discord demo ----
const LOGO = "assets/logo.png";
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
      ["", "Health score: <b style='color:#54ff87'>86 / 100 · B</b>"], ["muted", "Top fixes:"],
      ["", "1. Lock #rules so only staff can post"], ["", "2. Turn on verification for new members"],
      ["muted", "Want me to fix both?"]] },
    { who: "user", text: "yes do it", wait: 900 },
    { who: "ara", wait: 1200, lines: [["ok", "#rules is read-only"], ["ok", "Verification set to Medium"]] },
  ]},
];

const demo = document.getElementById("demo");
const typing = document.getElementById("typing");
const chanEl = document.getElementById("demo-chan");
const input = document.querySelector(".d-input");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const now = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

function addMsg(step) {
  const el = document.createElement("div");
  el.className = "msg";
  const user = step.who === "user";
  const av = user ? '<div class="av user">Y</div>' : `<div class="av"><img src="${LOGO}" alt=""></div>`;
  const name = user ? '<div class="name">you</div>'
    : `<div class="name ara">Ara <span class="tag">APP</span> <span class="time">Today at ${now()}</span></div>`;
  let body;
  if (user) body = rich(step.text);
  else body = step.lines.map(([k, t]) => k === "ok"
      ? `<div class="ok-line"><b>✓</b><span>${rich(t)}</span></div>`
      : `<div class="${k}">${k === "muted" ? rich(t) : t.includes("<b") ? t.replace(/#([a-z][\w-]*)/g, '<span class="chan">#$1</span>') : rich(t)}</div>`).join("");
  if (step.confirm) body += '<div class="d-btns"><span class="d-btn red">✓ Confirm</span><span class="d-btn grey">Cancel</span></div>';
  el.innerHTML = `${av}<div><div>${name}</div><div class="text">${body}</div></div>`;
  demo.appendChild(el);
  while (demo.children.length > 6) demo.removeChild(demo.firstChild);
  return el;
}

async function typeInto(text) {
  for (let i = 1; i <= text.length; i++) {
    input.textContent = text.slice(0, i);
    await sleep(18 + Math.random() * 22);
  }
  await sleep(250);
  input.textContent = `Message #${chanEl.textContent}`;
}

async function play() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) { SCENES[0].steps.forEach(addMsg); return; }
  for (;;) {
    for (const scene of SCENES) {
      demo.innerHTML = "";
      chanEl.textContent = scene.chan;
      input.textContent = `Message #${scene.chan}`;
      await sleep(600);
      for (const step of scene.steps) {
        if (step.who === "user") {
          await sleep(step.wait || 0);
          await typeInto(step.text);
          addMsg(step);
        } else {
          typing.innerHTML = '<span class="dots"><i></i><i></i><i></i></span><b style="color:#dbdee1">Ara</b>&nbsp;is working…';
          await sleep(step.wait || 1200);
          typing.innerHTML = "";
          const el = addMsg(step);
          if (step.confirm) {
            await sleep(1100);
            el.querySelector(".d-btn.red").classList.add("pressed");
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

// ---- Reveal on scroll (content stays visible if JS fails: the hidden state needs .js) ----
document.documentElement.classList.add("js");
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));

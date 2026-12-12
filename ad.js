/* In-app parody ads on guest phones: a full-screen "video ad" player.
   Two ads, each once an hour, staggered so guests see one about every 30 minutes:
     • Red Beard (ESOP Partners): first 5 min after sign-up, 20 s, skip at 0:15
     • Social Club:               first 35 min after sign-up, 12 s, skip at 0:08
   Only one ad at a time, at least 10 minutes apart. If the phone was locked or the
   page closed when an ad came due, it shows the next time they're on the menu.
   It waits until the guest is on the menu with nothing else open.
   Preview one now: ?play=redbeard or ?play=social on the guest link.
   Testing: add ?ad to the guest link → Red Beard 5 s after sign-up, Social Club
   about 25 s after, each then every 60 s. */
(function () {
  const TEST = /[?&]ad\b/.test(location.search);
  const MIN = TEST ? 1000 : 60000;                       // one "minute" (a second in test mode)
  const KEY = TEST ? "bb_ad_test3" : "bb_ad3";
  let st = { signup: null, last: {} };
  try { st = JSON.parse(localStorage.getItem(KEY)) || st; } catch (e) {}
  if (!st.last) st.last = {};
  // Carry over when Red Beard last played, from the earlier one-ad version.
  try { const old = JSON.parse(localStorage.getItem(TEST ? "bb_ad_test" : "bb_ad2")); if (old && st.signup == null) { st.signup = old.signup; if (old.last) st.last.redbeard = old.last; } } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const GAP = (TEST ? 15 : 10) * MIN;                     // minimum time between any two ads

  const css = document.createElement("style");
  css.textContent = `
.ad{position:fixed;top:0;right:0;bottom:0;left:0;z-index:50;background:#0b0b0d;color:#fff;display:flex;flex-direction:column;font-family:"Source Sans 3",system-ui,sans-serif;opacity:0;transition:opacity .35s}
.ad.on{opacity:1}
.ad-tag{margin-right:8px}.ad-top{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px}
.ad-tag{font-size:13px;font-weight:700;background:#f2c14e;color:#111;border-radius:3px;padding:2px 7px}
.ad-time{font-size:13px;color:#bbb;margin-left:8px}
.ad-skip{min-height:44px;padding:0 16px;border-radius:4px;border:1px solid rgba(255,255,255,.45);background:rgba(20,20,22,.85);color:#fff;font:700 16px/1 "Source Sans 3",sans-serif;display:flex;align-items:center;gap:8px;cursor:pointer}
.ad-skip[disabled]{color:#aaa;cursor:default}
.ad-stage{position:relative;width:min(100vw,62vh,640px);height:min(100vw,62vh,640px);margin:0 auto;overflow:hidden;background:#000}
.ad-slide{position:absolute;top:0;right:0;bottom:0;left:0;opacity:0;transition:opacity .45s}
.ad-slide.on{opacity:1}
.ad-slide img{width:100%;height:100%;object-fit:cover;display:block;transform:scale(1.02)}
.ad-slide.on img{animation:adzoom 4.4s linear forwards}
@keyframes adzoom{to{transform:scale(1.1)}}
.ad-cap{flex:1;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:14px 18px;gap:12px;min-height:120px}
.ad-h{font-family:Arvo,Georgia,serif;font-weight:700;font-size:34px;font-size:clamp(34px,10vw,56px);line-height:1.05;text-transform:uppercase;text-wrap:balance}
.ad-s{font-size:23px;font-size:clamp(23px,6.6vw,34px);line-height:1.3;color:#e6e6e6;font-weight:600;max-width:24ch;text-wrap:balance}
.ad-s b{color:#7cc24a}
.ad-social .ad-s b{color:#ff8a2a}.ad-social .ad-bar i{background:#ff8a2a}.ad-social .ad-tag{background:#ff8a2a}
.ad-bar{height:5px;background:#333}.ad-bar i{display:block;height:100%;width:0;background:#f2c14e}
.ad-safe{height:env(safe-area-inset-bottom)}
.ad-conf{position:absolute;top:0;right:0;bottom:0;left:0;pointer-events:none;overflow:hidden}
.ad-conf span{position:absolute;top:-12px;width:8px;height:14px;border-radius:2px;animation:adfall linear infinite}
@keyframes adfall{to{transform:translateY(680px) rotate(540deg)}}
@media (prefers-reduced-motion:reduce){.ad-slide.on img,.ad-conf span{animation:none!important}}`;
  document.head.appendChild(css);

  const conf = Array.from({ length: 36 }, (_, i) => `<span style="left:${(i * 2.8) % 100}%;background:${["#f2c14e", "#d9323a", "#ffffff", "#2f5d3a", "#e8862e"][i % 5]};animation-duration:${2.2 + (i % 5) * .45}s;animation-delay:${-(i % 7) * .4}s"></span>`).join("");
  const RED_BEARD = [
    { img: "images/ad-1-big-brother.jpg", alt: "A sweating business owner buried in IRS folders under a giant surveillance spreadsheet", h: "Big Brother is watching…", s: "…your employee vesting schedules." },
    { img: "images/ad-2-trophy.jpg", alt: "Red Beard hoisting a giant trophy", confetti: true, h: "Congrats to “Red Beard”", s: "Winner: Most Thorough TPA <i>(Self-Awarded)</i>" },
    { img: "images/ad-3-magnifier.jpg", alt: "Red Beard squinting through a magnifying glass at a Form 5500", h: "Zero errors. Zero mercy.", s: "He checks the fine print so the DOL doesn’t have to." },
    { img: "images/ad-4-binders.jpg", alt: "Red Beard with a stack of ESOP binders, thumbs up", h: "ESOP Partners", s: "The protective older brother of employee ownership." },
    { img: "images/ad-5-endcard.jpg", alt: "ESOP Partners end card with Red Beard pointing up at the Skip Ad button", h: "Go ahead and skip.", s: "Red Beard already audited your exit strategy. <b>ESOPPartners.com</b>" }
  ];

  const SOCIAL = [
    { img: "images/ad-social-1-band.jpg", alt: "A wrist wearing a bright orange Social Club wristband", h: "Spotted: the orange band.", s: "Only Social Club members wear one." },
    { img: "images/ad-social-2-drink.jpg", alt: "An Old Fashioned with a dried orange wheel on the bar", h: "Membership has its privileges.", s: "Ask around. Or don’t. We’ll know." },
    { img: "images/ad-social-3-full.jpg", alt: "Orange wristband next to an Old Fashioned on the bar", h: "Join the Social Club", s: "<b>Inquire with the bartender downstairs.</b>" }
  ];
  const ADS = [
    { id: "redbeard", slides: RED_BEARD, len: 20, skipAt: 15, slide: 4, first: 5 * MIN, every: 60 * MIN },
    { id: "social", slides: SOCIAL, len: 12, skipAt: 8, slide: 4, first: (TEST ? 25 : 35) * MIN, every: 60 * MIN }
  ];

  let open = false;
  function show(ad) {
    const SLIDES = ad.slides, LEN = ad.len, SKIP_AT = ad.skipAt, SLIDE = ad.slide;
    open = true; st.last[ad.id] = Date.now(); save();
    const el = document.createElement("div");
    el.className = "ad ad-" + ad.id; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Advertisement");
    el.innerHTML = `<div class="ad-top"><div><span class="ad-tag">Ad</span><span class="ad-time" id="adTime">0:${String(LEN).padStart(2, "0")}</span></div>
      <button class="ad-skip" id="adSkip" disabled>Skip in ${SKIP_AT}</button></div>
      <div class="ad-stage">${SLIDES.map((s, i) => `<div class="ad-slide${i ? "" : " on"}">${s.art || `<img src="${s.img}" alt="${s.alt}">`}${s.confetti ? `<div class="ad-conf">${conf}</div>` : ""}</div>`).join("")}</div>
      <div class="ad-cap" aria-live="polite"><div class="ad-h" id="adH"></div><div class="ad-s" id="adS"></div></div>
      <div class="ad-bar"><i id="adBar"></i></div><div class="ad-safe"></div>`;
    document.body.appendChild(el);
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => el.classList.add("on"));
    const q = s => el.querySelector(s), slides = el.querySelectorAll(".ad-slide"), skip = q("#adSkip");
    let t = 0, cur = -1, last = performance.now(), timer;
    const close = () => { clearInterval(timer); el.classList.remove("on"); document.body.style.overflow = ""; setTimeout(() => el.remove(), 350); open = false; };
    skip.onclick = () => { if (!skip.disabled) close(); };
    const tick = () => {
      const now = performance.now(); if (!document.hidden) t += (now - last) / 1000; last = now;
      const i = Math.min(SLIDES.length - 1, Math.floor(t / SLIDE));
      if (i !== cur) { cur = i; slides.forEach((s, k) => s.classList.toggle("on", k === i)); q("#adH").textContent = SLIDES[i].h; q("#adS").innerHTML = SLIDES[i].s; }
      q("#adBar").style.width = Math.min(100, t / LEN * 100) + "%";
      q("#adTime").textContent = "0:" + String(Math.max(0, Math.ceil(LEN - t))).padStart(2, "0");
      if (t >= SKIP_AT) { if (skip.disabled) { skip.disabled = false; skip.innerHTML = `Skip Ad <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4l10 8-10 8z M17 4h3v16h-3z" fill="currentColor"/></svg>`; } }
      else skip.textContent = "Skip in " + Math.ceil(SKIP_AT - t);
      if (t >= LEN) close();
    };
    tick(); timer = setInterval(tick, 100);
  }
  const lastAny = () => Math.max(0, ...Object.values(st.last));
  function dueAt(ad) { return st.last[ad.id] ? st.last[ad.id] + ad.every : st.signup + ad.first; }
  function nextDue() {
    const now = Date.now();
    if (now - lastAny() < GAP) return null;
    const ready = ADS.filter(ad => dueAt(ad) <= now).sort((x, y) => dueAt(x) - dueAt(y));
    return ready[0] || null;
  }
  // ?play=redbeard or ?play=social plays that ad as soon as the guest is on the menu (for previews).
  const pm = location.search.match(/[?&]play=(redbeard|social)\b/);
  let forced = pm ? pm[1] : null;
  function onMenu() { const m = document.getElementById("menu"); return !!m && m.classList.contains("on"); }
  setInterval(() => {
    if (document.hidden || open || !onMenu()) return;
    if (st.signup == null) { st.signup = Date.now(); save(); if (!forced) return; }   // first time on the menu = signed up
    const ad = forced ? ADS.find(x => x.id === forced) : nextDue();
    if (ad && !document.querySelector(".scrim.on")) { forced = null; show(ad); }
  }, 1000);
})();

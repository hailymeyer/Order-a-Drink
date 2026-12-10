/* Basement Bar — shared settings, guest-safe menu, drink art and data layer.
   Recipes are NOT in this file. They live only in bar.html, so guests never download them. */
(function () {

  /* ================== 1. SETTINGS — edit these ================== */
  const CONFIG = {
    barName: "The Basement Bar",
    barPin: "1537",            // PIN for the bartender iPad screen (bar.html)
    ratingDelayMin: 15,        // minutes after pickup before guests are asked for a rating
    // Paste your Firebase web config here (see SETUP.md). Leave as null for DEMO mode
    // (demo mode only syncs between tabs of the same browser on one device).
    firebase: {
  apiKey: "AIzaSyCc67mw8-POfYdeazLQvY7hIqMetNm-Nt0",
  authDomain: "basement-bar-56d72.firebaseapp.com",
  projectId: "basement-bar-56d72",
  storageBucket: "basement-bar-56d72.firebasestorage.app",
  messagingSenderId: "580270829614",
  appId: "1:580270829614:web:9677efc88b1ddc57b06fbf"
}
    /* firebase: {
      apiKey: "…",
      authDomain: "…",
      projectId: "…",
      storageBucket: "…",
      messagingSenderId: "…",
      appId: "…"
    } */
  };

  /* ================== 2. MENU — what guests see (no recipes) ================== */
  // glass: rocks | highball | coupe | martini | flute | wine | mug
  // garnish: orangePeel | cherry | lime | grapefruit | orangeWheel | rosemary | cinnamon | cranberries | coffee | ginger | candycane | bitters
  const MENU = [
    { id: "mistletoe-mule", featured: true, name: "Mistletoe Mule",
      tagline: "Cranberry · ginger · fresh-cut pine",
      description: "A frosty copper mug of tart cranberry and fiery ginger beer, brightened with lime. Finished with a rosemary sprig that smells like a fresh-cut Christmas tree and a few sugared cranberries.",
      notes: ["Tart", "Bubbly", "Refreshing"], spirit: "Vodka",
      glass: "mug", color: "#c8283c", garnish: ["rosemary", "cranberries"] },
    { id: "gingerbread-old-fashioned", featured: true, name: "Gingerbread Old Fashioned",
      tagline: "Bourbon · warm spice · orange",
      description: "Our house bourbon stirred with a homemade gingerbread syrup of brown sugar, molasses and baking spice. Slow-sipping and spirit-forward, served over a big clear cube with an orange twist and a cinnamon stick.",
      notes: ["Spirit-forward", "Spiced", "Rich"], spirit: "Bourbon",
      glass: "rocks", color: "#a4561c", ice: "cube", garnish: ["orangePeel", "cinnamon"] },
    { id: "sugarplum-sparkler", featured: true, name: "Sugarplum Sparkler",
      tagline: "Prosecco · cranberry · orange",
      description: "A festive flute of chilled prosecco with a blush of cranberry and a whisper of orange liqueur. Light, bright and made for a toast.",
      notes: ["Light", "Sparkling", "Fruity"], spirit: "Sparkling wine",
      glass: "flute", color: "#e0607a", bubbles: true, garnish: ["cranberries"] },
    { id: "peppermint-snowfall", featured: true, name: "Peppermint Snowfall",
      tagline: "Coffee · cream · candy cane",
      description: "A wintry twist on the White Russian: coffee liqueur and vodka under a drift of fresh cream with a cool hint of peppermint, served in a crushed candy-cane rimmed glass. Dessert in a glass.",
      notes: ["Creamy", "Sweet", "Minty"], spirit: "Vodka", contains: "Dairy",
      glass: "rocks", color: "#4a2a1a", foam: "#f4ede2", rim: "candy", ice: "cube", garnish: ["candycane"] },

    { id: "old-fashioned", name: "Old Fashioned",
      tagline: "Bourbon · bitters · orange",
      description: "The cocktail that started it all. Bourbon, a touch of rich demerara sugar and two kinds of bitters, stirred cold and served over a large cube with an expressed orange peel and a dark cherry.",
      notes: ["Spirit-forward", "Classic", "Smooth"], spirit: "Bourbon",
      glass: "rocks", color: "#b5651d", ice: "cube", garnish: ["orangePeel", "cherry"] },
    { id: "espresso-martini", name: "Espresso Martini",
      tagline: "Fresh espresso · coffee liqueur",
      description: "Freshly pulled espresso shaken hard with vodka and coffee liqueur until it wears a velvety crema. A pick-me-up and a nightcap in one.",
      notes: ["Rich", "Silky", "Energizing"], spirit: "Vodka",
      glass: "coupe", color: "#2b160d", foam: "#c49a6c", garnish: ["coffee"] },
    { id: "penicillin", name: "Penicillin",
      tagline: "Scotch · honey · ginger · smoke",
      description: "A modern classic. Blended Scotch shaken with lemon and honey-ginger syrup, then crowned with a float of smoky Islay whisky. Sweet, tart, spicy and smoky in every sip.",
      notes: ["Balanced", "Smoky", "Zesty"], spirit: "Scotch",
      glass: "rocks", color: "#d9a441", ice: "cube", garnish: ["ginger"] },
    { id: "paloma", name: "Paloma",
      tagline: "Tequila · grapefruit · salt",
      description: "Mexico's favorite highball. Blanco tequila with fresh-squeezed grapefruit and lime, a pinch of salt, and a long pour of soda over ice. Crisp, tart and dangerously easy.",
      notes: ["Crisp", "Tart", "Bubbly"], spirit: "Tequila",
      glass: "highball", color: "#f2a08f", bubbles: true, rim: "salt", ice: "cubes", garnish: ["grapefruit"] },
    { id: "whiskey-sour", name: "Whiskey Sour",
      tagline: "Bourbon · lemon · silky foam",
      description: "Bourbon and fresh lemon shaken into a silky, cloud-like foam and finished with aromatic bitters dotted on top. Bright, smooth and perfectly balanced.",
      notes: ["Tart", "Silky", "Classic"], spirit: "Bourbon", contains: "Egg white",
      glass: "coupe", color: "#e8b54a", foam: "#fbf3df", garnish: ["bitters"] },
    { id: "aperol-spritz", name: "Aperol Spritz",
      tagline: "Aperol · prosecco · orange",
      description: "Bittersweet orange Aperol topped with bubbly prosecco and a splash of soda over plenty of ice. A lighter, lower-proof sipper.",
      notes: ["Bittersweet", "Light", "Sparkling"], spirit: "Aperitivo",
      glass: "wine", color: "#f26b1d", bubbles: true, ice: "cubes", garnish: ["orangeWheel"] }
  ];

  /* ================== 3. DRINK ILLUSTRATIONS (inline SVG) ================== */
  const GLASS = {
    rocks:   { d: "M26 50 L94 50 L89 103 Q88 108 83 108 L37 108 Q32 108 31 103 Z", top: 60, rim: [26, 94, 50] },
    highball:{ d: "M38 20 L82 20 L79 105 Q78 110 74 110 L46 110 Q42 110 41 105 Z", top: 32, rim: [38, 82, 20] },
    coupe:   { d: "M18 40 L102 40 Q100 73 60 75 Q20 73 18 40 Z", top: 46, rim: [18, 102, 40], stem: 75 },
    martini: { d: "M16 32 L104 32 L60 76 Z", top: 40, rim: [16, 104, 32], stem: 76 },
    flute:   { d: "M46 14 L74 14 Q77 52 66 78 L54 78 Q43 52 46 14 Z", top: 24, rim: [46, 74, 14], stem: 78 },
    wine:    { d: "M30 24 L90 24 Q97 68 60 77 Q23 68 30 24 Z", top: 40, rim: [30, 90, 24], stem: 77 },
    mug:     { d: "M28 42 L84 42 L81 104 Q80 109 75 109 L37 109 Q32 109 31 104 Z", top: 48, rim: [28, 84, 42] }
  };
  let svgN = 0;
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = (c) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
    return "#" + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
  }
  function garnishSVG(kind, x, y, i) {
    switch (kind) {
      case "orangePeel": return `<path d="M${x-4} ${y+2} q8 -18 24 -12 q-6 2 -9 8" fill="none" stroke="#f39a2b" stroke-width="5" stroke-linecap="round"/>`;
      case "cherry": return `<path d="M${x-2} ${y-2} q4 -14 12 -18" stroke="#5b3a1a" stroke-width="2" fill="none"/><circle cx="${x-3}" cy="${y+2}" r="7" fill="#6e0b1c"/><circle cx="${x-5}" cy="${y}" r="2" fill="#fff" opacity=".5"/>`;
      case "lime": case "grapefruit": case "orangeWheel": {
        const c = kind === "lime" ? ["#c4e25a", "#6f9a1c"] : kind === "grapefruit" ? ["#f69a84", "#d9573f"] : ["#ffb347", "#e0761a"];
        let seg = ""; for (let a = 0; a < 6; a++) { const t = a * Math.PI / 3; seg += `<line x1="${x}" y1="${y}" x2="${x + 10 * Math.cos(t)}" y2="${y + 10 * Math.sin(t)}" stroke="${c[1]}" stroke-width="1.2" opacity=".7"/>`; }
        return `<circle cx="${x}" cy="${y}" r="13" fill="${c[0]}" stroke="${c[1]}" stroke-width="3"/>${seg}`;
      }
      case "rosemary": {
        let l = `<path d="M${x-14} ${y+6} L${x+10} ${y-26}" stroke="#3f6b3a" stroke-width="2.2" stroke-linecap="round"/>`;
        for (let k = 0; k < 6; k++) { const px = x - 12 + k * 4, py = y + 3 - k * 5.3; l += `<path d="M${px} ${py} l-7 -3 M${px} ${py} l4 -7" stroke="#5e9a52" stroke-width="2" stroke-linecap="round"/>`; }
        return l;
      }
      case "cinnamon": return `<rect x="${x-3}" y="${y-30}" width="7" height="40" rx="3" fill="#8a4b22" transform="rotate(14 ${x} ${y})"/><rect x="${x-1}" y="${y-30}" width="2" height="40" fill="#b06a35" transform="rotate(14 ${x} ${y})"/>`;
      case "cranberries": return [[-10, 2], [-2, -3], [6, 3]].map(([dx, dy]) => `<circle cx="${x+dx}" cy="${y+dy}" r="5" fill="#b0122b"/><circle cx="${x+dx-1.5}" cy="${y+dy-1.5}" r="1.6" fill="#fff" opacity=".8"/>`).join("");
      case "coffee": return [[-10, 0], [0, -2], [10, 0]].map(([dx, dy]) => `<ellipse cx="${60+dx}" cy="${y+dy}" rx="4" ry="2.8" fill="#3a1f10"/><line x1="${60+dx-3}" y1="${y+dy}" x2="${60+dx+3}" y2="${y+dy}" stroke="#1a0d06" stroke-width=".8"/>`).join("");
      case "ginger": return `<rect x="${x-9}" y="${y-9}" width="16" height="12" rx="3" fill="#f1d37a" stroke="#c9a23f" stroke-width="1.5" transform="rotate(-12 ${x} ${y})"/>`;
      case "candycane": return `<g transform="translate(${x-4} ${y-28})"><path d="M4 36 V10 a8 8 0 0 1 16 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M4 36 V10 a8 8 0 0 1 16 0" fill="none" stroke="#d62a3c" stroke-width="5" stroke-dasharray="4 4" stroke-linecap="round"/></g>`;
      case "bitters": return [[-14, 0], [-4, 1], [6, -1], [15, 1]].map(([dx, dy]) => `<circle cx="${60+dx}" cy="${y+dy}" r="2.2" fill="#8c1b1b"/>`).join("");
    }
    return "";
  }
  function drinkSVG(d) {
    const g = GLASS[d.glass] || GLASS.rocks, id = "g" + (++svgN);
    const [x1, x2, ry] = g.rim, isMug = d.glass === "mug";
    const liquid = isMug ? "" :
      `<rect x="0" y="${g.top}" width="120" height="120" fill="url(#${id}l)"/>` +
      (d.foam ? `<rect x="0" y="${g.top}" width="120" height="7" fill="${d.foam}"/>` : "") +
      (d.ice === "cube" ? `<rect x="44" y="${g.top - 4}" width="30" height="28" rx="4" fill="#fff" opacity=".22" stroke="#fff" stroke-opacity=".5"/>` : "") +
      (d.ice === "cubes" ? `<rect x="46" y="${g.top + 4}" width="18" height="16" rx="3" fill="#fff" opacity=".2" transform="rotate(12 55 ${g.top + 12})"/><rect x="58" y="${g.top + 24}" width="18" height="16" rx="3" fill="#fff" opacity=".2" transform="rotate(-10 67 ${g.top + 32})"/>` : "") +
      (d.bubbles ? [0, 1, 2, 3, 4, 5].map(k => `<circle cx="${50 + (k * 7) % 22}" cy="${g.top + 12 + k * 9}" r="${1.2 + (k % 2)}" fill="#fff" opacity=".55"/>`).join("") : "");
    const stem = g.stem ? `<path d="M58 ${g.stem} L58 104 L62 104 L62 ${g.stem} Z" fill="#fff" opacity=".35"/><ellipse cx="60" cy="106" rx="20" ry="4" fill="#fff" opacity=".35"/>` : "";
    const mugBody = isMug ? `<path d="M84 54 Q104 54 102 74 Q100 92 81 92" fill="none" stroke="url(#${id}c)" stroke-width="7"/><path d="${g.d}" fill="url(#${id}c)"/><rect x="30" y="38" width="56" height="8" rx="3" fill="#e9f3f7" opacity=".85"/><path d="M40 60 Q42 85 40 100" stroke="#fff" stroke-width="3" opacity=".35" fill="none"/>` : "";
    const rimDeco = d.rim === "salt" ? Array.from({ length: 12 }, (_, k) => `<circle cx="${x1 + 3 + k * ((x2 - x1 - 6) / 11)}" cy="${ry + 2 + (k % 2)}" r="1.4" fill="#fff"/>`).join("")
      : d.rim === "candy" ? Array.from({ length: 12 }, (_, k) => `<circle cx="${x1 + 3 + k * ((x2 - x1 - 6) / 11)}" cy="${ry + 2}" r="2.2" fill="${k % 2 ? "#fff" : "#d62a3c"}"/>`).join("") : "";
    const gx = x2 - 6, gy = ry - 2;
    const garn = (d.garnish || []).map((k, i) => garnishSVG(k, gx - i * 16, k === "coffee" || k === "bitters" ? g.top + 3 : gy - i * 4, i)).join("");
    return `<svg viewBox="0 0 120 120" role="img" aria-label="${d.name}" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="${id}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(d.color, .25)}"/><stop offset="1" stop-color="${shade(d.color, -.35)}"/></linearGradient>
<linearGradient id="${id}c" x1="0" x2="1"><stop offset="0" stop-color="#7a3a17"/><stop offset=".45" stop-color="#e59a5c"/><stop offset="1" stop-color="#8f4a1f"/></linearGradient>
<radialGradient id="${id}r" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="${d.color}" stop-opacity=".45"/><stop offset="1" stop-color="${d.color}" stop-opacity="0"/></radialGradient>
<clipPath id="${id}k"><path d="${g.d}"/></clipPath></defs>
<circle cx="60" cy="66" r="58" fill="url(#${id}r)"/>
<ellipse cx="60" cy="111" rx="34" ry="4" fill="#000" opacity=".25"/>
${stem}${mugBody}
${isMug ? "" : `<g clip-path="url(#${id}k)">${liquid}</g><path d="${g.d}" fill="#fff" fill-opacity=".07" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>
<path d="M${x1 + 8} ${ry + 8} Q${x1 + 10} ${(ry + 100) / 2} ${x1 + 12} ${Math.min(96, ry + 50)}" stroke="#fff" stroke-width="3" opacity=".3" fill="none" stroke-linecap="round"/>`}
${rimDeco}${garn}</svg>`;
  }

  /* ================== 4. DATA LAYER ================== */
  // Orders: { id, guestId, guest, items:[{key, drinkId, name, done}], note, status: new|making|ready|picked, createdAt, startedAt, readyAt, pickedAt }
  // Ratings: { id, drinkId, stars, guest, orderId, createdAt }
  function localStore() {
    const K_O = "bb_demo_orders", K_R = "bb_demo_ratings";
    const read = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) || f; } catch (e) { return f; } };
    const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} fire(); };
    const subs = new Set();
    function fire() { subs.forEach(fn => fn()); }
    window.addEventListener("storage", e => { if (e.key === K_O || e.key === K_R) fire(); });
    const sub = (fn) => { subs.add(fn); fn(); return () => subs.delete(fn); };
    return {
      mode: "demo",
      async createOrder(o) { const all = read(K_O, {}); const id = "o" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); all[id] = { ...o, id }; write(K_O, all); return id; },
      async updateOrder(id, patch) { const all = read(K_O, {}); if (all[id]) { all[id] = { ...all[id], ...patch }; write(K_O, all); } },
      onOrders(cb) { return sub(() => cb(Object.values(read(K_O, {})).sort((a, b) => a.createdAt - b.createdAt))); },
      onOrder(id, cb) { return sub(() => cb(read(K_O, {})[id] || null)); },
      async addRating(r) { const all = read(K_R, []); all.push({ ...r, id: "r" + Date.now() }); write(K_R, all); },
      onRatings(cb) { return sub(() => cb(read(K_R, []))); },
      async clearAll() { write(K_O, {}); write(K_R, []); }
    };
  }
  async function firebaseStore(cfg) {
    const V = "10.12.2", base = `https://www.gstatic.com/firebasejs/${V}/`;
    const { initializeApp } = await import(base + "firebase-app.js");
    const F = await import(base + "firebase-firestore.js");
    const db = F.getFirestore(initializeApp(cfg));
    const orders = F.collection(db, "orders"), ratings = F.collection(db, "ratings");
    return {
      mode: "live",
      async createOrder(o) { const r = await F.addDoc(orders, o); return r.id; },
      async updateOrder(id, patch) { await F.updateDoc(F.doc(db, "orders", id), patch); },
      onOrders(cb, err) { return F.onSnapshot(F.query(orders, F.orderBy("createdAt")), s => cb(s.docs.map(d => ({ ...d.data(), id: d.id }))), err); },
      onOrder(id, cb, err) { return F.onSnapshot(F.doc(db, "orders", id), s => cb(s.exists() ? { ...s.data(), id: s.id } : null), err); },
      async addRating(r) { await F.addDoc(ratings, r); },
      onRatings(cb, err) { return F.onSnapshot(ratings, s => cb(s.docs.map(d => ({ ...d.data(), id: d.id }))), err); }
    };
  }
  let storeP = null;
  function getStore() { return storeP || (storeP = CONFIG.firebase ? firebaseStore(CONFIG.firebase) : Promise.resolve(localStore())); }

  /* ================== 5. SMALL HELPERS ================== */
  function ratingSummary(ratings) {
    const m = {};
    ratings.forEach(r => { const x = m[r.drinkId] || (m[r.drinkId] = { sum: 0, n: 0 }); x.sum += r.stars; x.n++; });
    Object.values(m).forEach(x => x.avg = x.sum / x.n);
    return m;
  }
  function starsHTML(avg, n) {
    if (!n) return `<span class="stars none">No ratings yet</span>`;
    const full = Math.round(avg);
    return `<span class="stars" aria-label="${avg.toFixed(1)} out of 5 stars"><span class="on">${"★".repeat(full)}</span><span class="off">${"★".repeat(5 - full)}</span> <b>${avg.toFixed(1)}</b> <small>(${n})</small></span>`;
  }
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let actx = null;
  function unlockAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); } catch (e) {} }
  function chime(kind) {
    if (!actx) return;
    const notes = kind === "ready" ? [784, 988, 1175, 1568] : kind === "new" ? [659, 880, 659, 880] : [880, 1175];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * 0.16;
      o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.55);
    });
  }
  function sysNotify(title, body) {
    try { if ("Notification" in window && Notification.permission === "granted" && document.hidden) new Notification(title, { body }); } catch (e) {}
  }
  function timeAgo(t) {
    const s = Math.max(0, Math.round((Date.now() - t) / 1000));
    return s < 60 ? "just now" : s < 3600 ? Math.floor(s / 60) + " min ago" : Math.floor(s / 3600) + " hr ago";
  }

  window.BB = { CONFIG, MENU, drinkSVG, getStore, ratingSummary, starsHTML, esc, unlockAudio, chime, sysNotify, timeAgo };
})();

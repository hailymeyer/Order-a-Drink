/* Basement Bar — shared settings, guest-safe menu, drink art and data layer.
   Recipes are NOT in this file. They live only in bar.html, so guests never download them. */
(function () {

  /* ================== 1. SETTINGS — edit these ================== */
  const CONFIG = {
    barName: "The Basement Bar",
    ratingDelayMin: 15,        // minutes after pickup before guests are asked for a rating
    // Paste your Firebase web config here (see SETUP.md). Leave as null for DEMO mode
    // (demo mode only syncs between tabs of the same browser on one device).
    firebase:  {
  apiKey: "AIzaSyCc67mw8-POfYdeazLQvY7hIqMetNm-Nt0",
  authDomain: "basement-bar-56d72.firebaseapp.com",
  databaseURL: "https://basement-bar-56d72-default-rtdb.firebaseio.com",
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
  // soldOut: true greys a drink out as "Out of stock" on the guest menu and the bar's walk-up panel.
  // img: photo in the images folder. Without img, a drawn glass is used (glass/color/garnish below).
  // glass: rocks | highball | coupe | martini | flute | wine | mug
  // garnish: paperPlane | orangePeel | cherry | lime | grapefruit | orangeWheel | rosemary | cinnamon | cranberries | coffee | ginger | candycane | bitters
  const MENU = [
    { id: "fiduciary-flurry", featured: true, name: "The Fiduciary Flurry", img: "images/fiduciary-flurry.jpg",
      tagline: "Vanilla · white chocolate · peppermint",
      description: "Velvety vanilla vodka and white crème de cacao shaken briskly with rich half-and-half and a crisp hint of pure peppermint. Served up in a chilled martini glass half-rimmed with crushed candy cane sugar.",
      notes: ["Creamy", "Minty", "Dessert"], spirit: "Vanilla vodka", contains: "Dairy" },
    { id: "prudent-man-old-fashioned", featured: true, name: "The Prudent Man Smoked Old Fashioned", img: "images/prudent-man-old-fashioned.jpg",
      tagline: "Woodford · maple · applewood smoke",
      description: "Woodford Reserve bourbon stirred with pure maple, rich brown sugar syrup, and aromatic black walnut and orange bitters. Poured over a crystal-clear king cube, finished with a dehydrated orange wheel and Luxardo cherry, and infused with sweet applewood smoke right before serving.",
      notes: ["Spirit-forward", "Smoky", "Rich"], spirit: "Bourbon" },
    { id: "deal-closers-campfire", featured: true, name: "The Deal-Closer’s Campfire", img: "images/deal-closers-campfire.jpg",
      tagline: "Toasted marshmallow · chocolate · graham",
      description: "Smooth Tito’s vodka and dark Myers’s rum shaken with roasted Kahlúa, toasted marshmallow syrup, and aromatic chocolate bitters. Served up in a chilled coupe half-rimmed with salted graham cracker and cocoa, and finished with a freshly torched marshmallow.",
      notes: ["Rich", "Chocolatey", "Dessert"], spirit: "Vodka & dark rum" },
    { id: "cranberry-fizz", featured: true, name: "The Diversified Cranberry Fizz", img: "images/cranberry-fizz.jpg",
      tagline: "Hendrick’s · cranberry · torched rosemary",
      description: "Botanical Hendrick’s gin meets tart cranberry and bright lemon over house-made rosemary syrup and spiced cranberry mole bitters, shaken for a velvety foam and lifted with crisp club soda. Finished with skewered cranberries and a torched rosemary sprig.",
      notes: ["Tart", "Herbal", "Silky foam"], spirit: "Gin", contains: "Egg white" },

    { id: "paper-plane", name: "Paper Plane", img: "images/paper-plane.jpg",
      tagline: "Bourbon · Aperol · Grand Marnier",
      description: "Bourbon, bittersweet Aperol, and rich Grand Marnier shaken briskly with fresh-squeezed lemon juice and aromatic Angostura bitters for a bright, citrus-forward balance of warm oak and bitter orange. Served up in a chilled coupe with a dehydrated orange wheel and a miniature paper plane clipped to the rim.",
      notes: ["Bittersweet", "Citrusy", "Balanced"], spirit: "Bourbon",
      glass: "coupe", color: "#e8862e", garnish: ["orangeWheel", "paperPlane"] },
    { id: "bees-knees", name: "Bee’s Knees", img: "images/bees-knees.jpg",
      tagline: "Hendrick’s · lemon · honey",
      description: "Crisp Hendrick’s botanical gin shaken briskly with fresh-squeezed lemon juice and rich honey for a bright, silky balance of citrus and floral sweetness. Served over a crystal-clear king cube in a rocks glass and finished with a dehydrated lemon wheel on the rim.",
      notes: ["Bright", "Floral", "Silky"], spirit: "Gin" },
    { id: "gold-rush", name: "Gold Rush", img: "images/gold-rush.jpg",
      tagline: "Honey-finished bourbon · lemon",
      description: "Green River Honey Finished Bourbon shaken briskly with fresh-squeezed lemon juice and a touch of honey for a bright, silky balance of warm oak, real honey, and zippy citrus. Served over a crystal-clear king cube in a rocks glass and finished with a dehydrated lemon wheel on the rim.",
      notes: ["Bright", "Honeyed", "Smooth"], spirit: "Bourbon" },
    { id: "el-diablo", name: "El Diablo", img: "images/el-diablo.jpg",
      tagline: "Tequila · black raspberry · ginger",
      description: "Crisp blanco tequila and fresh-squeezed lime juice layered over ice with lush Chambord black raspberry liqueur and topped with fiery ginger beer. Served tall in a highball glass and finished with a fresh lime wheel and raspberry.",
      notes: ["Fruity", "Spicy", "Bubbly"], spirit: "Tequila" },
    { id: "french-75", name: "French 75", img: "images/french-75.jpg",
      tagline: "Gin · lemon · Champagne",
      description: "Crisp Hendrick’s botanical gin shaken briskly with fresh-squeezed lemon juice and pure simple syrup, topped with chilled Brut Champagne. Served in a sparkling flute and finished with a fragrant, hand-expressed lemon twist.",
      notes: ["Sparkling", "Crisp", "Elegant"], spirit: "Gin & Champagne" },
    { id: "paloma", name: "Paloma", img: "images/paloma.jpg", soldOut: true,
      tagline: "Tequila · pink grapefruit · sea salt",
      description: "Crisp blanco tequila and fresh-squeezed lime juice built over ice in a flaky sea-salt-rimmed highball glass and topped with sparkling pink grapefruit soda. Finished with a fresh ruby grapefruit wedge and lime wheel.",
      notes: ["Crisp", "Tart", "Bubbly"], spirit: "Tequila" }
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
      case "paperPlane": return `<g transform="translate(${x-62} ${y-24}) rotate(-12)"><path d="M0 10 L30 0 L12 16 Z" fill="#fff" stroke="#8a948f" stroke-width="1.2"/><path d="M12 16 L30 0 L16 20 Z" fill="#e3e7e5" stroke="#8a948f" stroke-width="1.2"/></g>`;
      case "bitters": return [[-14, 0], [-4, 1], [6, -1], [15, 1]].map(([dx, dy]) => `<circle cx="${60+dx}" cy="${y+dy}" r="2.2" fill="#8c1b1b"/>`).join("");
    }
    return "";
  }
  function drinkSVG(d) {
    if (d.img) return `<img class="dimg" src="${d.img}" alt="${d.name.replace(/"/g, "&quot;")}" loading="lazy">`;
    const g = GLASS[d.glass] || GLASS.rocks, id = "g" + (++svgN);
    const [x1, x2, ry] = g.rim, isMug = d.glass === "mug";
    const liquid = isMug ? "" :
      `<rect x="0" y="${g.top}" width="120" height="120" fill="url(#${id}l)"/>` +
      (d.foam ? `<rect x="0" y="${g.top}" width="120" height="7" fill="${d.foam}"/>` : "") +
      (d.ice === "cube" ? `<rect x="44" y="${g.top - 4}" width="30" height="28" rx="4" fill="#fff" opacity=".22" stroke="#fff" stroke-opacity=".5"/>` : "") +
      (d.ice === "cubes" ? `<rect x="46" y="${g.top + 4}" width="18" height="16" rx="3" fill="#fff" opacity=".2" transform="rotate(12 55 ${g.top + 12})"/><rect x="58" y="${g.top + 24}" width="18" height="16" rx="3" fill="#fff" opacity=".2" transform="rotate(-10 67 ${g.top + 32})"/>` : "") +
      (d.bubbles ? [0, 1, 2, 3, 4, 5].map(k => `<circle cx="${50 + (k * 7) % 22}" cy="${g.top + 12 + k * 9}" r="${1.2 + (k % 2)}" fill="#fff" opacity=".55"/>`).join("") : "");
    const stem = g.stem ? `<path d="M58 ${g.stem} L58 104 L62 104 L62 ${g.stem} Z" fill="#cfd8d4" opacity=".9"/><ellipse cx="60" cy="106" rx="20" ry="4" fill="#cfd8d4"/>` : "";
    const mugBody = isMug ? `<path d="M84 54 Q104 54 102 74 Q100 92 81 92" fill="none" stroke="url(#${id}c)" stroke-width="7"/><path d="${g.d}" fill="url(#${id}c)"/><rect x="30" y="38" width="56" height="8" rx="3" fill="#e9f3f7" opacity=".85"/><path d="M40 60 Q42 85 40 100" stroke="#fff" stroke-width="3" opacity=".35" fill="none"/>` : "";
    const rimDeco = d.rim === "salt" ? Array.from({ length: 12 }, (_, k) => `<circle cx="${x1 + 3 + k * ((x2 - x1 - 6) / 11)}" cy="${ry + 2 + (k % 2)}" r="1.4" fill="#fff"/>`).join("")
      : d.rim === "candy" ? Array.from({ length: 12 }, (_, k) => `<circle cx="${x1 + 3 + k * ((x2 - x1 - 6) / 11)}" cy="${ry + 2}" r="2.2" fill="${k % 2 ? "#fff" : "#d62a3c"}"/>`).join("") : "";
    const gx = x2 - 6, gy = ry - 2;
    const garn = (d.garnish || []).map((k, i) => garnishSVG(k, gx - i * 16, k === "coffee" || k === "bitters" ? g.top + 3 : gy - i * 4, i)).join("");
    return `<svg class="dimg" viewBox="0 0 120 120" role="img" aria-label="${d.name}" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="${id}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(d.color, .25)}"/><stop offset="1" stop-color="${shade(d.color, -.35)}"/></linearGradient>
<linearGradient id="${id}c" x1="0" x2="1"><stop offset="0" stop-color="#7a3a17"/><stop offset=".45" stop-color="#e59a5c"/><stop offset="1" stop-color="#8f4a1f"/></linearGradient>
<radialGradient id="${id}r" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="${d.color}" stop-opacity=".45"/><stop offset="1" stop-color="${d.color}" stop-opacity="0"/></radialGradient>
<clipPath id="${id}k"><path d="${g.d}"/></clipPath></defs>
<rect width="120" height="120" fill="#fff"/><ellipse cx="60" cy="111" rx="30" ry="3.5" fill="#000" opacity=".08"/>
${stem}${mugBody}
${isMug ? "" : `<g clip-path="url(#${id}k)">${liquid}</g><path d="${g.d}" fill="#eef3f1" fill-opacity=".35" stroke="#9aa8a2" stroke-width="1.6"/>
<path d="M${x1 + 8} ${ry + 8} Q${x1 + 10} ${(ry + 100) / 2} ${x1 + 12} ${Math.min(96, ry + 50)}" stroke="#fff" stroke-width="3" opacity=".6" fill="none" stroke-linecap="round"/>`}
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
      async getOrder(id) { return read(K_O, {})[id] || null; },
      async addRating(r) { const all = read(K_R, []); all.push({ ...r, id: "r" + Date.now() }); write(K_R, all); },
      onRatings(cb) { return sub(() => cb(read(K_R, []))); },
      async clearAll() { write(K_O, {}); write(K_R, []); }
    };
  }
  /* Firebase Realtime Database. Orders live under /orders/{id}, ratings under /ratings/{id}.
     The Realtime Database has no "saved yet?" flags like Firestore, so the store counts its
     own unfinished writes and watches /.info/connected for the bar screen's indicator. */
  async function firebaseStore(cfg) {
    const V = "10.12.2", base = `https://www.gstatic.com/firebasejs/${V}/`;
    const { initializeApp } = await import(base + "firebase-app.js");
    const R = await import(base + "firebase-database.js");
    const db = R.getDatabase(initializeApp(cfg));
    const list = snap => { const out = []; snap.forEach(c => { out.push({ ...c.val(), id: c.key }); }); return out; };
    const one = snap => snap.exists() ? { ...snap.val(), id: snap.key } : null;
    let pending = 0, connected = true; const metaSubs = new Set();
    const tellMeta = () => metaSubs.forEach(f => f({ pending: pending > 0, cache: !connected }));
    R.onValue(R.ref(db, ".info/connected"), s => { connected = s.val() === true; tellMeta(); });
    const track = async p => { pending++; tellMeta(); try { return await p; } finally { pending--; tellMeta(); } };
    return {
      mode: "live",
      async createOrder(o) { const r = R.push(R.ref(db, "orders")); await track(R.set(r, o)); return r.key; },
      async updateOrder(id, patch) { await track(R.update(R.ref(db, "orders/" + id), patch)); },
      // meta(): tells the bar screen whether its changes have reached the server yet
      onOrders(cb, err, meta) {
        const off = R.onValue(R.query(R.ref(db, "orders"), R.orderByChild("createdAt")), s => cb(list(s)), err);
        if (!meta) return off;
        metaSubs.add(meta); meta({ pending: pending > 0, cache: !connected });
        return () => { off(); metaSubs.delete(meta); };
      },
      onOrder(id, cb, err) { return R.onValue(R.ref(db, "orders/" + id), s => cb(one(s)), err); },
      async getOrder(id) { return one(await R.get(R.ref(db, "orders/" + id))); },
      async addRating(r) { await track(R.set(R.push(R.ref(db, "ratings")), r)); },
      onRatings(cb, err) { return R.onValue(R.ref(db, "ratings"), s => cb(list(s)), err); }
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
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let actx = null;
  function unlockAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); } catch (e) {} }
  /* Christmas jingles (public-domain melodies), played as glockenspiel bells.
     Notes are [pitch, beats]; "Jingle Bells" adds sleigh bells. */
  const NOTE = { C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, "F#5": 739.99, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5 };
  const TUNES = {
    jingle: { beat: 0.21, sleigh: true, notes: [["E5", 1], ["E5", 1], ["E5", 2], ["E5", 1], ["E5", 1], ["E5", 2], ["E5", 1], ["G5", 1], ["C5", 1.5], ["D5", .5], ["E5", 3]] },
    jingleShort: { beat: 0.2, sleigh: true, notes: [["E5", 1], ["E5", 1], ["E5", 2]] },
    wishYou: { beat: 0.24, notes: [["D5", 1], ["G5", 1], ["G5", .5], ["A5", .5], ["G5", .5], ["F#5", .5], ["E5", 1], ["E5", 1], ["E5", 1], ["A5", 1], ["A5", .5], ["B5", .5], ["A5", .5], ["G5", .5], ["F#5", 1], ["D5", 2]] },
    joy: { beat: 0.24, notes: [["C6", 1.5], ["B5", .75], ["A5", .25], ["G5", 1.5], ["F5", .5], ["E5", 1], ["D5", 1], ["C5", 2]] },
    deck: { beat: 0.2, notes: [["G5", 1.5], ["F5", .5], ["E5", 1], ["D5", 1], ["C5", 1], ["D5", 1], ["E5", 1], ["C5", 2]] }
  };
  function playTune(ctx, dest, name, vol = 0.35) {
    const tune = TUNES[name]; if (!ctx || !tune) return 0;
    let t = ctx.currentTime + 0.03;
    const ding = (at, f, dur) => [[1, 1], [2.76, .35], [5.4, .12]].forEach(([m, a]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = f * m;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol * a, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(g); g.connect(dest); o.start(at); o.stop(at + dur + 0.05);
    });
    let noise = null;
    if (tune.sleigh) { noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.12), ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const shake = at => {
      const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise; bp.type = "bandpass"; bp.frequency.value = 7500; bp.Q.value = 1.2;
      g.gain.setValueAtTime(vol * 0.9, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.11);
      s.connect(bp); bp.connect(g); g.connect(dest); s.start(at); s.stop(at + 0.12);
    };
    const start = t;
    tune.notes.forEach(([n, b]) => { ding(t, NOTE[n], Math.max(0.5, b * tune.beat * 2.2)); t += b * tune.beat; });
    if (noise) for (let x = start; x < t; x += tune.beat / 2) shake(x);
    return t - start;
  }
  function chime(kind) {
    if (!actx) return;
    playTune(actx, actx.destination, kind === "ready" ? "wishYou" : kind === "making" ? "joy" : kind === "new" ? "jingle" : "jingleShort", 0.3);
  }
  function sysNotify(title, body) {
    try { if ("Notification" in window && Notification.permission === "granted" && document.hidden) new Notification(title, { body }); } catch (e) {}
  }
  /* Why a Firebase call failed. Firebase works the same on cell data and Wi-Fi, so only
     say "no connection" when the phone really is offline. "closed" means the database
     rules refused it (for example, the party end date in database.rules.json has passed). */
  function failReason(e) {
    const code = String((e && e.code) || "").toLowerCase().replace(/_/g, "-");
    if (code === "permission-denied" || /permission.denied/i.test((e && e.message) || "")) return "closed";
    if (navigator.onLine === false || code === "unavailable") return "offline";
    return "other";
  }
  function timeAgo(t) {
    const s = Math.max(0, Math.round((Date.now() - t) / 1000));
    return s < 60 ? "just now" : s < 3600 ? Math.floor(s / 60) + " min ago" : Math.floor(s / 3600) + " hr ago";
  }

  window.BB = { CONFIG, MENU, drinkSVG, getStore, ratingSummary, starsHTML, esc, unlockAudio, chime, playTune, sysNotify, timeAgo, failReason };
})();

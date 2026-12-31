/* The Rickhouse Blind — Cloud Firestore Live Sync + Google Sign-In
   2 Flights of 6: Flight I (Pours #1–#6) & Flight II (Pours #7–#12) */

(function () {
  const D = window.RICKHOUSE_DATA;
  const SEAT_KEY = "rickhouse_blind_seat_v2";

  // Normalize 127.0.0.1 -> localhost so Firebase Auth popup domains match
  try {
    const u = new URL(window.location.href);
    if (u.hostname === "127.0.0.1") {
      u.hostname = "localhost";
      window.location.replace(u.toString());
      return;
    }
  } catch (e) {}

  const state = {
    seat: localStorage.getItem(SEAT_KEY) || null, // "haily" | "ryan"
    user: null,          // Firebase Auth user
    authReady: false,
    authPopupBlocked: false,
    flightId: 1,         // 1 | 2
    view: "pour",        // "pour" | "match" | "finale"
    activePourId: 1,     // 1..12
    targetSlotPourId: null,
    syncMode: "signin",  // "signin" | "connecting" | "live" | "error"
    syncError: null,
    data: { inviteEmail: "", seats: {}, pours: {}, flights: {} },
    drafts: {},
    matchDrafts: {}
  };

  let fb = null; // { app, auth, db, A, F }
  let unsubs = [];

  /* ================== STRUCTURED FIRESTORE ERROR HANDLING ================== */
  function handleFirestoreError(error, operationType, path) {
    const u = fb && fb.auth ? fb.auth.currentUser : null;
    const errInfo = {
      error: error instanceof Error ? error.message : String(error),
      operationType,
      path: path || null,
      authInfo: {
        userId: u ? u.uid : null,
        email: u ? u.email : null,
        emailVerified: u ? u.emailVerified : null,
        isAnonymous: u ? u.isAnonymous : null,
        tenantId: u ? u.tenantId : null,
        providerInfo: u && u.providerData
          ? u.providerData.map(p => ({ providerId: p.providerId, email: p.email }))
          : []
      }
    };
    console.error("Firestore Error:", JSON.stringify(errInfo));
    return errInfo;
  }

  /* ================== HELPERS ================== */
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));

  const otherPlayer = p => (p === "haily" ? "ryan" : "haily");

  function optionLabel(group, id) {
    const found = (D.OPTIONS[group] || []).find(o => o.id === id);
    return found ? found.label : "—";
  }

  function getPourState(pourId) {
    return (state.data.pours && state.data.pours[String(pourId)]) || {};
  }

  function getFlightState(flightId) {
    return (state.data.flights && state.data.flights[String(flightId)]) || {};
  }

  function isPourRevealed(pourId) {
    const ps = getPourState(pourId);
    return Boolean(ps.revealed || (ps.haily && ps.haily.locked && ps.ryan && ps.ryan.locked));
  }

  function isFlightMatchRevealed(flightId) {
    const fs = getFlightState(flightId);
    const m = fs.matches || {};
    return Boolean(fs.revealedAll || (m.haily && m.haily.locked && m.ryan && m.ryan.locked));
  }

  function isBottleCracked(flightId, pourId) {
    const fs = getFlightState(flightId);
    return Boolean(fs.revealedAll || (fs.revealedPours && fs.revealedPours[String(pourId)]));
  }

  function getDraft(pourId) {
    const key = `${state.seat || "none"}:${pourId}`;
    const saved = getPourState(pourId)[state.seat] || {};
    if (!state.drafts[key]) {
      state.drafts[key] = {
        proofRange: saved.proofRange || null,
        exactProof: saved.exactProof != null ? saved.exactProof : 100,
        mashbill: saved.mashbill || null,
        age: saved.age || null,
        finish: saved.finish || null,
        price: saved.price || null,
        rating: saved.rating != null ? saved.rating : 7
      };
    }
    return state.drafts[key];
  }

  function getMatchDraft(flightId) {
    const key = `${state.seat || "none"}:${flightId}`;
    const fs = getFlightState(flightId);
    const saved = (fs.matches && fs.matches[state.seat]) || {};
    if (saved.locked && saved.picks) return { ...saved.picks };
    if (!state.matchDrafts[key]) state.matchDrafts[key] = {};
    if (Object.keys(state.matchDrafts[key]).length === 0 && saved.picks) {
      state.matchDrafts[key] = { ...saved.picks };
    }
    return state.matchDrafts[key];
  }

  function getUnlockedHintCount(pourId, playerId) {
    const ps = getPourState(pourId);
    const entry = ps[playerId] || {};
    return Number(entry.hintsUsed || 0);
  }

  /* ================== SCORING ENGINE ================== */
  function scorePourForPlayer(pourId, playerId) {
    const pour = D.POURS_BY_ID[pourId];
    const ps = getPourState(pourId);
    const g = ps[playerId];
    if (!pour || !g || !g.locked) {
      return {
        total: 0,
        proofRangePts: 0,
        exactProofPts: 0,
        exactDiff: null,
        mashbillPts: 0,
        agePts: 0,
        finishPts: 0,
        pricePts: 0,
        hintPenalty: 0,
        hintsUsed: Number((g && g.hintsUsed) || 0)
      };
    }

    const S = D.SCORING;
    const proofRangePts = g.proofRange === pour.proofRange ? S.proofRange : 0;
    const exactDiff = g.exactProof != null ? Math.abs(Number(g.exactProof) - pour.proof) : null;
    let exactProofPts = 0;
    if (exactDiff != null) {
      if (exactDiff <= 1.5) exactProofPts = S.exactProofBullseye;
      else if (exactDiff <= 5) exactProofPts = S.exactProofClose;
    }
    const mashbillPts = g.mashbill === pour.mashbill ? S.mashbill : 0;
    const agePts = g.age === pour.age ? S.age : 0;
    const finishPts = g.finish === pour.finish ? S.finish : 0;
    const pricePts = g.price === pour.price ? S.price : 0;
    const hintsUsed = Number(g.hintsUsed || 0);
    const hintPenalty = hintsUsed * S.hintPenalty;

    const total = proofRangePts + exactProofPts + mashbillPts + agePts + finishPts + pricePts + hintPenalty;
    return {
      total,
      proofRangePts,
      exactProofPts,
      exactDiff,
      mashbillPts,
      agePts,
      finishPts,
      pricePts,
      hintPenalty,
      hintsUsed
    };
  }

  function scoreFlightMatchForPlayer(flightId, playerId) {
    const flight = D.FLIGHTS.find(f => f.id === flightId);
    const fs = getFlightState(flightId);
    const m = fs.matches && fs.matches[playerId];
    if (!flight || !m || !m.locked || !m.picks) {
      return { total: 0, hits: 0, crackedCount: 0, sweepBonus: 0 };
    }
    let hits = 0;
    let crackedCount = 0;
    flight.pourIds.forEach(pid => {
      if (isBottleCracked(flightId, pid)) {
        crackedCount++;
        const pour = D.POURS_BY_ID[pid];
        if (m.picks[String(pid)] === pour.bottleId) hits++;
      }
    });
    const sweepBonus = (crackedCount === flight.pourIds.length && hits === flight.pourIds.length)
      ? D.SCORING.flightSweepBonus
      : 0;
    return {
      total: hits * D.SCORING.flightMatch + sweepBonus,
      hits,
      crackedCount,
      sweepBonus
    };
  }

  function computeTotals(playerId, onlyFlightId = null) {
    const breakdown = {
      total: 0,
      specPts: 0,
      matchPts: 0,
      proofRange: 0,
      exactProof: 0,
      mashbill: 0,
      age: 0,
      finish: 0,
      price: 0,
      hintsUsed: 0,
      hintPenalty: 0,
      matchHits: 0,
      sweepBonuses: 0
    };

    const flights = onlyFlightId ? D.FLIGHTS.filter(f => f.id === onlyFlightId) : D.FLIGHTS;
    flights.forEach(f => {
      f.pourIds.forEach(pid => {
        if (isPourRevealed(pid)) {
          const sp = scorePourForPlayer(pid, playerId);
          breakdown.specPts += sp.total;
          breakdown.proofRange += sp.proofRangePts;
          breakdown.exactProof += sp.exactProofPts;
          breakdown.mashbill += sp.mashbillPts;
          breakdown.age += sp.agePts;
          breakdown.finish += sp.finishPts;
          breakdown.price += sp.pricePts;
          breakdown.hintsUsed += sp.hintsUsed;
          breakdown.hintPenalty += sp.hintPenalty;
        }
      });
      const fm = scoreFlightMatchForPlayer(f.id, playerId);
      breakdown.matchPts += fm.total;
      breakdown.matchHits += fm.hits;
      breakdown.sweepBonuses += fm.sweepBonus;
    });
    breakdown.total = breakdown.specPts + breakdown.matchPts;
    return breakdown;
  }

  /* ================== FIREBASE AUTH + CLOUD FIRESTORE SYNC ================== */
  let dataUnsubs = [];
  const ADMIN_EMAIL = "haily.b.meyer@gmail.com";

  function isHostAdmin() {
    return Boolean(state.user && state.user.email === ADMIN_EMAIL && state.user.emailVerified);
  }

  function isCurrentUserParticipant() {
    if (!state.user) return false;
    if (isHostAdmin()) return true;
    const uid = state.user.uid;
    return Boolean(
      (state.data.seats.haily && state.data.seats.haily.ownerId === uid) ||
      (state.data.seats.ryan && state.data.seats.ryan.ownerId === uid)
    );
  }

  function detachDataListeners() {
    dataUnsubs.forEach(fn => { try { fn(); } catch (e) {} });
    dataUnsubs = [];
  }

  function detachListeners() {
    detachDataListeners();
    unsubs.forEach(fn => { try { fn(); } catch (e) {} });
    unsubs = [];
  }

  function attachGameListenersIfParticipant() {
    if (!fb || !fb.auth.currentUser) return;
    if (!isCurrentUserParticipant()) {
      detachDataListeners();
      return;
    }
    if (dataUnsubs.length > 0) return; // Already attached

    const { db, F } = fb;
    const onErr = path => err => {
      const info = handleFirestoreError(err, "list", path);
      state.syncMode = "error";
      state.syncError = `Sync error on ${path}: ${info.error}`;
      render();
    };

    // 2. Pours
    dataUnsubs.push(F.onSnapshot(F.collection(db, "bourbon_pours"), snap => {
      const nextPours = {};
      Object.keys(state.data.pours).forEach(pid => {
        if (state.data.pours[pid]?.revealed) {
          nextPours[pid] = { revealed: true };
        }
      });
      snap.forEach(d => {
        const val = d.data();
        const pid = String(val.pourId);
        if (!nextPours[pid]) nextPours[pid] = {};
        nextPours[pid][val.seat] = val;
      });
      state.data.pours = nextPours;
      state.syncMode = "live";
      state.syncError = null;
      render();
    }, onErr("bourbon_pours")));

    // 3. Flight Matches
    dataUnsubs.push(F.onSnapshot(F.collection(db, "bourbon_matches"), snap => {
      const nextFlights = {
        "1": {
          matches: {},
          revealedPours: (state.data.flights["1"] && state.data.flights["1"].revealedPours) || {},
          revealedAll: Boolean(state.data.flights["1"] && state.data.flights["1"].revealedAll)
        },
        "2": {
          matches: {},
          revealedPours: (state.data.flights["2"] && state.data.flights["2"].revealedPours) || {},
          revealedAll: Boolean(state.data.flights["2"] && state.data.flights["2"].revealedAll)
        }
      };
      snap.forEach(d => {
        const val = d.data();
        const fid = String(val.flightId);
        if (nextFlights[fid]) {
          nextFlights[fid].matches[val.seat] = val;
        }
      });
      state.data.flights = nextFlights;
      state.syncMode = "live";
      state.syncError = null;
      render();
    }, onErr("bourbon_matches")));

    // 4. Reveals (spec force-reveals + barrel cracks)
    dataUnsubs.push(F.onSnapshot(F.collection(db, "bourbon_reveals"), snap => {
      Object.keys(state.data.pours).forEach(pid => {
        if (state.data.pours[pid]) state.data.pours[pid].revealed = false;
      });
      ["1", "2"].forEach(fid => {
        if (!state.data.flights[fid]) state.data.flights[fid] = { matches: {}, revealedPours: {}, revealedAll: false };
        state.data.flights[fid].revealedPours = {};
        state.data.flights[fid].revealedAll = false;
      });

      snap.forEach(d => {
        const val = d.data();
        const pid = String(val.pourId);
        const fid = String(val.flightId);
        if (val.kind === "pour_spec") {
          if (!state.data.pours[pid]) state.data.pours[pid] = {};
          state.data.pours[pid].revealed = true;
        } else if (val.kind === "barrel_crack") {
          if (!state.data.flights[fid]) state.data.flights[fid] = { matches: {}, revealedPours: {}, revealedAll: false };
          state.data.flights[fid].revealedPours[pid] = true;
        }
      });

      D.FLIGHTS.forEach(f => {
        const fid = String(f.id);
        const rp = state.data.flights[fid]?.revealedPours || {};
        state.data.flights[fid].revealedAll = f.pourIds.every(pid => Boolean(rp[String(pid)]));
      });

      state.syncMode = "live";
      state.syncError = null;
      render();
    }, onErr("bourbon_reveals")));
  }

  function attachFirestoreListeners() {
    detachListeners();
    if (!fb || !fb.auth.currentUser) return;
    const { db, F } = fb;
    state.syncMode = "connecting";
    state.syncError = null;
    render();

    // 0. Host invite config (bourbon_config/invite)
    unsubs.push(F.onSnapshot(F.doc(db, "bourbon_config", "invite"), snap => {
      state.data.inviteEmail = snap.exists() ? String(snap.data().ryanEmail || "") : "";
      render();
    }, () => {
      // Non-invited users cannot read bourbon_config/invite; handled cleanly below
    }));

    // 1. Seats (only readable by Haily/admin or invited Ryan; auto-attach game collections once seated/admin)
    unsubs.push(F.onSnapshot(F.collection(db, "bourbon_seats"), snap => {
      const seats = {};
      snap.forEach(d => { seats[d.id] = d.data(); });
      state.data.seats = seats;

      const uid = fb.auth.currentUser && fb.auth.currentUser.uid;
      if (uid) {
        if (seats.haily && seats.haily.ownerId === uid) {
          state.seat = "haily";
          localStorage.setItem(SEAT_KEY, "haily");
        } else if (seats.ryan && seats.ryan.ownerId === uid) {
          state.seat = "ryan";
          localStorage.setItem(SEAT_KEY, "ryan");
        }
      }

      attachGameListenersIfParticipant();
      state.syncMode = "live";
      state.syncError = null;
      render();
    }, err => {
      handleFirestoreError(err, "list", "bourbon_seats");
      state.syncMode = "error";
      state.syncError = isHostAdmin()
        ? "Sync error loading seats. Try refreshing."
        : "Waiting for Haily to enter your Google email in the Host Invite bar so you can join Ryan's seat!";
      render();
    }));
  }

  async function saveRyanInvite(rawEmail) {
    const email = String(rawEmail || "").trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      state.syncError = "Enter a valid Gmail / Google account email for Ryan.";
      render();
      return;
    }
    const user = await ensureSignedIn();
    if (!user || !fb || !isHostAdmin()) return;
    try {
      await fb.F.setDoc(fb.F.doc(fb.db, "bourbon_config", "invite"), {
        ryanEmail: email,
        updatedAt: Math.floor(Date.now())
      });
      state.data.inviteEmail = email;
      state.syncError = null;
      render();
    } catch (err) {
      const info = handleFirestoreError(err, "write", "bourbon_config/invite");
      state.syncError = `Could not save invite: ${info.error}`;
      render();
    }
  }

  async function ensureSignedIn() {
    if (!fb) return null;
    if (fb.auth.currentUser) return fb.auth.currentUser;
    try {
      state.authPopupBlocked = false;
      const provider = new fb.A.GoogleAuthProvider();
      const res = await fb.A.signInWithPopup(fb.auth, provider);
      state.user = res.user;
      return res.user;
    } catch (err) {
      const code = (err && err.code) || "";
      console.warn("Google Sign-In error:", code, err);
      if (
        code === "auth/popup-blocked" ||
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request" ||
        code === "auth/unauthorized-domain"
      ) {
        state.authPopupBlocked = true;
      }
      state.syncError = code === "auth/unauthorized-domain"
        ? "Sign-in domain is still propagating (~60s). Please reload and tap Sign in with Google again."
        : "Sign in with Google to save & sync your picks between Haily and Ryan's phones.";
      render();
      return null;
    }
  }

  async function initFirebase() {
    render();
    try {
      const V = "10.12.2";
      const base = `https://www.gstatic.com/firebasejs/${V}/`;
      const { initializeApp } = await import(base + "firebase-app.js");
      const A = await import(base + "firebase-auth.js");
      const F = await import(base + "firebase-firestore.js");

      const app = initializeApp(D.FIREBASE_CONFIG, "rickhouse-blind-fs");
      const auth = A.getAuth(app);
      const db = F.getFirestore(app);
      fb = { app, auth, db, A, F };

      A.onAuthStateChanged(auth, user => {
        state.authReady = true;
        state.user = user || null;
        if (user) {
          state.authPopupBlocked = false;
          attachFirestoreListeners();
        } else {
          detachListeners();
          state.syncMode = "signin";
          state.data = { inviteEmail: "", seats: {}, pours: {}, flights: {} };
          render();
        }
      });
    } catch (err) {
      console.error("Firebase init failed:", err);
      state.authReady = true;
      state.syncMode = "error";
      state.syncError = "Could not connect to cloud sync. Check your internet connection and reload.";
      render();
    }
  }

  /* ================== FIRESTORE WRITES ================== */
  async function ensureSeatClaimed(playerId) {
    const user = await ensureSignedIn();
    if (!user || !fb) return null;

    const seatDoc = state.data.seats[playerId];
    if (seatDoc && seatDoc.ownerId === user.uid) {
      attachGameListenersIfParticipant();
      return user;
    }
    if (seatDoc && seatDoc.ownerId !== user.uid) {
      state.syncError = `${D.PLAYERS[playerId].name}'s seat is already claimed by another Google account.`;
      render();
      return null;
    }
    if (playerId === "haily" && !isHostAdmin()) {
      state.syncError = "Haily's seat is reserved for Haily's Google account. Tap Ryan's seat to join!";
      render();
      return null;
    }
    const opp = otherPlayer(playerId);
    const oppDoc = state.data.seats[opp];
    if (oppDoc && oppDoc.ownerId === user.uid) {
      state.syncError = `You're already seated as ${D.PLAYERS[opp].name} on this Google account.`;
      render();
      return null;
    }

    const path = `bourbon_seats/${playerId}`;
    try {
      await fb.F.setDoc(fb.F.doc(fb.db, "bourbon_seats", playerId), {
        seat: playerId,
        ownerId: user.uid,
        updatedAt: Math.floor(Date.now())
      });
      state.data.seats[playerId] = { seat: playerId, ownerId: user.uid };
      attachGameListenersIfParticipant();
      return user;
    } catch (err) {
      const info = handleFirestoreError(err, "write", path);
      state.syncError = playerId === "ryan"
        ? "Ask Haily to enter your Google email in his Host Invite box first, then tap Ryan again!"
        : `Could not claim ${D.PLAYERS[playerId].name}'s seat: ${info.error}`;
      render();
      return null;
    }
  }

  async function selectSeat(playerId) {
    const seatDoc = state.data.seats[playerId];
    if (state.user && seatDoc && seatDoc.ownerId !== state.user.uid) {
      state.syncError = `${D.PLAYERS[playerId].name}'s seat is already claimed by another account.`;
      render();
      return;
    }
    state.seat = playerId;
    localStorage.setItem(SEAT_KEY, playerId);
    state.syncError = null;
    render();
    await ensureSeatClaimed(playerId);
  }

  function switchFlight(flightId) {
    state.flightId = flightId;
    const f = D.FLIGHTS.find(x => x.id === flightId);
    state.view = "pour";
    const nextUnrevealed = f.pourIds.find(pid => !isPourRevealed(pid));
    state.activePourId = nextUnrevealed || f.pourIds[0];
    state.targetSlotPourId = null;
    render();
  }

  function openPour(pourId) {
    const p = D.POURS_BY_ID[pourId];
    if (!p) return;
    state.flightId = p.flight;
    state.activePourId = pourId;
    state.view = "pour";
    render();
  }

  function openFlightMatch(flightId) {
    state.flightId = flightId;
    state.view = "match";
    const f = D.FLIGHTS.find(x => x.id === flightId);
    const md = getMatchDraft(flightId);
    const firstEmpty = f.pourIds.find(pid => !md[String(pid)]);
    state.targetSlotPourId = firstEmpty || f.pourIds[0];
    render();
  }

  function openFinale() {
    state.view = "finale";
    render();
  }

  function setDraftField(pourId, field, value) {
    const d = getDraft(pourId);
    d[field] = value;
    render();
  }

  async function unlockNextHint(pourId) {
    if (!state.seat) return;
    const user = await ensureSeatClaimed(state.seat);
    if (!user || !fb) return;

    const current = getUnlockedHintCount(pourId, state.seat);
    const pour = D.POURS_BY_ID[pourId];
    if (current >= pour.hints.length) return;
    const nextCount = current + 1;

    const docId = `${pourId}_${state.seat}`;
    const existing = getPourState(pourId)[state.seat] || {};
    const d = getDraft(pourId);
    const payload = {
      pourId: Number(pourId),
      seat: state.seat,
      ownerId: user.uid,
      proofRange: existing.proofRange || d.proofRange || "",
      exactProof: Number(existing.exactProof != null ? existing.exactProof : d.exactProof),
      mashbill: existing.mashbill || d.mashbill || "",
      age: existing.age || d.age || "",
      finish: existing.finish || d.finish || "",
      price: existing.price || d.price || "",
      rating: Number(existing.rating != null ? existing.rating : d.rating),
      hintsUsed: nextCount,
      locked: Boolean(existing.locked),
      updatedAt: Math.floor(Date.now())
    };

    try {
      await fb.F.setDoc(fb.F.doc(fb.db, "bourbon_pours", docId), payload);
    } catch (err) {
      const info = handleFirestoreError(err, "write", `bourbon_pours/${docId}`);
      state.syncError = `Could not unlock hint: ${info.error}`;
      render();
    }
  }

  async function lockInPour(pourId) {
    if (!state.seat) return;
    const d = getDraft(pourId);
    if (!d.proofRange || !d.mashbill || !d.age || !d.finish || !d.price) return;
    const user = await ensureSeatClaimed(state.seat);
    if (!user || !fb) return;

    const hintsUsed = getUnlockedHintCount(pourId, state.seat);
    const docId = `${pourId}_${state.seat}`;
    const payload = {
      pourId: Number(pourId),
      seat: state.seat,
      ownerId: user.uid,
      proofRange: d.proofRange,
      exactProof: Number(d.exactProof),
      mashbill: d.mashbill,
      age: d.age,
      finish: d.finish,
      price: d.price,
      rating: Number(d.rating),
      hintsUsed,
      locked: true,
      updatedAt: Math.floor(Date.now())
    };

    try {
      await fb.F.setDoc(fb.F.doc(fb.db, "bourbon_pours", docId), payload);
    } catch (err) {
      const info = handleFirestoreError(err, "write", `bourbon_pours/${docId}`);
      state.syncError = `Could not save Pour #${pourId}: ${info.error}`;
      render();
    }
  }

  async function forceRevealPour(pourId) {
    const user = await ensureSignedIn();
    if (!user || !fb) return;
    const pour = D.POURS_BY_ID[pourId];
    const docId = `p_${pourId}`;
    try {
      await fb.F.setDoc(fb.F.doc(fb.db, "bourbon_reveals", docId), {
        kind: "pour_spec",
        pourId: Number(pourId),
        flightId: Number(pour.flight),
        revealedBy: user.uid,
        updatedAt: Math.floor(Date.now())
      });
    } catch (err) {
      const info = handleFirestoreError(err, "create", `bourbon_reveals/${docId}`);
      state.syncError = `Could not reveal Pour #${pourId}: ${info.error}`;
      render();
    }
  }

  function assignBottleToTarget(flightId, bottleId) {
    const md = getMatchDraft(flightId);
    const f = D.FLIGHTS.find(x => x.id === flightId);
    const targetPid = state.targetSlotPourId || f.pourIds[0];
    const targetKey = String(targetPid);

    const existingPidKey = Object.keys(md).find(k => md[k] === bottleId);
    const prevBottleOnTarget = md[targetKey] || null;
    if (existingPidKey && existingPidKey !== targetKey) {
      if (prevBottleOnTarget) md[existingPidKey] = prevBottleOnTarget;
      else delete md[existingPidKey];
    }
    md[targetKey] = bottleId;
    state.matchDrafts[`${state.seat || "none"}:${flightId}`] = md;

    const nextEmpty = f.pourIds.find(pid => !md[String(pid)]);
    if (nextEmpty) state.targetSlotPourId = nextEmpty;
    render();
  }

  async function lockInFlightMatch(flightId) {
    if (!state.seat) return;
    const f = D.FLIGHTS.find(x => x.id === flightId);
    const md = getMatchDraft(flightId);
    if (f.pourIds.some(pid => !md[String(pid)])) return;
    const user = await ensureSeatClaimed(state.seat);
    if (!user || !fb) return;

    const docId = `f${flightId}_${state.seat}`;
    try {
      await fb.F.setDoc(fb.F.doc(fb.db, "bourbon_matches", docId), {
        flightId: Number(flightId),
        seat: state.seat,
        ownerId: user.uid,
        picks: { ...md },
        locked: true,
        updatedAt: Math.floor(Date.now())
      });
    } catch (err) {
      const info = handleFirestoreError(err, "write", `bourbon_matches/${docId}`);
      state.syncError = `Could not save Flight ${f.roman} board: ${info.error}`;
      render();
    }
  }

  async function crackBarrel(flightId, pourId) {
    const user = await ensureSignedIn();
    if (!user || !fb) return;
    const docId = `b_${pourId}`;
    try {
      await fb.F.setDoc(fb.F.doc(fb.db, "bourbon_reveals", docId), {
        kind: "barrel_crack",
        pourId: Number(pourId),
        flightId: Number(flightId),
        revealedBy: user.uid,
        updatedAt: Math.floor(Date.now())
      });
    } catch (err) {
      const info = handleFirestoreError(err, "create", `bourbon_reveals/${docId}`);
      state.syncError = `Could not crack barrel #${pourId}: ${info.error}`;
      render();
    }
  }

  async function crackAllBarrels(flightId) {
    const user = await ensureSignedIn();
    if (!user || !fb) return;
    const f = D.FLIGHTS.find(x => x.id === flightId);
    for (const pid of f.pourIds) {
      if (!isBottleCracked(flightId, pid)) {
        await crackBarrel(flightId, pid);
      }
    }
  }

  async function resetTasting() {
    const user = await ensureSignedIn();
    if (!user || !fb) return;
    if (!isHostAdmin()) {
      state.syncError = "Only the host (Haily) can reset the tasting session.";
      render();
      return;
    }
    const cols = ["bourbon_pours", "bourbon_matches", "bourbon_reveals", "bourbon_seats"];
    for (const col of cols) {
      try {
        const snap = await fb.F.getDocs(fb.F.collection(fb.db, col));
        for (const d of snap.docs) {
          await fb.F.deleteDoc(d.ref);
        }
      } catch (err) {
        handleFirestoreError(err, "delete", col);
      }
    }
    state.drafts = {};
    state.matchDrafts = {};
    render();
  }

  /* ================== SVG HELPERS ================== */
  function championCrestSVG() {
    return `
      <svg viewBox="0 0 180 180" width="124" height="124" aria-hidden="true">
        <defs>
          <radialGradient id="oakG" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#7c512b"/>
            <stop offset="55%" stop-color="#3c2311"/>
            <stop offset="100%" stop-color="#190e07"/>
          </radialGradient>
          <linearGradient id="goldG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffe29c"/>
            <stop offset="50%" stop-color="#e39d34"/>
            <stop offset="100%" stop-color="#9e5a16"/>
          </linearGradient>
        </defs>
        <circle cx="90" cy="90" r="84" fill="#211c19" stroke="#5a3b22" stroke-width="3"/>
        <circle cx="90" cy="90" r="76" fill="url(#oakG)" stroke="url(#goldG)" stroke-width="2.5"/>
        <line x1="36" y1="36" x2="36" y2="144" stroke="rgba(0,0,0,0.28)" stroke-width="2"/>
        <line x1="63" y1="20" x2="63" y2="160" stroke="rgba(0,0,0,0.28)" stroke-width="2"/>
        <line x1="90" y1="15" x2="90" y2="165" stroke="rgba(0,0,0,0.28)" stroke-width="2"/>
        <line x1="117" y1="20" x2="117" y2="160" stroke="rgba(0,0,0,0.28)" stroke-width="2"/>
        <line x1="144" y1="36" x2="144" y2="144" stroke="rgba(0,0,0,0.28)" stroke-width="2"/>
        <circle cx="90" cy="10" r="3.5" fill="url(#goldG)"/>
        <circle cx="90" cy="170" r="3.5" fill="url(#goldG)"/>
        <circle cx="10" cy="90" r="3.5" fill="url(#goldG)"/>
        <circle cx="170" cy="90" r="3.5" fill="url(#goldG)"/>
        <circle cx="33" cy="33" r="3.5" fill="url(#goldG)"/>
        <circle cx="147" cy="33" r="3.5" fill="url(#goldG)"/>
        <circle cx="33" cy="147" r="3.5" fill="url(#goldG)"/>
        <circle cx="147" cy="147" r="3.5" fill="url(#goldG)"/>
        <g transform="translate(90 92)">
          <g transform="rotate(-18) translate(-16 0)">
            <path d="M-9,-28 L9,-28 C12,-14 15,-4 12,8 C10,15 5,18 4,22 L4,28 L10,32 L-10,32 L-4,28 L-4,22 C-5,18 -10,15 -12,8 C-15,-4 -12,-14 -9,-28 Z" fill="rgba(255,240,210,0.14)" stroke="url(#goldG)" stroke-width="2.2"/>
            <path d="M-11,2 C-9,13 -5,17 0,17 C5,17 9,13 11,2 Z" fill="#e58c24"/>
          </g>
          <g transform="rotate(18) translate(16 0)">
            <path d="M-9,-28 L9,-28 C12,-14 15,-4 12,8 C10,15 5,18 4,22 L4,28 L10,32 L-10,32 L-4,28 L-4,22 C-5,18 -10,15 -12,8 C-15,-4 -12,-14 -9,-28 Z" fill="rgba(255,240,210,0.14)" stroke="url(#goldG)" stroke-width="2.2"/>
            <path d="M-11,2 C-9,13 -5,17 0,17 C5,17 9,13 11,2 Z" fill="#e58c24"/>
          </g>
          <polygon points="0,-46 4,-36 14,-36 6,-30 9,-20 0,-26 -9,-20 -6,-30 -14,-36 -4,-36" fill="url(#goldG)"/>
        </g>
      </svg>`;
  }

  function barrelIconSVG() {
    return `
      <svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true" style="flex-shrink:0">
        <ellipse cx="20" cy="20" rx="14" ry="17" fill="#4e3019" stroke="#f2a93b" stroke-width="1.8"/>
        <line x1="8" y1="12" x2="32" y2="12" stroke="#221c19" stroke-width="2.6"/>
        <line x1="8" y1="28" x2="32" y2="28" stroke="#221c19" stroke-width="2.6"/>
        <text x="20" y="23.5" text-anchor="middle" fill="#f6ead6" font-size="11" font-weight="800" font-family="Cinzel, serif">?</text>
      </svg>`;
  }

  /* ================== RENDERERS ================== */
  function renderSeatModal() {
    if (state.seat) return "";
    return `
      <div class="seat-overlay">
        <div class="seat-modal">
          <div class="seat-hero">
            <img src="images/rickhouse-hero.jpg" alt="Haily and Ryan toasting bourbon in the rickhouse">
            <div class="seat-hero-title">
              <div class="kicker">12 Days of Christmas · Blind Tasting</div>
              <h1>The Rickhouse Blind</h1>
            </div>
          </div>
          <div class="seat-body">
            <p>Pull up a barrel and claim your seat. Your guesses stay sealed until both guys lock in.</p>
            <div class="seat-grid">
              ${["haily", "ryan"].map(pid => {
                const p = D.PLAYERS[pid];
                return `
                  <button class="seat-card" data-action="seat" data-player="${pid}">
                    <div class="barrel-medallion lg">
                      <img src="${p.img}" alt="${p.name}">
                    </div>
                    <span class="seat-name">${p.name}</span>
                    <span class="seat-sub">${p.tagline}</span>
                  </button>`;
              }).join("")}
            </div>
          </div>
        </div>
      </div>`;
  }

  function renderHeader() {
    const hTot = computeTotals("haily");
    const rTot = computeTotals("ryan");
    const revealedCount = D.POURS.filter(p => isPourRevealed(p.id)).length;
    const isSignedIn = Boolean(state.user);
    const syncLabel = !isSignedIn
      ? "Sign In to Sync"
      : state.syncMode === "live"
        ? "Live Sync"
        : state.syncMode === "error"
          ? "Sync Error"
          : "Connecting…";
    const syncClass = isSignedIn && state.syncMode === "live"
      ? "live"
      : state.syncMode === "error"
        ? "offline"
        : "";

    const inIframe = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

    return `
      <header class="top-banner">
        <img class="top-banner-img" src="images/rickhouse-hero.jpg" alt="Haily and Ryan in the Rickhouse">
        <div class="top-banner-content">
          <div class="top-bar-row">
            ${isSignedIn ? `
              <span class="sync-pill"><span class="sync-dot ${syncClass}"></span>${syncLabel}</span>
            ` : `
              <button class="icon-btn" data-action="google-signin" style="border-color:var(--amber);color:var(--amber);">Sign in with Google</button>
            `}
            <button class="icon-btn" data-action="switch-seat">Seat: ${state.seat ? D.PLAYERS[state.seat].name : "Pick"}</button>
          </div>
          <div class="banner-titles">
            <h1>The Rickhouse Blind</h1>
            <div class="subtitle">Haily vs. Ryan · 12 Whiskeys · 2 Flights of 6</div>
          </div>
        </div>
      </header>

      <div class="scoreboard-sticky">
        <div class="score-row">
          <div class="score-side">
            <div class="barrel-medallion md ${state.seat === "haily" ? "active-seat" : ""}">
              <img src="${D.PLAYERS.haily.img}" alt="Haily">
            </div>
            <div class="score-meta">
              <div class="score-name">Haily ${state.seat === "haily" ? '<span class="you-tag">You</span>' : ""}</div>
              <div class="score-pts">${hTot.total} <small>pts</small></div>
            </div>
          </div>
          <div class="score-vs">
            <div class="vs-badge">VS</div>
            <div class="progress-mini">${revealedCount}/12 pours</div>
          </div>
          <div class="score-side right">
            <div class="barrel-medallion md ${state.seat === "ryan" ? "active-seat" : ""}">
              <img src="${D.PLAYERS.ryan.img}" alt="Ryan">
            </div>
            <div class="score-meta">
              <div class="score-name">${state.seat === "ryan" ? '<span class="you-tag">You</span>' : ""} Ryan</div>
              <div class="score-pts">${rTot.total} <small>pts</small></div>
            </div>
          </div>
        </div>
      </div>

      ${!isSignedIn && state.authReady ? `
        <div class="notice-banner">
          <span>Sign in with Google so your phone and ${state.seat ? D.PLAYERS[otherPlayer(state.seat)].name + "'s" : "your buddy's"} phone sync live across Flights I &amp; II.</span>
          <button class="icon-btn" data-action="google-signin" style="white-space:nowrap;border-color:var(--amber);color:var(--amber);">Sign in with Google</button>
        </div>
      ` : ""}

      ${(state.authPopupBlocked || inIframe) && !isSignedIn ? `
        <div class="notice-banner">
          <span>Popup blocked? Open directly in your browser to sign in.</span>
          <a class="icon-btn" href="${esc(window.location.href)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;white-space:nowrap;">Open in Browser to Sign In</a>
        </div>
      ` : ""}

      ${isHostAdmin() && !state.data.seats.ryan ? `
        <div class="notice-banner" style="flex-wrap:wrap;gap:8px;">
          <span style="flex:1 1 100%;font-weight:600;">
            ${state.data.inviteEmail
              ? `Ryan's seat unlocked for <b>${esc(state.data.inviteEmail)}</b> (waiting for Ryan to sign in)`
              : "Invite Ryan: enter his Google email to unlock his seat"}
          </span>
          <input id="ryanEmailInput" type="email" placeholder="ryan@gmail.com" value="${esc(state.data.inviteEmail)}"
            style="flex:1;min-width:170px;background:#150e09;border:1px solid var(--oak-border-hi);border-radius:8px;padding:7px 10px;color:var(--cream);font-size:13px;">
          <button class="icon-btn" data-action="save-invite" style="border-color:var(--amber);color:var(--amber);padding:7px 12px;">
            ${state.data.inviteEmail ? "Update" : "Unlock Seat"}
          </button>
        </div>
      ` : ""}

      ${state.syncError ? `<div class="notice-banner error"><span>${esc(state.syncError)}</span></div>` : ""}
    `;
  }

  function renderNav() {
    const f1Done = D.FLIGHTS[0].pourIds.filter(id => isPourRevealed(id)).length;
    const f2Done = D.FLIGHTS[1].pourIds.filter(id => isPourRevealed(id)).length;
    const f1Cracked = D.FLIGHTS[0].pourIds.filter(id => isBottleCracked(1, id)).length;
    const f2Cracked = D.FLIGHTS[1].pourIds.filter(id => isBottleCracked(2, id)).length;

    const currentFlight = D.FLIGHTS.find(f => f.id === state.flightId);

    const railHTML = state.view === "finale" ? "" : `
      <div class="pour-rail">
        ${currentFlight.pourIds.map(pid => {
          const ps = getPourState(pid);
          const hLock = Boolean(ps.haily && ps.haily.locked);
          const rLock = Boolean(ps.ryan && ps.ryan.locked);
          const rev = isPourRevealed(pid);
          const active = state.view === "pour" && state.activePourId === pid;
          return `
            <button class="pour-pill ${active ? "active" : ""} ${rev ? "revealed" : ""}" data-action="open-pour" data-pour="${pid}">
              <span class="pp-num">#${pid}</span>
              <span class="mini-dots">
                <span class="mini-dot ${hLock ? "done" : ""}" title="Haily"></span>
                <span class="mini-dot ${rLock ? "done" : ""}" title="Ryan"></span>
              </span>
              <span class="pp-status">${rev ? "Specs" : "Blind"}</span>
            </button>`;
        }).join("")}
        <button class="pour-pill match-pill ${state.view === "match" ? "active" : ""}" data-action="open-match" data-flight="${currentFlight.id}">
          <span class="pp-num">Match</span>
          <span class="mini-dots">
            <span class="mini-dot ${(getFlightState(currentFlight.id).matches?.haily?.locked) ? "done" : ""}"></span>
            <span class="mini-dot ${(getFlightState(currentFlight.id).matches?.ryan?.locked) ? "done" : ""}"></span>
          </span>
          <span class="pp-status">${isFlightMatchRevealed(currentFlight.id) ? "Open" : "6 Btl"}</span>
        </button>
      </div>`;

    return `
      <nav class="flight-tabs">
        <button class="flight-tab ${state.view !== "finale" && state.flightId === 1 ? "active" : ""}" data-action="flight" data-flight="1">
          <div class="ft-title"><span>Flight I</span><span>${f1Cracked === 6 ? "✓" : `${f1Done}/6`}</span></div>
          <div class="ft-sub">Pours #1–#6 · Today</div>
        </button>
        <button class="flight-tab ${state.view !== "finale" && state.flightId === 2 ? "active" : ""}" data-action="flight" data-flight="2">
          <div class="ft-title"><span>Flight II</span><span>${f2Cracked === 6 ? "✓" : `${f2Done}/6`}</span></div>
          <div class="ft-sub">Pours #7–#12 · Later</div>
        </button>
        <button class="flight-tab finale-tab ${state.view === "finale" ? "active" : ""}" data-action="finale">
          <div class="ft-title">🏆</div>
          <div class="ft-sub">Awards</div>
        </button>
      </nav>
      ${railHTML}
    `;
  }

  function renderPourView() {
    const pour = D.POURS_BY_ID[state.activePourId];
    const flight = D.FLIGHTS.find(f => f.id === pour.flight);
    const ps = getPourState(pour.id);
    const myEntry = ps[state.seat] || {};
    const oppId = otherPlayer(state.seat);
    const oppEntry = ps[oppId] || {};
    const revealed = isPourRevealed(pour.id);

    if (revealed) {
      return renderPourSpecReveal(pour, flight, ps);
    }

    const myLocked = Boolean(myEntry.locked);
    const oppLocked = Boolean(oppEntry.locked);
    const hintsUsed = getUnlockedHintCount(pour.id, state.seat);
    const d = getDraft(pour.id);
    const canLock = Boolean(d.proofRange && d.mashbill && d.age && d.finish && d.price);

    return `
      <section class="ledger-card">
        <div class="card-header">
          <div class="pour-badge-row">
            <div class="pour-barrel-stamp">
              <span>Pour</span>
              <strong>#${pour.id}</strong>
            </div>
            <div class="card-title-block">
              <h2>Flight ${flight.roman} · Blind Pour #${pour.id}</h2>
              <div class="card-sub">Taste blindly, guess specs, lock in before peeking</div>
            </div>
          </div>
        </div>

        <div class="lock-status-row">
          ${["haily", "ryan"].map(pid => {
            const locked = Boolean(ps[pid] && ps[pid].locked);
            const hCount = getUnlockedHintCount(pour.id, pid);
            return `
              <div class="lock-chip ${locked ? "locked" : ""}">
                <div class="barrel-medallion sm"><img src="${D.PLAYERS[pid].img}" alt="${D.PLAYERS[pid].name}"></div>
                <div>
                  <span class="lc-label">${D.PLAYERS[pid].name}</span>
                  <span class="lc-state">${locked ? "✓ Locked In" : "Tasting…"}${hCount ? ` · ${hCount} hint${hCount > 1 ? "s" : ""}` : ""}</span>
                </div>
              </div>`;
          }).join("")}
        </div>

        ${myLocked ? `
          <div class="wax-seal-box">
            <div class="wax-seal-stamp">SEALED<br>IN OAK</div>
            <h3 style="color:var(--amber);font-size:17px;margin-bottom:4px;">Your Card Is Locked In!</h3>
            <p style="font-size:13px;color:var(--parchment);margin:0 0 14px;">
              Waiting for <strong>${D.PLAYERS[oppId].name}</strong> to finish Pour #${pour.id} so the specs unlock together.
            </p>
            <div class="btn-row">
              <button class="secondary-btn" data-action="force-reveal-pour" data-pour="${pour.id}">Reveal Specs Now</button>
            </div>
          </div>
        ` : `
          <div class="hints-panel">
            <div class="hints-head">
              <strong>Need a Rickhouse Clue?</strong>
              <span class="hint-tax-badge">−1 pt each · Paid: ${hintsUsed ? `−${hintsUsed}` : "0"}</span>
            </div>
            ${Array.from({ length: hintsUsed }, (_, idx) => `
              <div class="hint-item">
                <span class="hi-num">Clue ${idx + 1} (−1 pt)</span>
                ${esc(pour.hints[idx])}
              </div>
            `).join("")}
            ${hintsUsed < pour.hints.length ? `
              <button class="hint-unlock-btn" data-action="unlock-hint" data-pour="${pour.id}">
                Tap to Unlock Clue #${hintsUsed + 1} (−1 pt tax)
              </button>
            ` : `<div style="font-size:11.5px;color:var(--muted);text-align:center;">All 3 clues unlocked for Pour #${pour.id}</div>`}
          </div>

          <div class="field-block">
            <div class="field-label">
              <strong>1. Proof</strong>
              <span>+2 pts bracket · +2/+4 exact bonus</span>
            </div>
            <div class="choice-grid cols-3">
              ${D.OPTIONS.proofRange.map(opt => `
                <button class="choice-btn ${d.proofRange === opt.id ? "selected" : ""}" data-action="pick" data-pour="${pour.id}" data-field="proofRange" data-val="${opt.id}">
                  <span class="cb-main">${opt.label}</span>
                  <span class="cb-sub">${opt.sub}</span>
                </button>`).join("")}
            </div>
            <div class="slider-box">
              <div class="slider-top">
                <span style="color:var(--parchment);font-weight:600;">Exact Proof Call</span>
                <span class="slider-val" id="exactProofVal">${d.exactProof} proof</span>
              </div>
              <input type="range" min="80" max="130" step="1" value="${d.exactProof}" data-slider="exactProof" data-pour="${pour.id}">
              <div class="slider-ticks"><span>80</span><span>90</span><span>100</span><span>110</span><span>120</span><span>130</span></div>
            </div>
          </div>

          <div class="field-block">
            <div class="field-label">
              <strong>2. Mash Bill / Style</strong>
              <span>+2 pts</span>
            </div>
            <div class="choice-grid">
              ${D.OPTIONS.mashbill.map(opt => `
                <button class="choice-btn ${d.mashbill === opt.id ? "selected" : ""}" data-action="pick" data-pour="${pour.id}" data-field="mashbill" data-val="${opt.id}">
                  <span class="cb-main">${opt.label}</span>
                  <span class="cb-sub">${opt.sub}</span>
                </button>`).join("")}
            </div>
          </div>

          <div class="field-block">
            <div class="field-label">
              <strong>3. Age Statement</strong>
              <span>+2 pts</span>
            </div>
            <div class="choice-grid">
              ${D.OPTIONS.age.map(opt => `
                <button class="choice-btn ${d.age === opt.id ? "selected" : ""}" data-action="pick" data-pour="${pour.id}" data-field="age" data-val="${opt.id}">
                  <span class="cb-main">${opt.label}</span>
                  <span class="cb-sub">${opt.sub}</span>
                </button>`).join("")}
            </div>
          </div>

          <div class="field-block">
            <div class="field-label">
              <strong>4. Finish / Process</strong>
              <span>+2 pts</span>
            </div>
            <div class="choice-grid">
              ${D.OPTIONS.finish.map(opt => `
                <button class="choice-btn ${d.finish === opt.id ? "selected" : ""}" data-action="pick" data-pour="${pour.id}" data-field="finish" data-val="${opt.id}">
                  <span class="cb-main">${opt.label}</span>
                  <span class="cb-sub">${opt.sub}</span>
                </button>`).join("")}
            </div>
          </div>

          <div class="field-block">
            <div class="field-label">
              <strong>5. Retail Price Tier</strong>
              <span>+2 pts</span>
            </div>
            <div class="choice-grid">
              ${D.OPTIONS.price.map(opt => `
                <button class="choice-btn ${d.price === opt.id ? "selected" : ""}" data-action="pick" data-pour="${pour.id}" data-field="price" data-val="${opt.id}">
                  <span class="cb-main">${opt.label}</span>
                  <span class="cb-sub">${opt.sub}</span>
                </button>`).join("")}
            </div>
          </div>

          <div class="field-block">
            <div class="field-label">
              <strong>Your Pour Rating</strong>
              <span>For personal #1 &amp; awards (0 pts)</span>
            </div>
            <div class="slider-box">
              <div class="slider-top">
                <span style="color:var(--parchment);font-weight:600;">How good is Pour #${pour.id}?</span>
                <span class="slider-val" id="ratingVal">${Number(d.rating).toFixed(1)} / 10</span>
              </div>
              <input type="range" min="1" max="10" step="0.5" value="${d.rating}" data-slider="rating" data-pour="${pour.id}">
              <div class="slider-ticks"><span>1 Drain</span><span>5 Solid</span><span>7.5 Great</span><span>10 Unicorn</span></div>
            </div>
          </div>

          <button class="primary-btn wax-btn" data-action="lock-pour" data-pour="${pour.id}" ${canLock ? "" : "disabled"}>
            ${canLock ? `Seal & Lock In Pour #${pour.id}` : "Select All 5 Specs to Lock In"}
          </button>
          ${oppLocked ? `<p style="text-align:center;font-size:12px;color:var(--green);margin:8px 0 0;">${D.PLAYERS[oppId].name} is already locked in—lock yours to flip the specs!</p>` : ""}
        `}
      </section>
    `;
  }

  function renderPourSpecReveal(pour, flight, ps) {
    const hs = scorePourForPlayer(pour.id, "haily");
    const rs = scorePourForPlayer(pour.id, "ryan");
    const hg = ps.haily || {};
    const rg = ps.ryan || {};
    const cracked = isBottleCracked(flight.id, pour.id);

    const specRows = [
      {
        cat: "Proof",
        actual: pour.proofDisplay,
        detail: "Exact bonus: ±1.5 = +4 pts · ±5 = +2 pts",
        hText: hg.locked ? `${optionLabel("proofRange", hg.proofRange)} (${hg.exactProof})` : "—",
        rText: rg.locked ? `${optionLabel("proofRange", rg.proofRange)} (${rg.exactProof})` : "—",
        hPts: hs.proofRangePts + hs.exactProofPts,
        rPts: rs.proofRangePts + rs.exactProofPts
      },
      {
        cat: "Mash Bill",
        actual: optionLabel("mashbill", pour.mashbill),
        detail: pour.mashbillDetail,
        hText: hg.locked ? optionLabel("mashbill", hg.mashbill) : "—",
        rText: rg.locked ? optionLabel("mashbill", rg.mashbill) : "—",
        hPts: hs.mashbillPts,
        rPts: rs.mashbillPts
      },
      {
        cat: "Age Statement",
        actual: pour.ageDetail,
        detail: `Bracket: ${optionLabel("age", pour.age)}`,
        hText: hg.locked ? optionLabel("age", hg.age) : "—",
        rText: rg.locked ? optionLabel("age", rg.age) : "—",
        hPts: hs.agePts,
        rPts: rs.agePts
      },
      {
        cat: "Finish / Process",
        actual: optionLabel("finish", pour.finish),
        detail: pour.finishDetail,
        hText: hg.locked ? optionLabel("finish", hg.finish) : "—",
        rText: rg.locked ? optionLabel("finish", rg.finish) : "—",
        hPts: hs.finishPts,
        rPts: rs.finishPts
      },
      {
        cat: "Retail Price",
        actual: `$${pour.retailPrice} Retail`,
        detail: `Secondary market: ~$${pour.secondaryPrice}`,
        hText: hg.locked ? optionLabel("price", hg.price) : "—",
        rText: rg.locked ? optionLabel("price", rg.price) : "—",
        hPts: hs.pricePts,
        rPts: rs.pricePts
      }
    ];

    const idxInFlight = flight.pourIds.indexOf(pour.id);
    const nextPourId = flight.pourIds[idxInFlight + 1];
    const allFlightRevealed = flight.pourIds.every(pid => isPourRevealed(pid));

    return `
      <section class="ledger-card">
        <div class="card-header">
          <div class="pour-badge-row">
            <div class="pour-barrel-stamp">
              <span>Pour</span>
              <strong>#${pour.id}</strong>
            </div>
            <div class="card-title-block">
              <h2>${cracked ? esc(pour.name) : `Pour #${pour.id} — Specs Uncovered`}</h2>
              <div class="card-sub">${cracked ? esc(pour.distillery) : `Flight ${flight.roman} · Identity sealed until the 6-Bottle Match`}</div>
            </div>
          </div>
        </div>

        ${!cracked ? `
          <div class="sealed-bottle-banner">
            ${barrelIconSVG()}
            <div>
              <strong>Bottle Identity Still Sealed!</strong>
              <span>Use these uncovered specs on your Flight ${flight.roman} Clue Board to match all 6 bottles.</span>
            </div>
          </div>
        ` : ""}

        <div class="pour-totals">
          <div class="pt-box">
            <div class="pt-who">Haily · Pour #${pour.id}</div>
            <div class="pt-num">${hs.total >= 0 ? `+${hs.total}` : hs.total}</div>
            <div class="pt-sub">
              ${hs.hintsUsed ? `Hints: −${hs.hintsUsed} · ` : ""}Rating: ${hg.rating != null ? `${Number(hg.rating).toFixed(1)}/10` : "—"}
            </div>
          </div>
          <div class="pt-box">
            <div class="pt-who">Ryan · Pour #${pour.id}</div>
            <div class="pt-num">${rs.total >= 0 ? `+${rs.total}` : rs.total}</div>
            <div class="pt-sub">
              ${rs.hintsUsed ? `Hints: −${rs.hintsUsed} · ` : ""}Rating: ${rg.rating != null ? `${Number(rg.rating).toFixed(1)}/10` : "—"}
            </div>
          </div>
        </div>

        <div class="spec-reveal-grid">
          ${specRows.map(r => `
            <div class="spec-row-card">
              <div class="spec-row-top">
                <span class="sr-cat">${r.cat}</span>
                <span class="sr-actual">${esc(r.actual)}</span>
              </div>
              <div class="spec-row-detail">${esc(r.detail)}</div>
              <div class="spec-compare">
                <div class="guess-pill ${r.hPts > 0 ? "hit" : "miss"}">
                  <span><b>H:</b> ${esc(r.hText)}</span>
                  <span class="gp-pts">${r.hPts > 0 ? `+${r.hPts}` : "0"}</span>
                </div>
                <div class="guess-pill ${r.rPts > 0 ? "hit" : "miss"}">
                  <span><b>R:</b> ${esc(r.rText)}</span>
                  <span class="gp-pts">${r.rPts > 0 ? `+${r.rPts}` : "0"}</span>
                </div>
              </div>
            </div>
          `).join("")}
        </div>

        ${nextPourId ? `
          <button class="primary-btn" data-action="open-pour" data-pour="${nextPourId}">
            Next Up: Blind Pour #${nextPourId} →
          </button>
        ` : `
          <button class="primary-btn" data-action="open-match" data-flight="${flight.id}">
            ${allFlightRevealed ? `Go to Flight ${flight.roman} 6-Bottle Match →` : `View Flight ${flight.roman} Match Board →`}
          </button>
        `}
      </section>
    `;
  }

  function renderFlightMatchView() {
    const flight = D.FLIGHTS.find(f => f.id === state.flightId);
    const fs = getFlightState(flight.id);
    const matches = fs.matches || {};
    const myMatch = matches[state.seat] || {};
    const oppId = otherPlayer(state.seat);
    const oppMatch = matches[oppId] || {};
    const revealedCount = flight.pourIds.filter(pid => isPourRevealed(pid)).length;
    const matchUnlocked = isFlightMatchRevealed(flight.id);

    if (matchUnlocked) {
      return renderFlightBarrelReveal(flight, fs);
    }

    const md = getMatchDraft(flight.id);
    const assignedCount = flight.pourIds.filter(pid => Boolean(md[String(pid)])).length;
    const allAssigned = assignedCount === flight.pourIds.length;
    const targetPid = state.targetSlotPourId || flight.pourIds[0];

    return `
      <section class="ledger-card">
        <div class="card-header">
          <div class="pour-badge-row">
            <div class="pour-barrel-stamp">
              <span>Flight</span>
              <strong>${flight.roman}</strong>
            </div>
            <div class="card-title-block">
              <h2>6-Bottle Matching Board</h2>
              <div class="card-sub">+3 pts per match · +3 pt clean sweep for 6/6</div>
            </div>
          </div>
        </div>

        <div class="lock-status-row">
          ${["haily", "ryan"].map(pid => {
            const locked = Boolean(matches[pid] && matches[pid].locked);
            return `
              <div class="lock-chip ${locked ? "locked" : ""}">
                <div class="barrel-medallion sm"><img src="${D.PLAYERS[pid].img}" alt="${D.PLAYERS[pid].name}"></div>
                <div>
                  <span class="lc-label">${D.PLAYERS[pid].name}</span>
                  <span class="lc-state">${locked ? "✓ Board Locked" : "Matching…"}</span>
                </div>
              </div>`;
          }).join("")}
        </div>

        ${revealedCount < 6 ? `
          <div class="notice-banner">
            <span>You've uncovered specs on <b>${revealedCount} of 6</b> pours in Flight ${flight.roman}. Finish all 6 pours for full clues before locking in!</span>
          </div>
        ` : ""}

        ${myMatch.locked ? `
          <div class="wax-seal-box">
            <div class="wax-seal-stamp">MATCH<br>SEALED</div>
            <h3 style="color:var(--amber);font-size:17px;margin-bottom:4px;">Flight ${flight.roman} Picks Locked!</h3>
            <p style="font-size:13px;color:var(--parchment);margin:0 0 14px;">
              Waiting for <strong>${D.PLAYERS[oppId].name}</strong> to lock his 6-bottle board before cracking the barrels.
            </p>
            <button class="secondary-btn" data-action="crack-all" data-flight="${flight.id}">Crack Barrels Anyway</button>
          </div>
        ` : `
          <div class="match-instructions">
            <strong>How to match:</strong> Tap a <b>Pour Slot</b> below (highlighted in amber), then tap the <b>Bottle Name</b> you think belongs in that glass. Tapping an already-assigned bottle swaps them automatically.
          </div>

          <div class="field-label">
            <strong>Flight ${flight.roman} Candidate Bottles (Shuffled)</strong>
            <span>Assigning to Pour #${targetPid}</span>
          </div>
          <div class="bottle-pool">
            ${flight.shuffledBottleIds.map(bid => {
              const bottle = D.BOTTLES_BY_ID[bid];
              const assignedPourKey = Object.keys(md).find(k => md[k] === bid);
              const isSelectedForTarget = md[String(targetPid)] === bid;
              return `
                <button class="bottle-chip ${assignedPourKey ? "used" : ""} ${isSelectedForTarget ? "active-pick" : ""}" data-action="assign-bottle" data-flight="${flight.id}" data-bottle="${bid}">
                  <span>${esc(bottle.name)}</span>
                  <span class="bc-assigned">${assignedPourKey ? `→ Pour #${assignedPourKey}` : "Tap to assign"}</span>
                </button>`;
            }).join("")}
          </div>

          <div class="field-label">
            <strong>Your Flight ${flight.roman} Clue Board</strong>
            <span>${assignedCount}/6 matched</span>
          </div>
          <div class="match-slot-list">
            ${flight.pourIds.map(pid => {
              const pour = D.POURS_BY_ID[pid];
              const ps = getPourState(pid);
              const rev = isPourRevealed(pid);
              const myRating = ps[state.seat]?.rating;
              const pickedBid = md[String(pid)];
              const pickedBottle = pickedBid ? D.BOTTLES_BY_ID[pickedBid] : null;
              const isTarget = targetPid === pid;
              return `
                <div class="match-slot ${isTarget ? "targeting" : ""}" data-action="select-slot" data-pour="${pid}">
                  <div class="match-slot-head">
                    <strong>Pour #${pid}</strong>
                    <span style="font-size:11px;color:var(--muted);">
                      ${myRating != null ? `Your rating: ${Number(myRating).toFixed(1)}/10` : "Not rated yet"}
                    </span>
                  </div>
                  <div class="clue-pills">
                    ${rev ? `
                      <span class="clue-pill">${esc(pour.proofDisplay)}</span>
                      <span class="clue-pill">${esc(optionLabel("mashbill", pour.mashbill))}</span>
                      <span class="clue-pill">${esc(pour.ageDetail)}</span>
                      <span class="clue-pill">${esc(optionLabel("finish", pour.finish))}</span>
                      <span class="clue-pill">$${pour.retailPrice} retail</span>
                    ` : `<span class="clue-pill">Specs still blind — taste Pour #${pid} first</span>`}
                  </div>
                  <div class="slot-assign-bar ${pickedBottle ? "" : "empty"}">
                    <span>${pickedBottle ? esc(pickedBottle.name) : "Tap here, then pick a bottle above…"}</span>
                    <span style="font-size:11px;color:var(--amber);">${isTarget ? "ACTIVE" : "EDIT"}</span>
                  </div>
                </div>`;
            }).join("")}
          </div>

          <button class="primary-btn wax-btn" data-action="lock-match" data-flight="${flight.id}" ${allAssigned ? "" : "disabled"}>
            ${allAssigned ? `Seal & Lock Flight ${flight.roman} Board` : `Match All 6 Pours to Lock In (${assignedCount}/6)`}
          </button>
          ${oppMatch.locked ? `<p style="text-align:center;font-size:12px;color:var(--green);margin:8px 0 0;">${D.PLAYERS[oppId].name} is locked in—lock yours to crack the barrels!</p>` : ""}
        `}
      </section>
    `;
  }

  function renderFlightBarrelReveal(flight, fs) {
    const matches = fs.matches || {};
    const hPicks = matches.haily?.picks || {};
    const rPicks = matches.ryan?.picks || {};
    const hfm = scoreFlightMatchForPlayer(flight.id, "haily");
    const rfm = scoreFlightMatchForPlayer(flight.id, "ryan");
    const hFlightTot = computeTotals("haily", flight.id);
    const rFlightTot = computeTotals("ryan", flight.id);
    const allCracked = flight.pourIds.every(pid => isBottleCracked(flight.id, pid));

    return `
      <section class="ledger-card">
        <div class="card-header">
          <div class="pour-badge-row">
            <div class="pour-barrel-stamp">
              <span>Flight</span>
              <strong>${flight.roman}</strong>
            </div>
            <div class="card-title-block">
              <h2>Crack the Barrels!</h2>
              <div class="card-sub">Reveal each bottle one-by-one or crack all 6 at once</div>
            </div>
          </div>
        </div>

        <div class="pour-totals">
          <div class="pt-box">
            <div class="pt-who">Haily · Flight ${flight.roman}</div>
            <div class="pt-num">${hFlightTot.total} <small style="font-size:12px;color:var(--muted);">pts</small></div>
            <div class="pt-sub">Specs: ${hFlightTot.specPts} · Match: ${hfm.hits}/6 (+${hfm.total})</div>
          </div>
          <div class="pt-box">
            <div class="pt-who">Ryan · Flight ${flight.roman}</div>
            <div class="pt-num">${rFlightTot.total} <small style="font-size:12px;color:var(--muted);">pts</small></div>
            <div class="pt-sub">Specs: ${rFlightTot.specPts} · Match: ${rfm.hits}/6 (+${rfm.total})</div>
          </div>
        </div>

        ${!allCracked ? `
          <button class="primary-btn" style="margin-bottom:14px;" data-action="crack-all" data-flight="${flight.id}">
            Crack All 6 Barrels Now
          </button>
        ` : ""}

        ${flight.pourIds.map(pid => {
          const pour = D.POURS_BY_ID[pid];
          const cracked = isBottleCracked(flight.id, pid);
          if (!cracked) {
            return `
              <div class="barrel-reveal-card unopened">
                <div style="font-family:'Cinzel',serif;font-size:16px;color:var(--amber);margin-bottom:4px;">Pour #${pid}</div>
                <div style="font-size:12px;color:var(--muted);margin-bottom:10px;">${esc(pour.proofDisplay)} · ${esc(optionLabel("mashbill", pour.mashbill))} · $${pour.retailPrice} retail</div>
                <button class="primary-btn wax-btn" style="max-width:260px;" data-action="crack-one" data-flight="${flight.id}" data-pour="${pid}">
                  Crack Barrel #${pid}
                </button>
              </div>`;
          }

          const hPickId = hPicks[String(pid)];
          const rPickId = rPicks[String(pid)];
          const hHit = hPickId === pour.bottleId;
          const rHit = rPickId === pour.bottleId;
          const hPickName = hPickId && D.BOTTLES_BY_ID[hPickId] ? D.BOTTLES_BY_ID[hPickId].name : "—";
          const rPickName = rPickId && D.BOTTLES_BY_ID[rPickId] ? D.BOTTLES_BY_ID[rPickId].name : "—";
          const ps = getPourState(pid);

          return `
            <div class="barrel-reveal-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <span class="clue-pill">POUR #${pid}</span>
                <span style="font-size:11.5px;color:var(--amber);font-weight:700;">$${pour.retailPrice} Retail · $${pour.secondaryPrice} 2nd</span>
              </div>
              <div class="bottle-title">${esc(pour.name)}</div>
              <div class="bottle-distillery">${esc(pour.distillery)} · <b>${esc(pour.proofDisplay)}</b> · ${esc(pour.ageDetail)}</div>

              <div class="spec-compare" style="margin-bottom:8px;">
                <div class="guess-pill ${hHit ? "hit" : "miss"}">
                  <span><b>H:</b> ${esc(hPickName)}</span>
                  <span class="gp-pts">${hHit ? "+3" : "0"}</span>
                </div>
                <div class="guess-pill ${rHit ? "hit" : "miss"}">
                  <span><b>R:</b> ${esc(rPickName)}</span>
                  <span class="gp-pts">${rHit ? "+3" : "0"}</span>
                </div>
              </div>

              <div style="font-size:11.5px;color:var(--parchment);margin-bottom:6px;">
                <b>Mashbill:</b> ${esc(pour.mashbillDetail)}<br>
                <b>Ratings:</b> Haily ${ps.haily?.rating != null ? `${Number(ps.haily.rating).toFixed(1)}/10` : "—"} · Ryan ${ps.ryan?.rating != null ? `${Number(ps.ryan.rating).toFixed(1)}/10` : "—"}
              </div>
              <div style="font-size:11.5px;color:var(--muted);font-style:italic;">${esc(pour.lore)}</div>

              <div class="tasting-notes-box">
                <p><strong>Nose:</strong> ${esc(pour.tastingNotes.nose)}</p>
                <p><strong>Palate:</strong> ${esc(pour.tastingNotes.palate)}</p>
                <p><strong>Finish:</strong> ${esc(pour.tastingNotes.finish)} <span style="color:var(--muted);">(${esc(pour.tastingNotes.source)})</span></p>
              </div>
            </div>`;
        }).join("")}

        ${allCracked && flight.id === 1 ? `
          <div class="wax-seal-box" style="margin-top:14px;">
            <div class="crest-wrap" style="padding:0 0 8px;">${championCrestSVG()}</div>
            <h3 style="color:var(--amber);font-size:18px;margin-bottom:4px;">Halftime Standings Saved!</h3>
            <p style="font-size:13px;color:var(--parchment);margin:0 0 12px;">
              ${hFlightTot.total === rFlightTot.total
                ? `Dead heat after Flight I (${hFlightTot.total} – ${rFlightTot.total})!`
                : `${hFlightTot.total > rFlightTot.total ? "Haily" : "Ryan"} leads Flight I, ${Math.max(hFlightTot.total, rFlightTot.total)} – ${Math.min(hFlightTot.total, rFlightTot.total)}!`}
              Your scores stay saved automatically until you're ready for <b>Flight II (Pours #7–#12)</b>.
            </p>
            <div class="btn-row">
              <button class="primary-btn" data-action="flight" data-flight="2">Preview Flight II →</button>
              <button class="secondary-btn" data-action="finale">Halftime Awards</button>
            </div>
          </div>
        ` : ""}

        ${allCracked && flight.id === 2 ? `
          <button class="primary-btn" style="margin-top:12px;" data-action="finale">
            🏆 View Grand Finale &amp; Master Taster Awards →
          </button>
        ` : ""}
      </section>
    `;
  }

  function renderFinaleView() {
    const hTot = computeTotals("haily");
    const rTot = computeTotals("ryan");
    const hF1 = computeTotals("haily", 1);
    const rF1 = computeTotals("ryan", 1);
    const hF2 = computeTotals("haily", 2);
    const rF2 = computeTotals("ryan", 2);

    const crackedPours = D.POURS.filter(p => isBottleCracked(p.flight, p.id));
    const winnerId = hTot.total > rTot.total ? "haily" : rTot.total > hTot.total ? "ryan" : null;

    const ranked = crackedPours.map(p => {
      const ps = getPourState(p.id);
      const hr = ps.haily?.rating != null ? Number(ps.haily.rating) : null;
      const rr = ps.ryan?.rating != null ? Number(ps.ryan.rating) : null;
      const vals = [hr, rr].filter(v => v != null);
      const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
      const diff = (hr != null && rr != null) ? Math.abs(hr - rr) : 0;
      return { pour: p, hr, rr, avg, diff };
    }).sort((a, b) => b.avg - a.avg);

    const hFav = [...ranked].filter(x => x.hr != null).sort((a, b) => b.hr - a.hr)[0];
    const rFav = [...ranked].filter(x => x.rr != null).sort((a, b) => b.rr - a.rr)[0];
    const bigDisagree = [...ranked].filter(x => x.hr != null && x.rr != null).sort((a, b) => b.diff - a.diff)[0];
    const bestValue = [...ranked].filter(x => x.avg > 0 && x.pour.retailPrice <= 50).sort((a, b) => b.avg - a.avg)[0];

    const hiProofAvg = pid => {
      const vals = crackedPours
        .filter(p => p.proof > 100)
        .map(p => getPourState(p.id)[pid]?.rating)
        .filter(v => v != null)
        .map(Number);
      return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length) : null;
    };
    const hHi = hiProofAvg("haily");
    const rHi = hiProofAvg("ryan");
    const proofHound = (hHi != null && rHi != null)
      ? (hHi === rHi ? "Tied Proof Hounds" : hHi > rHi ? `Haily (${hHi.toFixed(1)} avg)` : `Ryan (${rHi.toFixed(1)} avg)`)
      : "Unlocks as high-proof pours reveal";

    return `
      <section class="ledger-card">
        <div class="crest-wrap">
          ${winnerId ? `
            <div class="barrel-medallion lg active-seat" style="margin:0 auto 10px;">
              <img src="${D.PLAYERS[winnerId].img}" alt="${D.PLAYERS[winnerId].name}">
            </div>
          ` : championCrestSVG()}
          <div style="font-size:11px;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:var(--amber);">
            ${crackedPours.length === 12 ? "Grand Finale · Master Taster" : crackedPours.length >= 6 ? "Halftime Standings" : "Live Rickhouse Standings"}
          </div>
          <h2 style="font-size:24px;margin-top:4px;color:var(--cream);">
            ${winnerId ? `${D.PLAYERS[winnerId].name} Leads the Rickhouse` : "Dead Heat at the Barrel"}
          </h2>
          <div style="font-size:13px;color:var(--parchment);margin-top:4px;">
            Haily <b>${hTot.total}</b> pts · Ryan <b>${rTot.total}</b> pts (${crackedPours.length}/12 bottles revealed)
          </div>
        </div>

        <div class="spec-reveal-grid">
          ${[
            ["Flight I Subtotal", hF1.total, rF1.total],
            ["Flight II Subtotal", hF2.total, rF2.total],
            ["Proof + Exact Bonus", hTot.proofRange + hTot.exactProof, rTot.proofRange + rTot.exactProof],
            ["Mash Bill / Age / Finish / Price", hTot.mashbill + hTot.age + hTot.finish + hTot.price, rTot.mashbill + rTot.age + rTot.finish + rTot.price],
            ["Bottle Matches", `${hTot.matchHits} (+${hTot.matchPts})`, `${rTot.matchHits} (+${rTot.matchPts})`],
            ["Hint Tax Paid", `${hTot.hintPenalty} (${hTot.hintsUsed})`, `${rTot.hintPenalty} (${rTot.hintsUsed})`]
          ].map(([label, hv, rv]) => `
            <div class="spec-row-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span style="font-size:12px;color:var(--parchment);font-weight:600;">${label}</span>
              <span style="font-size:12.5px;font-weight:800;color:var(--amber);white-space:nowrap;">H: ${hv} &nbsp;|&nbsp; R: ${rv}</span>
            </div>
          `).join("")}
        </div>

        <div class="award-grid">
          <div class="award-card">
            <div class="aw-kicker">Haily's #1 Pour</div>
            <div class="aw-main">${hFav ? esc(hFav.pour.name) : "TBD"}</div>
            <div class="aw-sub">${hFav ? `Rated ${hFav.hr.toFixed(1)}/10 · $${hFav.pour.retailPrice} retail` : "Crack a flight to see"}</div>
          </div>
          <div class="award-card">
            <div class="aw-kicker">Ryan's #1 Pour</div>
            <div class="aw-main">${rFav ? esc(rFav.pour.name) : "TBD"}</div>
            <div class="aw-sub">${rFav ? `Rated ${rFav.rr.toFixed(1)}/10 · $${rFav.pour.retailPrice} retail` : "Crack a flight to see"}</div>
          </div>
          <div class="award-card">
            <div class="aw-kicker">Biggest Disagreement</div>
            <div class="aw-main">${bigDisagree ? esc(bigDisagree.pour.name) : "TBD"}</div>
            <div class="aw-sub">${bigDisagree ? `H: ${bigDisagree.hr.toFixed(1)} vs R: ${bigDisagree.rr.toFixed(1)} (Δ ${bigDisagree.diff.toFixed(1)})` : "Needs both ratings"}</div>
          </div>
          <div class="award-card">
            <div class="aw-kicker">Proof Hound (>100°)</div>
            <div class="aw-main">${esc(proofHound)}</div>
            <div class="aw-sub">${bestValue ? `Best Value ≤$50: ${esc(bestValue.pour.name)} (${bestValue.avg.toFixed(1)})` : "Who loves the heat?"}</div>
          </div>
        </div>

        <div class="field-label" style="margin-top:16px;">
          <strong>Revealed Whiskey Rankings</strong>
          <span>Combined Rating</span>
        </div>
        ${ranked.length === 0 ? `
          <div style="text-align:center;padding:18px;font-size:13px;color:var(--muted);background:var(--bg-inset);border-radius:12px;border:1px dashed var(--oak-border);">
            Crack the barrels after Flight I to populate the spoiler-free leaderboard!
          </div>
        ` : ranked.map((item, idx) => `
          <div class="leaderboard-row">
            <div class="lb-rank">#${idx + 1}</div>
            <div class="lb-info">
              <strong>${esc(item.pour.name)}</strong>
              <span>Pour #${item.pour.id} · ${esc(item.pour.proofDisplay)} · $${item.pour.retailPrice} retail · H: ${item.hr != null ? item.hr.toFixed(1) : "—"} / R: ${item.rr != null ? item.rr.toFixed(1) : "—"}</span>
            </div>
            <div class="lb-score">${item.avg.toFixed(1)} ★</div>
          </div>
        `).join("")}
      </section>
    `;
  }

  function render() {
    const root = document.getElementById("app");
    if (!root) return;

    const mainView = state.view === "finale"
      ? renderFinaleView()
      : state.view === "match"
        ? renderFlightMatchView()
        : renderPourView();

    root.innerHTML = `
      ${renderSeatModal()}
      <div class="app-shell">
        ${renderHeader()}
        ${renderNav()}
        ${mainView}
        <footer class="footer-bar">
          <span>The Rickhouse Blind · 2 Flights of 6</span>
          <div style="display:flex;gap:12px;align-items:center;">
            ${state.user ? `<button class="danger-link" style="color:var(--muted);" data-action="sign-out">Sign Out</button>` : ""}
            <button class="danger-link" data-action="reset-tasting">Reset Tasting</button>
          </div>
        </footer>
      </div>
    `;
  }

  /* ================== EVENT DELEGATION ================== */
  document.addEventListener("click", async e => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;

    if (action === "seat") {
      await selectSeat(el.dataset.player);
    } else if (action === "save-invite") {
      const inp = document.getElementById("ryanEmailInput");
      await saveRyanInvite(inp ? inp.value : "");
    } else if (action === "google-signin") {
      await ensureSignedIn();
    } else if (action === "sign-out") {
      if (fb) await fb.A.signOut(fb.auth);
    } else if (action === "switch-seat") {
      state.seat = null;
      render();
    } else if (action === "flight") {
      switchFlight(Number(el.dataset.flight));
    } else if (action === "open-pour") {
      openPour(Number(el.dataset.pour));
    } else if (action === "open-match") {
      openFlightMatch(Number(el.dataset.flight));
    } else if (action === "finale") {
      openFinale();
    } else if (action === "pick") {
      setDraftField(Number(el.dataset.pour), el.dataset.field, el.dataset.val);
    } else if (action === "unlock-hint") {
      await unlockNextHint(Number(el.dataset.pour));
    } else if (action === "lock-pour") {
      await lockInPour(Number(el.dataset.pour));
    } else if (action === "force-reveal-pour") {
      if (confirm("Reveal specs for this pour before the other guy locks in? (Bottle name stays hidden!)")) {
        await forceRevealPour(Number(el.dataset.pour));
      }
    } else if (action === "select-slot") {
      state.targetSlotPourId = Number(el.dataset.pour);
      render();
    } else if (action === "assign-bottle") {
      assignBottleToTarget(Number(el.dataset.flight), el.dataset.bottle);
    } else if (action === "lock-match") {
      await lockInFlightMatch(Number(el.dataset.flight));
    } else if (action === "crack-one") {
      await crackBarrel(Number(el.dataset.flight), Number(el.dataset.pour));
    } else if (action === "crack-all") {
      await crackAllBarrels(Number(el.dataset.flight));
    } else if (action === "reset-tasting") {
      if (confirm("Start a brand-new tasting and erase saved Flight I & II scores?")) {
        await resetTasting();
      }
    }
  });

  document.addEventListener("input", e => {
    const slider = e.target.closest("input[data-slider]");
    if (!slider) return;
    const pourId = Number(slider.dataset.pour);
    const field = slider.dataset.slider;
    const val = Number(slider.value);
    const d = getDraft(pourId);
    d[field] = val;
    if (field === "exactProof") {
      const label = document.getElementById("exactProofVal");
      if (label) label.textContent = `${val} proof`;
    } else if (field === "rating") {
      const label = document.getElementById("ratingVal");
      if (label) label.textContent = `${val.toFixed(1)} / 10`;
    }
  });

  initFirebase();
})();

/* Portau app UI */
(function () {
  "use strict";
  const P = window.Portau;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const RANKS = P.RANKS;
  const SUITNAME = { bloom: "Blooms", core: "Cores", moon: "Moons", sun: "Suns" };
  const RANKWORD = ["Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Jack", "Queen", "King"];
  const bridge = window.Android || null;

  // ---------- storage ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem("portau." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("portau." + k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem("portau." + k); } catch (e) {} },
  };
  const settings = Object.assign({ theme: "lastbloom", previews: true, vibrate: true, speed: "normal", dim: true, sound: true }, store.get("settings", {}));
  const saveSettings = () => store.set("settings", settings);

  const THEMES = [
    { id: "lastbloom", name: "Lastbloom Lounge", sub: "at the Lastbloom Lounge", sw: "linear-gradient(135deg,#103029,#0B201C)", ink: "#EBD3A6" },
    { id: "orokin", name: "Orokin Marble", sub: "a game of placement", sw: "linear-gradient(135deg,#FBF8F1,#E5DAC2)", ink: "#8E6B1F" },
    { id: "neon", name: "Neon 1999", sub: "after hours", sw: "linear-gradient(135deg,#12041F,#3B0855)", ink: "#FF5FA2" },
  ];

  // ---------- card art (engraved metal) ----------
  const ICON = {
    bloom: '<circle cx="12" cy="6.5" r="3.5"/><circle cx="17.2" cy="10.3" r="3.5"/><circle cx="15.2" cy="16.5" r="3.5"/><circle cx="8.8" cy="16.5" r="3.5"/><circle cx="6.8" cy="10.3" r="3.5"/><circle cx="12" cy="12" r="1.6"/>',
    core: '<path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z"/><circle cx="12" cy="12" r="3"/>',
    moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
    joker: '<path d="M12 2.5l2.6 6.1 6.6.6-5 4.4 1.5 6.5L12 16.7l-5.7 3.4 1.5-6.5-5-4.4 6.6-.6z"/>',
    crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z"/><path d="M5 21h14"/>',
    king: '<path d="M3 9l4.5 3.5L12 6l4.5 6.5L21 9l-2 9H5z"/><path d="M12 1.5v3M10.5 3h3M5 21h14"/>',
    helm: '<path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6z"/><path d="M12 8v8"/>',
  };
  function icon(name, cx, cy, size, px, fop) {
    const k = size / 24, sw = (px || 1.5) / k;
    return `<g transform="translate(${(cx - size / 2).toFixed(1)} ${(cy - size / 2).toFixed(1)}) scale(${k.toFixed(4)})" fill="var(--gold)" fill-opacity="${fop == null ? .15 : fop}" stroke="var(--gold)" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round">${ICON[name]}</g>`;
  }
  const HEX = (cx, cy, r) => {
    const h = r * 0.5, w = r * 0.866;
    return `M${cx} ${cy - r} L${cx + w} ${cy - h} V${cy + h} L${cx} ${cy + r} L${cx - w} ${cy + h} V${cy - h} Z`;
  };
  function centerArt(card, cx, cy, big) {
    if (card.r === -1) return icon("joker", cx, cy, big ? 44 : 38, 1.6, .2);
    const s = card.s;
    if (card.r === 12) return icon("king", cx, cy - 13, 24, 1.4, .2) + icon(s, cx, cy + 14, 26, 1.5);
    if (card.r === 11) return icon("crown", cx, cy - 13, 24, 1.4, .2) + icon(s, cx, cy + 14, 26, 1.5);
    if (card.r === 10) return icon("helm", cx, cy - 13, 22, 1.4, .2) + icon(s, cx, cy + 14, 26, 1.5);
    if (card.r === 0) return icon(s, cx, cy, big ? 52 : 48, 1.7, .18);
    return icon(s, cx, cy, big ? 44 : 40, 1.5);
  }
  const rankText = c => c.r === -1 ? "★" : RANKS[c.r];
  const FONT = "Marcellus, Georgia, serif";
  // Full card (hand, menus)
  function cardSVG(card) {
    const rk = rankText(card);
    const idx = `<text x="25" y="38" font-family="${FONT}" font-size="${rk.length > 1 ? 24 : 28}" fill="var(--gold)" text-anchor="middle">${rk}</text>` +
      (card.r >= 0 ? icon(card.s, 25, 54, 14, 1.2) : "");
    return `<svg viewBox="0 0 150 210" aria-hidden="true">` +
      `<rect x="0" y="0" width="150" height="210" rx="10" fill="url(#metal)"/>` +
      `<rect x="7" y="7" width="136" height="196" rx="6" fill="none" stroke="var(--gold)" stroke-width="1"/>` +
      `<rect x="11" y="11" width="128" height="188" rx="4" fill="none" stroke="var(--gold)" stroke-width=".5" stroke-opacity=".6"/>` +
      `<path d="${HEX(75, 108, 46)}" fill="var(--hex)" stroke="var(--gold)" stroke-width="1.4"/>` +
      centerArt(card, 75, 108, false) + idx +
      `<g transform="rotate(180 75 105)">${idx}</g></svg>`;
  }
  // Compact card for the board: big rank on top, emblem below
  function miniSVG(card) {
    const rk = rankText(card);
    return `<svg viewBox="0 0 150 214" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
      `<rect x="0" y="0" width="150" height="214" fill="url(#metal)"/>` +
      `<rect x="8" y="8" width="134" height="198" rx="8" fill="none" stroke="var(--gold)" stroke-width="1.6"/>` +
      `<text x="75" y="78" font-family="${FONT}" font-size="${rk.length > 1 ? 54 : 62}" fill="var(--gold)" text-anchor="middle">${rk}</text>` +
      `<path d="${HEX(75, 146, 44)}" fill="var(--hex)" stroke="var(--gold)" stroke-width="2.4"/>` +
      (card.r === -1 ? icon("joker", 75, 146, 46, 3, .2) : icon(card.s, 75, 146, 46, 3)) + `</svg>`;
  }
  const cardName = c => c.r === -1 ? "a Joker" : `${RANKS[c.r]} of ${SUITNAME[c.s]}`;

  // ---------- scaling ----------
  const stage = $("#stage");
  function fit() {
    const s = Math.min(window.innerWidth / 844, window.innerHeight / 390);
    stage.style.transform = `scale(${s})`;
  }
  window.addEventListener("resize", fit);
  fit();

  // ---------- theme ----------
  function applyTheme() {
    document.documentElement.dataset.theme = settings.theme;
    const t = THEMES.find(x => x.id === settings.theme) || THEMES[0];
    $("#homeSub").textContent = t.sub;
    $("#gameSub").textContent = t.sub;
    try { bridge && bridge.setBarColor && bridge.setBarColor(getComputedStyle(document.documentElement).getPropertyValue("--bg").trim()); } catch (e) {}
  }

  // ---------- screens ----------
  let current = "home";
  const backStack = [];
  function show(id, push) {
    if (push) backStack.push(current);
    $$(".screen").forEach(s => s.classList.toggle("on", s.id === id));
    current = id;
    if (id === "home") renderHome();
    if (id === "settings") renderSettings();
    if (id === "stats") renderStats();
    if (id === "game" && game) render();
  }
  function goBack() {
    const prev = backStack.pop() || "home";
    show(prev, false);
  }
  function openOv(id) { $("#" + id).classList.add("on"); }
  function closeOv(id) { $("#" + id).classList.remove("on"); }
  const openOverlay = () => $$(".overlay.on").map(o => o.id);

  // ---------- toast ----------
  let toastT = 0;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove("on"), 1900);
  }
  function buzz(ms) {
    if (!settings.vibrate) return;
    try { if (bridge && bridge.vibrate) bridge.vibrate(ms); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  }

  // ---------- sounds (made on the fly with Web Audio, no audio files) ----------
  const SFX = (function () {
    let ctx = null, out = null, noiseBuf = null;
    function ac() {
      if (!ctx) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        ctx = new C();
        out = ctx.createGain(); out.gain.value = 0.7; out.connect(ctx.destination);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }
    function env(g, t, a, peak, dec) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
    }
    function tone(f, t, dec, type, vol, f2) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dec);
      env(g, t, 0.004, vol, dec);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dec + 0.05);
    }
    function noise(t, dec, vol, type, f0, f1, q) {
      const n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = noiseBuf; fl.type = type; fl.Q.value = q || 1;
      fl.frequency.setValueAtTime(f0, t);
      if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dec);
      env(g, t, 0.003, vol, dec);
      n.connect(fl); fl.connect(g); g.connect(out); n.start(t, Math.random() * 0.5); n.stop(t + dec + 0.05);
    }
    const S = {
      // soft tick when a card is picked up
      select(t) { tone(1250, t, 0.05, "triangle", 0.18, 900); noise(t, 0.03, 0.08, "highpass", 4000); },
      // card laid on felt: low thock plus a short slap
      place(t) { tone(190, t, 0.14, "sine", 0.5, 90); noise(t, 0.07, 0.35, "bandpass", 1800, 700, 0.8); },
      // one card out, a new one in: quick swish then a tick
      swap(t) { noise(t, 0.16, 0.25, "bandpass", 700, 4500, 1.2); tone(1100, t + 0.15, 0.05, "triangle", 0.15); },
      // whole hand replaced: a riffle of card flicks
      shuffle(t) { for (let i = 0; i < 9; i++) noise(t + i * 0.035 + Math.random() * 0.01, 0.03, 0.22, "bandpass", 2600 + Math.random() * 1200, 0, 1.5); tone(600, t + 0.34, 0.09, "sine", 0.18, 420); },
      // the 7-point chime: placement thock, then a bright rising arpeggio with shimmer
      seven(t) {
        S.place(t);
        [1046.5, 1318.5, 1568, 2093].forEach((f, i) => { tone(f, t + 0.06 + i * 0.07, 0.9, "sine", 0.22); tone(f * 2.01, t + 0.06 + i * 0.07, 0.5, "sine", 0.05); });
        noise(t + 0.3, 0.6, 0.05, "highpass", 6000);
      },
      steal(t) { S.place(t); tone(523, t + 0.05, 0.25, "triangle", 0.15, 784); },
      win(t) { [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(f, t + i * 0.11, 0.7, "triangle", 0.2)); },
      lose(t) { [392, 349.2, 311.1].forEach((f, i) => tone(f, t + i * 0.16, 0.6, "triangle", 0.18)); },
    };
    return {
      play(name) {
        if (!settings.sound) return;
        try { if (!ac()) return; S[name](ctx.currentTime + 0.01); } catch (e) {}
      },
      unlock() { try { ac(); } catch (e) {} },
    };
  })();
  document.addEventListener("pointerdown", () => SFX.unlock(), { once: true });

  // ---------- game state ----------
  let game = null; // {mode, level, names, st, sel, busy, lastEv, lastSlot}
  const save = () => { if (game && !game.st.over) store.set("save", { mode: game.mode, level: game.level, names: game.names, st: game.st, lastEv: game.lastEv || null }); };
  const LEVELNAME = { 0: "Beginner", 1: "Easy", 2: "Normal", 3: "Hard", 4: "Expert", 5: "Master" };

  function startGame(mode, level, names) {
    game = { mode, level, names, st: P.newGame({}), sel: null, busy: false, lastEv: null, lastSlot: null };
    store.del("save");
    show("game", false);
    backStack.length = 0;
    afterTurnStart();
  }
  function resumeGame() {
    const s = store.get("save", null);
    if (!s) return;
    game = Object.assign({ sel: null, busy: false, lastSlot: null }, s);
    show("game", false);
    backStack.length = 0;
    afterTurnStart(true);
  }

  // whose hand is at the bottom
  const bottomSeat = () => game.mode === "cpu" ? 0 : game.st.turn;
  const isHumanTurn = () => game && !game.st.over && !game.busy && (game.mode === "pnp" || game.st.turn === 0);
  const seatName = i => game.names[i];
  const seatShort = i => game.mode === "cpu" ? (i === 0 ? "You" : "House") : game.names[i];
  const seatColor = i => i === 0 ? "var(--you)" : i === 1 ? "var(--opp)" : "var(--open)";

  function describe(ev) {
    if (!ev) return "";
    const who = game.mode === "cpu" ? (ev.p === 0 ? "You" : "House") : seatName(ev.p);
    if (ev.t === "play") return `${who} played ${cardName(ev.card)} · +${ev.pts}`;
    if (ev.t === "steal") return `${who} stole a Joker with the ${RANKS[ev.card.r]}`;
    if (ev.t === "discardHand") return `${who} discarded a hand`;
    if (ev.t === "swap") return `${who} swapped a card · −1`;
    return "";
  }

  // ---------- render ----------
  function renderPlayer(el, seat, isTop) {
    const st = game.st;
    const col = seatColor(seat);
    let name = game.mode === "cpu" ? (seat === 0 ? "You" : `The House · ${LEVELNAME[game.level]}`) : seatName(seat);
    const myTurn = !isTop && seat === st.turn && !st.over;
    const pips = [0, 1, 2, 3].map(k => `<span class="pip${k < st.swapsLeft[seat] ? " on" : ""}"></span>`).join("");
    let backs = "";
    if (isTop) {
      // Hands are face up: show the other player's cards, popping in any they just drew.
      const ids = st.hands[seat].map(c => c.id);
      const prev = game.prevTop && game.prevTop.seat === seat ? game.prevTop.ids : ids;
      game.prevTop = { seat, ids };
      backs = `<div class="opphand">${st.hands[seat].map(c => {
        const dead = c.r >= 0 && st.board[c.r] && !P.canSteal(st, seat, c);
        return `<div class="ocard${prev.includes(c.id) ? "" : " pop"}${dead && settings.dim ? " dead" : ""}" role="img" aria-label="${cardName(c)}">${miniSVG(c)}</div>`;
      }).join("")}</div>`;
    }
    el.style.color = col;
    el.classList.toggle("turn", seat === st.turn && !st.over);
    el.innerHTML = `<div class="who">${myTurn ? '<span class="turnchip"><span>Your turn</span></span>' : ""}<span class="name">${esc(name)}</span><span class="swaps">Swaps ${pips}</span></div>${backs}<div class="score">${st.scores[seat]}</div>`;
    el.querySelector(".swaps").style.color = col;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  function render() {
    if (!game) return;
    const st = game.st;
    const me = bottomSeat();
    renderPlayer($("#topPlayer"), 1 - me, true);
    renderPlayer($("#botPlayer"), me, false);
    $("#lastMove").textContent = describe(game.lastEv) || "Opening card: " + cardName(st.board.find(Boolean).card);

    // targets
    let targets = [];
    const selCard = game.sel != null ? st.hands[me].find(c => c.id === game.sel) : null;
    if (selCard && isHumanTurn()) targets = P.preview(st, me, selCard);
    const tmap = {};
    targets.forEach(t => tmap[t.slot] = t);

    const board = $("#board");
    board.innerHTML = "";
    for (let s = 0; s < 13; s++) {
      const b = st.board[s];
      const t = tmap[s];
      const wrap = document.createElement("div");
      wrap.className = "slot";
      let cell;
      if (b) {
        cell = document.createElement(t ? "button" : "div");
        cell.className = "cell filled";
        const own = b.owner == null ? "Open" : seatShort(b.owner);
        cell.innerHTML = miniSVG(b.card) + `<div class="own" style="background:${seatColor(b.owner)}">${esc(own)}</div>`;
        cell.setAttribute("aria-label", `${cardName(b.card)}, ${own}`);
        if (t) { cell.classList.add("target"); cell.insertAdjacentHTML("beforeend", '<div class="stealtag">Steal</div>'); }
      } else if (t) {
        cell = document.createElement("button");
        cell.className = "cell target";
        const why = t.pts === 7 ? "even gap" : t.pts === 4 ? "uneven gap" : "open side";
        cell.innerHTML = settings.previews ? `<span class="pts">+${t.pts}</span><span class="why">${why}</span>` : `<span class="pts">${RANKS[s]}</span>`;
        cell.setAttribute("aria-label", `Play here for ${t.pts} points`);
      } else {
        cell = document.createElement("div");
        cell.className = "cell empty";
      }
      if (t) cell.addEventListener("click", () => humanMove(t.kind === "steal" ? { type: "steal", id: selCard.id, slot: s } : { type: "play", id: selCard.id, slot: s }));
      if (game.lastSlot === s) cell.classList.add("pop");
      wrap.appendChild(cell);
      wrap.insertAdjacentHTML("beforeend", `<div class="plaque">${RANKS[s]}</div>`);
      board.appendChild(wrap);
    }
    game.lastSlot = null;

    // hand
    const hand = $("#hand");
    hand.innerHTML = "";
    st.hands[me].forEach(c => {
      const b = document.createElement("button");
      b.className = "hcard";
      b.innerHTML = cardSVG(c);
      b.setAttribute("aria-label", cardName(c));
      if (game.sel === c.id) b.classList.add("sel");
      const dead = c.r >= 0 && st.board[c.r] && !P.canSteal(st, me, c);
      if (dead && settings.dim) b.classList.add("dead");
      if (st.turn === me && st.fresh.includes(c.id)) b.classList.add("fresh");
      b.addEventListener("click", () => {
        if (!isHumanTurn()) return;
        game.sel = game.sel === c.id ? null : c.id;
        if (game.sel != null) SFX.play("select");
        if (game.sel != null && dead) toast(`The ${RANKS[c.r]} slot is taken. Swap it or keep it.`);
        render();
      });
      hand.appendChild(b);
    });

    // actions
    const my = isHumanTurn();
    const swap = $("#btnSwap");
    swap.innerHTML = `Swap card · −1 pt <small>(${st.swapsLeft[me]} left)</small>`;
    swap.disabled = !my || st.swapsLeft[me] === 0;
    $("#btnDiscard").disabled = !my || P.hasPlay(st, me);
  }

  // ---------- turns ----------
  function humanMove(move) {
    if (!isHumanTurn()) return;
    const st = game.st;
    let ev;
    try { ev = P.apply(st, move); } catch (e) { toast(e.message); return; }
    game.sel = null;
    finishMove(ev);
  }

  function finishMove(ev) {
    const st = game.st;
    game.lastEv = ev;
    if (ev.slot != null) game.lastSlot = ev.slot;
    render();
    if (ev.t === "play") { floatPts(ev.slot, ev.pts); SFX.play(ev.pts === 7 ? "seven" : "place"); }
    else if (ev.t === "steal") SFX.play("steal");
    else if (ev.t === "discardHand") SFX.play("shuffle");
    if (ev.t === "play" && ev.pts === 7 && (game.mode === "pnp" || ev.p === 0)) buzz(40);
    if (st.over) { store.del("save"); setTimeout(gameOver, 900); return; }
    save();
    afterTurnStart();
  }

  function afterTurnStart(resumed) {
    const st = game.st;
    if (st.over) { render(); gameOver(); return; }
    if (game.mode === "cpu") {
      render();
      if (st.turn === 1) cpuTurn(resumed ? 400 : null);
      else if (!P.hasPlay(st, 0)) toast("No playable cards. Swap or discard your hand.");
    } else {
      // pass & play: both hands are face up, so just flip the view to whoever's turn it is
      render();
      toast(game.lastEv ? `${seatName(st.turn)}'s turn` : `${seatName(st.turn)} goes first`);
      if (!P.hasPlay(st, st.turn)) setTimeout(() => toast("No playable cards. Swap or discard your hand."), 1900);
    }
  }

  function cpuTurn(delayOverride) {
    const st = game.st;
    game.busy = true;
    render();
    const base = { slow: 1500, normal: 900, fast: 350 }[settings.speed] || 900;
    setTimeout(() => {
      if (!game || game.st !== st) return;
      const before = st.swapsLeft[1];
      const moves = P.aiTurn(st, game.level, Math.random);
      const swaps = before - st.swapsLeft[1];
      const finalMove = moves[moves.length - 1];
      const go = () => {
        if (!game || game.st !== st) return;
        const ev = P.apply(st, finalMove);
        game.busy = false;
        if (ev.slot != null) flashSlot(ev.slot);
        finishMove(ev);
      };
      if (swaps > 0) {
        render();
        toast(`House swapped ${swaps === 1 ? "a card" : swaps + " cards"} · −${swaps}`);
        SFX.play("swap");
        setTimeout(go, base * 0.8);
      } else go();
    }, delayOverride != null ? delayOverride : base);
  }

  function floatPts(slot, pts) {
    const cell = $("#board").children[slot];
    if (!cell) return;
    const f = document.createElement("div");
    f.className = "float";
    f.textContent = "+" + pts;
    cell.appendChild(f);
    setTimeout(() => f.remove(), 1200);
  }
  function flashSlot(slot) {
    setTimeout(() => {
      const c = $("#board").children[slot];
      const cell = c && c.querySelector(".cell");
      if (cell) { cell.classList.add("flash"); setTimeout(() => cell.classList.remove("flash"), 900); }
    }, 30);
  }

  function gameOver() {
    const st = game.st;
    const [a, b] = st.scores;
    let title, note = "";
    if (game.mode === "cpu") {
      title = st.winner === 0 ? "You win!" : st.winner === 1 ? "The House wins" : "It's a draw";
      recordStats(game.level, st);
      note = `${LEVELNAME[game.level]} House`;
    } else {
      title = st.winner === -1 ? "It's a draw" : `${seatName(st.winner)} wins!`;
    }
    $("#ovTitle").textContent = title;
    const n0 = game.mode === "cpu" ? "You" : seatName(0), n1 = game.mode === "cpu" ? "House" : seatName(1);
    $("#ovScores").innerHTML = `<div style="color:var(--you)">${a}<small>${esc(n0)}</small></div><div style="color:var(--opp)">${b}<small>${esc(n1)}</small></div>`;
    $("#ovNote").textContent = note;
    openOv("ovOver");
    if (st.winner === 0 && game.mode === "cpu") buzz(80);
    if (game.mode === "cpu") SFX.play(st.winner === 0 ? "win" : st.winner === 1 ? "lose" : "place");
    else SFX.play("win");
  }

  // ---------- stats ----------
  function recordStats(level, st) {
    const s = store.get("stats", {});
    const k = String(level);
    const r = s[k] || { p: 0, w: 0, l: 0, d: 0, best: 0, total: 0 };
    r.p++; r.total += st.scores[0];
    if (st.winner === 0) r.w++; else if (st.winner === 1) r.l++; else r.d++;
    r.best = Math.max(r.best, st.scores[0]);
    s[k] = r;
    store.set("stats", s);
  }
  function renderStats() {
    const s = store.get("stats", {});
    $("#statsBody").innerHTML = [0, 1, 2, 3, 4, 5].map(l => {
      const r = s[l] || { p: 0, w: 0, l: 0, d: 0, best: 0, total: 0 };
      const wr = r.p ? Math.round(r.w / r.p * 100) + "%" : "–";
      const avg = r.p ? (r.total / r.p).toFixed(1) : "–";
      return `<tr><td>${LEVELNAME[l]}</td><td>${r.p}</td><td>${r.w}</td><td>${r.l}</td><td>${r.d}</td><td>${wr}</td><td>${r.p ? r.best : "–"}</td><td>${avg}</td></tr>`;
    }).join("");
  }

  // ---------- settings ----------
  function renderSettings() {
    $("#themeOpts").innerHTML = THEMES.map(t => `<button class="theme-opt" data-theme-id="${t.id}" aria-pressed="${settings.theme === t.id}" style="background:${t.sw};color:${t.ink}">${t.name}</button>`).join("");
    $$("#themeOpts .theme-opt").forEach(b => b.addEventListener("click", () => { settings.theme = b.dataset.themeId; saveSettings(); applyTheme(); renderSettings(); }));
    $$(".toggle[data-set]").forEach(t => t.setAttribute("aria-checked", String(!!settings[t.dataset.set])));
    $$("#speedSeg button").forEach(b => b.setAttribute("aria-pressed", String(settings.speed === b.dataset.speed)));
  }
  $$(".toggle[data-set]").forEach(t => t.addEventListener("click", () => { const k = t.dataset.set; settings[k] = !settings[k]; saveSettings(); renderSettings(); }));
  $$("#speedSeg button").forEach(b => b.addEventListener("click", () => { settings.speed = b.dataset.speed; saveSettings(); renderSettings(); }));

  // ---------- home ----------
  function renderHome() {
    $("#btnContinue").hidden = !store.get("save", null);
    const demo = [{ r: 11, s: "moon" }, { r: 6, s: "bloom" }, { r: -1 }];
    $("#homeDeco").innerHTML = demo.map((c, i) => `<div style="width:58px;height:81px;transform:rotate(${(i - 1) * 7}deg) translateY(${i === 1 ? -4 : 0}px);box-shadow:0 4px 10px rgba(0,0,0,.35);border-radius:6px">${cardSVG(c)}</div>`).join("");
  }

  // ---------- wiring ----------
  $$("[data-level]").forEach(b => b.addEventListener("click", () => startGame("cpu", +b.dataset.level, ["You", "The House"])));
  $("#btnContinue").addEventListener("click", resumeGame);
  $("#btnPnp").addEventListener("click", () => {
    const n = store.get("names", ["Player 1", "Player 2"]);
    $("#name1").value = n[0]; $("#name2").value = n[1];
    openOv("ovPnp");
  });
  $("#btnPnpStart").addEventListener("click", () => {
    const n = [$("#name1").value.trim() || "Player 1", $("#name2").value.trim() || "Player 2"];
    if (n[0] === n[1]) n[1] += " 2";
    store.set("names", n);
    closeOv("ovPnp");
    startGame("pnp", 0, n);
  });
  $$("[data-page]").forEach(b => b.addEventListener("click", () => { $$(".overlay.on").forEach(o => o.classList.remove("on")); show(b.dataset.page, true); }));
  $$(".back").forEach(b => b.addEventListener("click", goBack));
  $$("[data-close]").forEach(b => b.addEventListener("click", () => b.closest(".overlay").classList.remove("on")));
  $("#btnMenu").addEventListener("click", () => openOv("ovMenu"));
  $("#btnQuit").addEventListener("click", () => { closeOv("ovMenu"); openOv("ovQuit"); });
  $("#btnQuitYes").addEventListener("click", () => { closeOv("ovQuit"); store.del("save"); game = null; show("home", false); });
  $("#btnHome").addEventListener("click", () => { closeOv("ovOver"); game = null; show("home", false); });
  $("#btnRematch").addEventListener("click", () => { closeOv("ovOver"); startGame(game.mode, game.level, game.names); });
  $("#btnResetStats").addEventListener("click", () => { store.del("stats"); renderStats(); toast("Stats reset"); });

  $("#btnSwap").addEventListener("click", () => {
    if (!isHumanTurn()) return;
    const st = game.st, me = bottomSeat();
    if (game.sel == null) return toast("Tap a card in your hand first");
    const c = st.hands[me].find(x => x.id === game.sel);
    if (st.swapsLeft[me] <= 0) return toast("No swaps left this match");
    if (st.scores[me] < 1) return toast("You need at least 1 point to swap");
    if (st.fresh.includes(c.id)) return toast("You can't swap a card you just drew");
    const ev = P.apply(st, { type: "swap", id: c.id });
    game.sel = null;
    game.lastEv = ev;
    save();
    render();
    const nb = $$("#hand .hcard")[st.hands[me].findIndex(x => x.id === ev.got.id)];
    if (nb) nb.classList.add("pop");
    toast(`Drew ${cardName(ev.got)}`);
    SFX.play("swap");
  });
  $("#btnDiscard").addEventListener("click", () => {
    if (!isHumanTurn()) return;
    const st = game.st;
    if (P.hasPlay(st, bottomSeat())) return;
    const ev = P.apply(st, { type: "discardHand" });
    game.sel = null;
    finishMove(ev);
  });

  // Android back button: return true if handled.
  window.portauBack = function () {
    const ov = openOverlay();
    if (ov.length) {
      const id = ov[ov.length - 1];
      if (id === "ovOver") return true;
      closeOv(id); return true;
    }
    if (current === "game") { openOv("ovMenu"); return true; }
    if (current !== "home") { goBack(); return true; }
    return false;
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });

  applyTheme();
  renderHome();
})();

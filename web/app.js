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
  const settings = Object.assign({ theme: "fornax", previews: true, vibrate: true, speed: "normal", dim: true, sound: true, cards: "auto" }, store.get("settings", {}));
  // v2: the in-game look (Fornax) became the default
  if (!settings.v || settings.v < 2) { settings.theme = "fornax"; settings.v = 2; store.set("settings", settings); }
  const saveSettings = () => store.set("settings", settings);

  const THEMES = [
    { id: "fornax", name: "Fornax (in-game)", sub: "at the Lastbloom Lounge", sw: "linear-gradient(180deg,#8a2f45 0 38%,#0a1322 38% 100%)", ink: "#7FD8FF" },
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

  // White playing cards like the in-game deck: red stars and moons, blue cores and blooms.
  const STAR8 = (() => { const p = []; for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + i * Math.PI / 8, r = i % 2 ? 4.4 : 11; p.push((12 + r * Math.cos(a)).toFixed(2) + " " + (12 + r * Math.sin(a)).toFixed(2)); } return "M" + p.join(" L") + "Z"; })();
  const PSUIT = {
    sun: { col: "#E3262E", d: STAR8 },
    moon: { col: "#E3262E", d: "M7.86 4.01A9 9 0 1 1 7.86 19.99A8 8 0 0 0 7.86 4.01Z" },
    core: { col: "#239FD6", d: "M2.5 12a9.5 9.5 0 1 0 19 0a9.5 9.5 0 1 0 -19 0zM10.2 5.6h3.6v4.6h4.6v3.6h-4.6v4.6h-3.6v-4.6H5.6v-3.6h4.6z", rule: "evenodd" },
    bloom: { col: "#239FD6", d: "M12 22C7.2 22 5.2 19.2 5 16L1.8 11.6 6.6 13 4.4 6.2 9.2 10.8 12 1.8 14.8 10.8 19.6 6.2 17.4 13 22.2 11.6 19 16C18.8 19.2 16.8 22 12 22Z" },
  };
  function psuit(s, cx, cy, size, rot) {
    const k = size / 24, S = PSUIT[s];
    return `<path transform="translate(${(cx - size / 2).toFixed(1)} ${(cy - size / 2).toFixed(1)}) scale(${k.toFixed(3)})${rot ? " rotate(180 12 12)" : ""}" d="${S.d}" fill="${S.col}"${S.rule ? ` fill-rule="${S.rule}"` : ""}/>`;
  }
  const PFONT = "Marcellus, Georgia, serif";
  const FACEICON = { 10: "helm", 11: "crown", 12: "king" };
  function paperSVG(card) {
    let body = `<rect x="1" y="1" width="98" height="138" rx="6" fill="#F7F5EF" stroke="#CDBF8F" stroke-width="2"/>`;
    if (card.r === -1) {
      // Joker: letters down the side, a gold-and-black emblem in the middle
      const letters = "JOKER".split("").map((ch, i) => `<text x="12" y="${22 + i * 13}" font-family="${PFONT}" font-size="12" fill="#1E1E1E" text-anchor="middle">${ch}</text>`).join("");
      body += `<rect x="22" y="12" width="56" height="116" rx="3" fill="#F2E3A6" stroke="#1E1E1E" stroke-width="1"/>` +
        `<path d="M50 30 L57 52 L80 52 L61 66 L68 88 L50 74 L32 88 L39 66 L20 52 L43 52 Z" fill="#E7BE36" stroke="#1E1E1E" stroke-width="2.2" stroke-linejoin="round"/>` +
        `<path d="M50 74 L50 110 M38 98 L62 98" stroke="#1E1E1E" stroke-width="3" stroke-linecap="round"/>` +
        letters + `<g transform="rotate(180 50 70)">${letters}</g>`;
      return `<svg viewBox="0 0 100 140" aria-hidden="true">${body}</svg>`;
    }
    const col = PSUIT[card.s].col, rk = RANKS[card.r];
    const idx = `<text x="11" y="21" font-family="${PFONT}" font-size="${rk.length > 1 ? 14 : 17}" fill="${col}" text-anchor="middle">${rk}</text>` + psuit(card.s, 11, 31, 10);
    if (card.r >= 10) {
      // Face cards: mirrored gold-and-black panels (an original design, not the game's art)
      const half = `<path d="M24 20 H76 V70 H24 Z" fill="#F2E3A6"/>` + icon2(FACEICON[card.r], 50, 44, 30) + psuit(card.s, 50, 64, 11);
      body += `<rect x="22" y="12" width="56" height="116" rx="3" fill="#F2E3A6" stroke="#1E1E1E" stroke-width="1"/>` + half +
        `<g transform="rotate(180 50 70)">${half}</g><path d="M22 70 H78" stroke="#1E1E1E" stroke-width="1.2"/>`;
    } else {
      body += `<text x="50" y="${card.r === 0 ? 62 : 64}" font-family="${PFONT}" font-size="36" fill="${col}" text-anchor="middle">${rk}</text>` + psuit(card.s, 50, 96, card.r === 0 ? 40 : 34);
    }
    return `<svg viewBox="0 0 100 140" aria-hidden="true">${body}${idx}<g transform="rotate(180 50 70)">${idx}</g></svg>`;
  }
  function icon2(name, cx, cy, size) {
    const k = size / 24;
    return `<g transform="translate(${(cx - size / 2).toFixed(1)} ${(cy - size / 2).toFixed(1)}) scale(${k.toFixed(3)})" fill="#E7BE36" stroke="#1E1E1E" stroke-width="${(1.8 / k).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round">${ICON[name]}</g>`;
  }
  const useMetal = () => settings.cards === "metal" || (settings.cards !== "paper" && settings.theme !== "fornax");
  const cardArt = c => useMetal() ? cardSVG(c) : paperSVG(c);
  const isFx = () => settings.theme === "fornax";
  const DIA = r => `<svg class="dia" viewBox="0 0 50 112" preserveAspectRatio="none" aria-hidden="true"><path d="M25 4 L47 56 L25 108 L3 56 Z" fill="url(#diaFill)" stroke="#9EDCFF" stroke-width="2"/><path d="M25 24 L37 56 L25 88 L13 56 Z" fill="#0b1b2c" stroke="#4FA9DD" stroke-width="1.2"/><text x="25" y="61" font-family="Jost, sans-serif" font-weight="600" font-size="13" fill="#EAF6FF" text-anchor="middle">${r}</text></svg>`;
  const TIP = t => `<div class="fxtip">${t}<svg viewBox="0 0 12 12"><path d="M6 1v9M2.5 6.5L6 10l3.5-3.5" stroke="#D8F4FF" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg></div>`;
  const AVATAR = [
    `<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 7 C24 13 24 20 20 27 C16 20 16 13 20 7Z M7 17 C13 17 18 21 20 29 C13 29 9 25 7 17Z M33 17 C27 17 22 21 20 29 C27 29 31 25 33 17Z" fill="#7FD8FF" fill-opacity=".25" stroke="#BFEAFF" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 33 H28" stroke="#BFEAFF" stroke-width="1.4" stroke-linecap="round"/></svg>`,
    `<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 5 L33 12 V26 L20 35 L7 26 V12 Z" fill="#2a1020" stroke="#FFB3C0" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 18 Q20 12 28 18 M12 25 Q20 31 28 25" stroke="#FF8C9E" fill="none" stroke-width="1.8" stroke-linecap="round"/><circle cx="20" cy="21.5" r="2.8" fill="#FF8C9E"/></svg>`,
  ];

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
    if (isFx() && game) { game.hintMsg = msg; clearTimeout(toastT); toastT = setTimeout(() => { if (game) { game.hintMsg = null; renderHint(); } }, 2200); renderHint(); return; }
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
    // Flutter: a run of tiny noise grains, for card slides and riffles.
    function grains(t, dur, vol, f0, f1, gap) {
      let x = 0;
      while (x < dur) {
        const k = x / dur, f = f0 * Math.pow(f1 / f0, k);
        noise(t + x, 0.02 + Math.random() * 0.02, vol * (0.55 + Math.random() * 0.45) * (1 - 0.6 * k), "bandpass", f, 0, 1.1);
        x += gap * (0.6 + Math.random() * 0.8);
      }
    }
    // Sustained filtered noise: the warm "body" heard under every in-game card sound.
    function body(t, a, hold, rel, vol, type, f0, f1, q) {
      const n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = noiseBuf; n.loop = true; fl.type = type; fl.Q.value = q || 0.8;
      fl.frequency.setValueAtTime(f0, t);
      if (f1) fl.frequency.linearRampToValueAtTime(f1, t + a + hold + rel);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + a);
      g.gain.setValueAtTime(vol, t + a + hold);
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
      n.connect(fl); fl.connect(g); g.connect(out); n.start(t, Math.random() * 0.5); n.stop(t + a + hold + rel + 0.05);
    }
    // Card laid on the table: two quick slaps and a low knock.
    function slap(t, vol) {
      noise(t, 0.06, vol, "bandpass", 1500, 650, 0.7);
      noise(t + 0.11, 0.07, vol * 0.8, "bandpass", 1200, 550, 0.7);
      tone(150, t, 0.09, "sine", vol * 0.55, 85);
    }
    // Sounds modelled on the in-game recording (timings and pitches measured from it).
    const S = {
      // pick up a card: short blip with a bright 3.2 kHz glint
      select(t) { tone(3190, t, 0.11, "sine", 0.1); tone(893, t, 0.09, "sine", 0.06); noise(t, 0.035, 0.08, "bandpass", 4500, 0, 0.9); },
      // 2 points: slap, small glint, soft low swish
      place2(t) {
        slap(t, 0.36);
        body(t + 0.02, 0.04, 0.18, 0.12, 0.12, "bandpass", 500, 0, 0.9);
        tone(3190, t + 0.2, 0.3, "sine", 0.1);
        body(t + 0.4, 0.12, 0.25, 0.25, 0.16, "bandpass", 480, 420, 1.0);
        tone(893, t + 0.4, 0.45, "sine", 0.035);
      },
      // 4 points: slap, then a longer sparkling slide
      place4(t) {
        slap(t, 0.36);
        tone(2669, t + 0.06, 0.28, "sine", 0.08);
        grains(t + 0.05, 0.75, 0.2, 5200, 1600, 0.028);
        body(t + 0.05, 0.1, 0.55, 0.35, 0.15, "bandpass", 520, 420, 0.9);
        tone(893, t + 0.12, 0.5, "sine", 0.05);
      },
      // 7 points: slap, strong glint, shimmer, and a ringing ~890 Hz bell
      place7(t) {
        slap(t, 0.4);
        tone(3190, t + 0.12, 0.45, "sine", 0.15);
        grains(t + 0.1, 0.65, 0.12, 8000, 3000, 0.03);
        body(t + 0.05, 0.1, 0.9, 0.7, 0.15, "bandpass", 520, 440, 0.8);
        body(t + 0.1, 0.1, 0.6, 0.6, 0.05, "highpass", 3500, 0, 0.7);
        const b = t + 0.24;
        tone(893, b, 1.9, "sine", 0.22); tone(897, b, 1.9, "sine", 0.07);
        tone(2679, b, 1.2, "sine", 0.07); tone(4465, b, 0.8, "sine", 0.035);
      },
      // discard one card and draw: swish out, shuffle, swish in, glint
      swap(t) {
        noise(t, 0.3, 0.18, "bandpass", 2600, 900, 0.9);
        body(t + 0.15, 0.25, 1.2, 0.5, 0.1, "bandpass", 620, 520, 0.9);
        body(t + 0.2, 0.3, 1.0, 0.5, 0.03, "highpass", 2500, 0, 0.6);
        tone(600, t + 0.9, 0.9, "sine", 0.05, 520);
        grains(t + 0.4, 1.1, 0.12, 2400, 1600, 0.06);
        tone(3190, t + 1.7, 0.16, "sine", 0.09);
      },
      // discard the whole hand: burst, a buzzing riffle, a second burst
      discardAll(t) {
        grains(t, 0.35, 0.22, 2500, 1200, 0.02);
        body(t, 0.05, 0.25, 0.15, 0.14, "bandpass", 520, 0, 0.9);
        tone(2480, t + 0.42, 0.33, "sine", 0.05); tone(3380, t + 0.42, 0.3, "sine", 0.03);
        const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), am = ctx.createOscillator(), amg = ctx.createGain(), g = ctx.createGain();
        o1.frequency.value = 1100; o2.frequency.value = 2200; o2.type = "triangle";
        am.type = "square"; am.frequency.value = 28; amg.gain.value = 0.03;
        g.gain.setValueAtTime(0.0001, t + 0.42); g.gain.exponentialRampToValueAtTime(0.06, t + 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.68);
        am.connect(amg); amg.connect(g.gain); o1.connect(g); o2.connect(g); g.connect(out);
        [o1, o2, am].forEach(o => { o.start(t + 0.42); o.stop(t + 0.72); });
        grains(t + 0.75, 0.22, 0.2, 2000, 1400, 0.025);
        body(t + 0.75, 0.04, 0.18, 0.15, 0.13, "bandpass", 480, 0, 0.9);
      },
      steal(t) { S.place2(t); tone(893, t + 0.1, 0.35, "triangle", 0.1, 1190); },
      win(t) { [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(f, t + i * 0.11, 0.7, "triangle", 0.2)); tone(893, t + 0.45, 1.5, "sine", 0.12); },
      lose(t) { [392, 349.2, 311.1].forEach((f, i) => tone(f, t + i * 0.16, 0.6, "triangle", 0.18)); },
    };
    S.place = S.place2; S.seven = S.place7; S.shuffle = S.discardAll;
    return {
      play(name) {
        if (!settings.sound) return;
        try { if (!ac()) return; S[name](ctx.currentTime + 0.01); } catch (e) {}
      },
      unlock() { try { ac(); } catch (e) {} },
    };
  })();
  document.addEventListener("pointerdown", () => SFX.unlock(), { once: true });
  window.__portauSfx = SFX; // handy for testing the sounds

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
    let backs = "";
    if (isTop) {
      // Hands are face up: show the other player's cards, popping in any they just drew.
      const ids = st.hands[seat].map(c => c.id);
      const prev = game.prevTop && game.prevTop.seat === seat ? game.prevTop.ids : ids;
      game.prevTop = { seat, ids };
      const cards = st.hands[seat].map(c => {
        const dead = c.r >= 0 && st.board[c.r] && !P.canSteal(st, seat, c);
        return `<div class="ocard${prev.includes(c.id) ? "" : " pop"}${dead && settings.dim ? " dead" : ""}" role="img" aria-label="${cardName(c)}">${isFx() ? cardArt(c) : miniSVG(c)}</div>`;
      }).join("");
      if (isFx()) $("#oppHand").innerHTML = cards;
      else backs = `<div class="opphand">${cards}</div>`;
    }
    if (isFx()) {
      const status = st.over ? "" : seat === st.turn ? "Playing" : "Waiting";
      const short = game.mode === "cpu" ? (seat === 0 ? "You" : `House · ${LEVELNAME[game.level]}`) : seatName(seat);
      el.style.color = "";
      el.classList.toggle("turn", seat === st.turn && !st.over);
      el.innerHTML = `<div class="fxscore">${st.scores[seat]} pts</div><div class="fxav">${AVATAR[seat]}</div><div class="fxstatus">${status}</div><div class="fxname">${esc(short)}</div>`;
      return;
    }
    el.style.color = col;
    el.classList.toggle("turn", seat === st.turn && !st.over);
    el.innerHTML = `<div class="who">${myTurn ? '<span class="turnchip"><span>Your turn</span></span>' : ""}<span class="name">${esc(name)}</span></div>${backs}<div class="score">${st.scores[seat]}</div>`;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  function render() {
    if (!game) return;
    const st = game.st;
    const me = bottomSeat();
    const fx = isFx();
    renderPlayer($("#topPlayer"), 1 - me, true);
    renderPlayer($("#botPlayer"), me, false);
    $("#lastMove").textContent = describe(game.lastEv) || "Opening card: " + cardName(st.board.find(Boolean).card);

    // targets
    let targets = [];
    const selCard = game.sel != null ? st.hands[me].find(c => c.id === game.sel) : null;
    if (selCard && isHumanTurn()) targets = P.preview(st, me, selCard);
    const tmap = {};
    targets.forEach(t => tmap[t.slot] = t);
    game.targets = tmap;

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
        if (fx) {
          const tilt = ((s * 37) % 7 - 3) * 0.6;
          cell.innerHTML = DIA(RANKS[s]) + `<div class="pcard" style="transform:rotate(${tilt}deg)">${cardArt(b.card)}</div><div class="own" style="background:${seatColor(b.owner)}"></div>`;
          if (t) cell.insertAdjacentHTML("beforeend", `<div class="fxbox"></div>${settings.previews ? TIP(t.pts + " pts") : ""}`);
        } else {
          cell.innerHTML = miniSVG(b.card) + `<div class="own" style="background:${seatColor(b.owner)}">${esc(own)}</div>`;
          if (t) cell.insertAdjacentHTML("beforeend", '<div class="stealtag">Steal</div>');
        }
        cell.setAttribute("aria-label", `${cardName(b.card)}, ${own}`);
        if (t) cell.classList.add("target");
      } else if (t) {
        cell = document.createElement("button");
        cell.className = "cell target";
        const why = t.pts === 7 ? "even gap" : t.pts === 4 ? "uneven gap" : "open side";
        if (fx) cell.innerHTML = DIA(RANKS[s]) + `<div class="fxbox"></div>${settings.previews ? TIP(t.pts + " pts") : ""}`;
        else cell.innerHTML = settings.previews ? `<span class="pts">+${t.pts}</span><span class="why">${why}</span>` : `<span class="pts">${RANKS[s]}</span>`;
        cell.setAttribute("aria-label", `Play here for ${t.pts} points`);
      } else {
        cell = document.createElement("div");
        cell.className = "cell empty";
        if (fx) cell.innerHTML = DIA(RANKS[s]);
      }
      if (t) cell.addEventListener("click", () => humanMove(t.kind === "steal" ? { type: "steal", id: selCard.id, slot: s } : { type: "play", id: selCard.id, slot: s }));
      if (game.lastSlot === s) (fx && cell.querySelector(".pcard") || cell).classList.add("pop");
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
      b.innerHTML = cardArt(c);
      b.setAttribute("aria-label", cardName(c));
      b.dataset.id = c.id;
      if (game.sel === c.id) b.classList.add("sel");
      const dead = c.r >= 0 && st.board[c.r] && !P.canSteal(st, me, c);
      if (dead && settings.dim) b.classList.add("dead");
      if (st.turn === me && st.fresh.includes(c.id) && !fx) b.classList.add("fresh");
      b.addEventListener("click", () => {
        if (drag.justDropped) return;
        if (!isHumanTurn()) return;
        selectCard(c.id, game.sel === c.id);
      });
      b.addEventListener("pointerdown", e => dragStart(e, c, b));
      hand.appendChild(b);
    });

    // actions
    const my = isHumanTurn();
    const swap = $("#btnSwap");
    swap.innerHTML = fx ? "Drag a card here to<br>discard &amp; draw (−1 pt)" : "Swap card · −1 pt";
    swap.disabled = !my;
    const dis = $("#btnDiscard");
    dis.textContent = fx ? "Discard All" : "Discard hand";
    dis.disabled = !my || P.hasPlay(st, me);
    renderHint();
  }

  function selectCard(id, toggleOff) {
    const st = game.st, me = bottomSeat();
    game.sel = toggleOff ? null : id;
    game.hintMsg = null;
    if (game.sel != null) {
      SFX.play("select");
      const c = st.hands[me].find(x => x.id === id);
      if (c.r === -1 && !P.jokerOk(st.board)) toast("The Joker can't be played in the last slot");
      else if (c.r >= 0 && st.board[c.r] && !P.canSteal(st, me, c)) toast(isFx() ? "No open slot for this card. Discard it to draw a new one." : `The ${RANKS[c.r]} slot is taken. Swap it or keep it.`);
    }
    render();
  }

  // Bottom-centre hint line (Fornax theme), worded like the in-game prompts.
  function renderHint() {
    const el = $("#hint");
    if (!game || !isFx()) { el.textContent = ""; return; }
    const st = game.st, me = bottomSeat();
    let msg;
    if (st.over) msg = "";
    else if (game.hintMsg) msg = game.hintMsg;
    else if (!isHumanTurn()) msg = game.mode === "cpu" ? "Waiting for the House…" : "";
    else if (game.sel != null) msg = Object.keys(game.targets || {}).length ? "Card selected. Tap a highlighted slot" : "Drag this card to the discard box to draw a new one";
    else if (!P.hasPlay(st, me)) msg = "You have no cards that can be played";
    else msg = "Select a card from your hand to see where it can go";
    el.textContent = msg;
    el.style.visibility = msg ? "visible" : "hidden";
  }

  // ---------- drag and drop (cards to slots or to the discard box) ----------
  const drag = { on: false, justDropped: false };
  function stagePoint(e) {
    const r = stage.getBoundingClientRect(), k = r.width / 844;
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
  }
  function dropTarget(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el) return null;
    if (el.closest("#btnSwap")) return { kind: "swap" };
    const slot = el.closest(".slot");
    if (slot) {
      const i = Array.from($("#board").children).indexOf(slot);
      if (game.targets && game.targets[i]) return { kind: "slot", slot: i, t: game.targets[i] };
    }
    return null;
  }
  function dragStart(e, c, btn) {
    if (!isHumanTurn() || e.button > 0) return;
    const start = { x: e.clientX, y: e.clientY };
    let ghost = null, over = null;
    const move = ev => {
      if (!drag.on) {
        if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 10) return;
        drag.on = true;
        if (game.sel !== c.id) selectCard(c.id, false);
        const b2 = $(`#hand .hcard[data-id="${c.id}"]`);
        if (b2) b2.classList.add("dragging");
        ghost = document.createElement("div");
        ghost.className = "dragghost";
        ghost.innerHTML = cardArt(c);
        stage.appendChild(ghost);
      }
      const pt = stagePoint(ev);
      ghost.style.left = (pt.x - 33) + "px";
      ghost.style.top = (pt.y - 60) + "px";
      const tg = dropTarget(ev);
      $("#btnSwap").classList.toggle("drop", !!tg && tg.kind === "swap");
      over = tg;
    };
    const up = ev => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (!drag.on) return;
      drag.on = false;
      drag.justDropped = true;
      setTimeout(() => drag.justDropped = false, 50);
      if (ghost) ghost.remove();
      $("#btnSwap").classList.remove("drop");
      const tg = dropTarget(ev) || over;
      if (tg && tg.kind === "swap") doSwap(c.id);
      else if (tg && tg.kind === "slot") humanMove(tg.t.kind === "steal" ? { type: "steal", id: c.id, slot: tg.slot } : { type: "play", id: c.id, slot: tg.slot });
      else render();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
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
    if (ev.t === "play") { floatPts(ev.slot, ev.pts); SFX.play(ev.pts >= 7 ? "place7" : ev.pts >= 4 ? "place4" : "place2"); }
    else if (ev.t === "steal") { floatPts(ev.slot, ev.pts); SFX.play("steal"); }
    else if (ev.t === "discardHand") SFX.play("discardAll");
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
      else if (!P.hasPlay(st, 0)) toast(isFx() ? "You have no cards that can be played" : "No playable cards. Swap or discard your hand.");
    } else {
      // pass & play: both hands are face up, so just flip the view to whoever's turn it is
      render();
      toast(game.lastEv ? `${seatName(st.turn)}'s turn` : `${seatName(st.turn)} goes first`);
      if (!P.hasPlay(st, st.turn)) setTimeout(() => toast(isFx() ? "You have no cards that can be played" : "No playable cards. Swap or discard your hand."), 1900);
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
    if (isFx()) {
      // Worded like the in-game result banner
      const me = game.mode === "cpu" ? 0 : st.winner;
      if (game.mode === "cpu") title = st.winner === 0 ? "✦ YOU WIN ✦" : st.winner === 1 ? "✦ YOU LOST ✦" : "✦ DRAW ✦";
      else title = st.winner === -1 ? "✦ DRAW ✦" : `✦ ${seatName(st.winner).toUpperCase()} WINS ✦`;
      const hi = Math.max(a, b), lo = Math.min(a, b);
      if (game.mode === "cpu") note = st.winner === 0 ? `You won with a score of ${a} to ${b}` : st.winner === 1 ? `You lost with a score of ${a} to ${b}` : `Tied at ${a}`;
      else note = st.winner === -1 ? `Tied at ${a}` : `Won with a score of ${hi} to ${lo}`;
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
    $$("#cardSeg button").forEach(b => b.setAttribute("aria-pressed", String(settings.cards === b.dataset.cards)));
  }
  $$("#cardSeg button").forEach(b => b.addEventListener("click", () => { settings.cards = b.dataset.cards; saveSettings(); renderSettings(); }));
  $$(".toggle[data-set]").forEach(t => t.addEventListener("click", () => { const k = t.dataset.set; settings[k] = !settings[k]; saveSettings(); renderSettings(); }));
  $$("#speedSeg button").forEach(b => b.addEventListener("click", () => { settings.speed = b.dataset.speed; saveSettings(); renderSettings(); }));

  // ---------- home ----------
  function renderHome() {
    $("#btnContinue").hidden = !store.get("save", null);
    const demo = [{ r: 11, s: "moon" }, { r: 6, s: "bloom" }, { r: -1 }];
    $("#homeDeco").innerHTML = demo.map((c, i) => `<div style="width:58px;height:81px;transform:rotate(${(i - 1) * 7}deg) translateY(${i === 1 ? -4 : 0}px);box-shadow:0 4px 10px rgba(0,0,0,.35);border-radius:6px">${cardArt(c)}</div>`).join("");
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

  function doSwap(id) {
    if (!isHumanTurn()) return;
    const st = game.st, me = bottomSeat();
    if (id == null) return toast(isFx() ? "Drag a card from your hand onto the box to discard it" : "Tap a card in your hand first");
    const c = st.hands[me].find(x => x.id === id);
    if (!c) return;
    if (st.scores[me] < 1) return toast("You need at least 1 point to discard a card");
    if (st.fresh.includes(c.id)) return toast("Cannot discard a card drawn this turn");
    const ev = P.apply(st, { type: "swap", id: c.id });
    game.sel = null;
    game.lastEv = ev;
    save();
    render();
    const nb = $(`#hand .hcard[data-id="${ev.got.id}"]`);
    if (nb) nb.classList.add("pop");
    toast(`Drew ${cardName(ev.got)}`);
    SFX.play("swap");
  }
  $("#btnSwap").addEventListener("click", () => doSwap(game && game.sel));
  $("#btnDiscard").addEventListener("click", () => {
    if (!isHumanTurn()) return;
    const st = game.st;
    if (P.hasPlay(st, bottomSeat())) return toast("You still have a card that can be played");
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

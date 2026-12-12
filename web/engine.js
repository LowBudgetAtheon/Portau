/* Portau rules engine + computer opponent.
   Works in the browser (window.Portau) and in Node (module.exports) for tests. */
(function (root) {
  "use strict";

  const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const SUITS = ["bloom", "core", "moon", "sun"];
  const HAND = 4, SWAPS = 4, JOKERS = 4, SLOTS = 13;
  const STEAL_PTS = 1; // the in-game version awards 1 point for stealing a Joker

  // ---------- random ----------
  function makeRng(seed) {
    if (seed == null) return Math.random;
    let a = seed >>> 0;
    return function () { // mulberry32
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rng) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // ---------- deck ----------
  // 56 cards: Ace–King in four suits, plus four Jokers (r = -1).
  function makeDeck() {
    const d = [];
    let id = 0;
    for (const s of SUITS) for (let r = 0; r < 13; r++) d.push({ id: id++, r, s });
    for (let j = 0; j < JOKERS; j++) d.push({ id: id++, r: -1, s: null });
    return d;
  }

  // ---------- scoring ----------
  // A card scores by the nearest occupied slot on each side:
  // no card on one side = 2, unequal distances = 4, equal distances = 7.
  function scoreAt(board, slot) {
    let L = -1, R = -1;
    for (let i = slot - 1; i >= 0; i--) if (board[i]) { L = i; break; }
    for (let i = slot + 1; i < SLOTS; i++) if (board[i]) { R = i; break; }
    if (L < 0 || R < 0) return 2;
    return (slot - L === R - slot) ? 7 : 4;
  }
  function neighbours(board, slot) {
    let L = -1, R = -1;
    for (let i = slot - 1; i >= 0; i--) if (board[i]) { L = i; break; }
    for (let i = slot + 1; i < SLOTS; i++) if (board[i]) { R = i; break; }
    return { L, R };
  }

  // ---------- state ----------
  function newGame(opts) {
    opts = opts || {};
    const rng = makeRng(opts.seed);
    const deck = shuffle(makeDeck(), rng);
    const st = {
      v: 1,
      board: new Array(SLOTS).fill(null), // {card, owner} owner: 0/1/null
      deck, discard: [],
      hands: [[], []],
      scores: [0, 0],
      swapsLeft: [SWAPS, SWAPS],
      fresh: [], // ids drawn during the current turn (can't be swapped again this turn)
      turn: 0, first: 0,
      over: false, winner: null,
      log: [],
      seq: 0,
    };
    // Opening card: first non-Joker off the deck, placed on its slot.
    const i = st.deck.findIndex(c => c.r >= 0);
    const open = st.deck.splice(i, 1)[0];
    st.board[open.r] = { card: open, owner: null };
    for (let k = 0; k < HAND; k++) { st.hands[0].push(draw(st, rng)); st.hands[1].push(draw(st, rng)); }
    st.first = st.turn = (opts.first != null) ? opts.first : (rng() < 0.5 ? 0 : 1);
    st.log.push({ t: "open", card: open });
    return st;
  }

  function draw(st, rng) {
    if (!st.deck.length) {
      st.deck = shuffle(st.discard.splice(0), rng || Math.random);
      st.log.push({ t: "reshuffle" });
    }
    return st.deck.pop();
  }

  function filled(st) { return st.board.filter(Boolean).length; }

  // ---------- legal moves ----------
  const empties = b => b.reduce((n, x) => n + (x ? 0 : 1), 0);
  // A Joker can go in any empty slot except the very last one (matches the in-game version).
  const jokerOk = b => empties(b) > 1;
  function canPlace(st, p, card, slot) {
    if (st.board[slot]) return false;
    if (card.r === -1) return jokerOk(st.board);
    return card.r === slot;
  }
  function canSteal(st, p, card) {
    if (card.r < 0) return false;
    const b = st.board[card.r];
    return !!(b && b.card.r === -1 && b.owner !== p);
  }
  function hasPlay(st, p) {
    for (const c of st.hands[p]) {
      if (canSteal(st, p, c)) return true;
      if (c.r === -1) { if (jokerOk(st.board)) return true; }
      else if (!st.board[c.r]) return true;
    }
    return false;
  }
  function canSwap(st, p, card) {
    // No per-match limit (the in-game version allows more than 4); a card drawn this
    // turn can't be swapped again, which caps it at 4 swaps per turn.
    return !st.over && st.turn === p && st.scores[p] >= 1 &&
      !st.fresh.includes(card.id) && st.hands[p].some(c => c.id === card.id);
  }
  // Every move that ends the turn.
  function playMoves(st, p) {
    const out = [];
    for (const c of st.hands[p]) {
      if (c.r === -1) {
        if (jokerOk(st.board)) for (let s = 0; s < SLOTS; s++) if (!st.board[s]) out.push({ type: "play", id: c.id, slot: s });
      } else if (!st.board[c.r]) out.push({ type: "play", id: c.id, slot: c.r });
      else if (canSteal(st, p, c)) out.push({ type: "steal", id: c.id, slot: c.r });
    }
    return out;
  }

  // ---------- applying moves ----------
  function apply(st, move, rng) {
    if (st.over) throw new Error("game over");
    const p = st.turn;
    const hand = st.hands[p];
    const idx = move.id != null ? hand.findIndex(c => c.id === move.id) : -1;
    const card = idx >= 0 ? hand[idx] : null;
    const ev = { t: move.type, p, seq: ++st.seq };

    if (move.type === "play") {
      if (!card || !canPlace(st, p, card, move.slot)) throw new Error("illegal play");
      const pts = scoreAt(st.board, move.slot);
      hand.splice(idx, 1);
      st.board[move.slot] = { card, owner: p };
      st.scores[p] += pts;
      Object.assign(ev, { card, slot: move.slot, pts });
      hand.push(draw(st, rng));
      endTurn(st, ev);
    } else if (move.type === "steal") {
      if (!card || !canSteal(st, p, card)) throw new Error("illegal steal");
      const joker = st.board[card.r].card;
      hand.splice(idx, 1, joker);
      st.board[card.r] = { card, owner: p };
      st.scores[p] += STEAL_PTS;
      Object.assign(ev, { card, slot: card.r, joker, pts: STEAL_PTS });
      endTurn(st, ev);
    } else if (move.type === "swap") {
      if (!card || !canSwap(st, p, card)) throw new Error("illegal swap");
      st.scores[p] -= 1;
      if (st.swapsLeft) st.swapsLeft[p] = Math.max(0, st.swapsLeft[p] - 1);
      st.discard.push(card);
      const nc = draw(st, rng);
      hand.splice(idx, 1, nc);
      st.fresh.push(nc.id);
      Object.assign(ev, { card, got: nc, pts: -1 });
      st.log.push(ev);
    } else if (move.type === "discardHand") {
      if (hasPlay(st, p)) throw new Error("you have a playable card");
      const old = hand.splice(0);
      st.discard.push(...old);
      for (let k = 0; k < HAND; k++) hand.push(draw(st, rng));
      Object.assign(ev, { cards: old });
      endTurn(st, ev);
    } else throw new Error("unknown move");
    return ev;
  }

  function endTurn(st, ev) {
    st.log.push(ev);
    if (st.log.length > 80) st.log.splice(0, st.log.length - 80);
    st.fresh = [];
    if (filled(st) === SLOTS) {
      st.over = true;
      const [a, b] = st.scores;
      st.winner = a > b ? 0 : b > a ? 1 : -1; // -1 = tie
      st.log.push({ t: "end", winner: st.winner, scores: st.scores.slice() });
      return;
    }
    st.turn = 1 - st.turn;
  }

  // ---------- computer opponent ----------
  // Cards the AI can't see: everything not on the board, in its own hand or in the discard pile.
  function unseenCounts(st, p, level) {
    const counts = new Array(14).fill(0); // 0..12 ranks, 13 = joker
    const seen = new Set();
    for (const b of st.board) if (b) seen.add(b.card.id);
    for (const c of st.hands[p]) seen.add(c.id);
    if (level >= 4) for (const c of st.hands[1 - p]) seen.add(c.id); // hands are face up
    for (const c of st.discard) seen.add(c.id);
    let U = 0;
    for (const c of makeDeckCached()) if (!seen.has(c.id)) { counts[c.r < 0 ? 13 : c.r]++; U++; }
    return { counts, U };
  }
  let _deck = null;
  function makeDeckCached() { return _deck || (_deck = makeDeck()); }

  function comb(n, k) {
    if (k < 0 || k > n) return 0;
    let r = 1;
    for (let i = 1; i <= k; i++) r = r * (n - k + i) / i;
    return r;
  }
  // P(a random 4-card hand from U unseen cards contains at least one of `n` specific cards).
  function pAny(n, U) {
    if (U <= 0) return 0;
    const h = Math.min(HAND, U);
    return 1 - comb(U - n, h) / comb(U, h);
  }

  // Expected best score the other player can make on `board`.
  function oppExpectation(board, unseen) {
    const { counts, U } = unseen;
    const empties = [];
    for (let s = 0; s < SLOTS; s++) if (!board[s]) empties.push({ s, v: scoreAt(board, s) });
    if (!empties.length) return 0;
    empties.sort((a, b) => b.v - a.v);
    let n = empties.length > 1 ? counts[13] : 0, prev = pAny(n, U), E = 0;
    // A Joker lets them take the best slot.
    let first = true;
    for (const e of empties) {
      n += counts[e.s];
      const p = pAny(n, U);
      E += e.v * (first ? p : (p - prev));
      prev = p; first = false;
    }
    return E;
  }

  function cloneBoard(b) { return b.slice(); }
  const TUNE = { lam: 1.0, stealV: 4.6, stealLam: 0.8, jokHold: 3.2, jokHold7: 1.5, swapT: 0.2, look: 0.8 };

  // Best score a known hand can make on `board` (hands are face up). Returns {pts, slot}.
  function bestReply(board, hand) {
    let pts = 0, slot = -1;
    for (const c of hand) {
      if (c.r === -1) {
        if (jokerOk(board)) for (let s = 0; s < SLOTS; s++) if (!board[s]) { const v = scoreAt(board, s); if (v > pts) { pts = v; slot = s; } }
      } else if (!board[c.r]) {
        const v = scoreAt(board, c.r);
        if (v > pts) { pts = v; slot = c.r; }
      }
    }
    return { pts, slot };
  }

  // Value of a single turn-ending move for player p (higher is better).
  function moveValue(st, p, m, level, unseen) {
    const card = st.hands[p].find(c => c.id === m.id);
    if (m.type === "steal") {
      const b = cloneBoard(st.board);
      b[m.slot] = { card, owner: p };
      if (level >= 4) return TUNE.stealV - TUNE.lam * bestReply(b, st.hands[1 - p]).pts;
      if (level >= 3) return TUNE.stealV - TUNE.stealLam * oppExpectation(b, unseen);
      return STEAL_PTS; // Normal (in-game House) just counts the point
    }
    const pts = scoreAt(st.board, m.slot);
    let v = pts;
    if (card.r === -1 && level !== 2) v -= (level >= 3 ? (7 - pts > 0 ? TUNE.jokHold : TUNE.jokHold7) : (pts < 7 ? 2.5 : 0)); // keep Jokers for big plays
    if (level >= 4) {
      // Expert/Master: the other hand is face up, so check its actual best reply.
      const b = cloneBoard(st.board);
      b[m.slot] = { card, owner: p };
      const opp = st.hands[1 - p];
      const rep = bestReply(b, opp);
      v -= TUNE.lam * rep.pts;
      if (card.r === -1 && opp.some(c => c.r === m.slot)) v -= 2.5; // they could steal this Joker
      if (level >= 5 && filled(st) + 2 < SLOTS) {
        // Master: also look one turn further, at our own follow-up after their best reply.
        const b2 = rep.slot >= 0 ? cloneBoard(b) : b;
        if (rep.slot >= 0) b2[rep.slot] = { card: { id: -1, r: rep.slot }, owner: 1 - p };
        const rest = st.hands[p].filter(c => c.id !== card.id);
        v += TUNE.look * bestReply(b2, rest).pts;
      }
    } else if (level >= 3) {
      const b = cloneBoard(st.board);
      b[m.slot] = { card, owner: p };
      v -= TUNE.lam * oppExpectation(b, unseen);
      if (filled(st) + 1 === SLOTS) v += 0; // last card: nothing to give away
    } else if (level === 2) {
      // Normal copies the in-game House: always the most points now; only when two
      // plays score the same does it prefer the one that leaves fewer 7-point gaps.
      const b = cloneBoard(st.board);
      b[m.slot] = { card, owner: p };
      let sevens = 0;
      for (let s = 0; s < SLOTS; s++) if (!b[s] && scoreAt(b, s) === 7) sevens++;
      v -= 0.01 * sevens;
    }
    return v;
  }

  function bestPlay(st, p, level, rng, unseen) {
    const moves = playMoves(st, p);
    if (!moves.length) return null;
    if (level <= 0) return moves[Math.floor(rng() * moves.length)]; // Beginner: anything legal
    if (level === 1) {
      // Easy: usually random, sometimes takes the obvious best score.
      if (rng() < 0.55) return moves[Math.floor(rng() * moves.length)];
    }
    unseen = unseen || unseenCounts(st, p, level);
    let best = null, bv = -Infinity;
    for (const m of moves) {
      const v = moveValue(st, p, m, level, unseen) + rng() * 0.01;
      if (v > bv) { bv = v; best = m; }
    }
    return { move: best, value: bv };
  }

  // Hard: is swapping card c likely to pay for its 1-point cost?
  function swapGain(st, p, c, level, unseen, current) {
    const { counts, U } = unseen;
    if (!U) return -Infinity;
    let ev = 0;
    const hand = st.hands[p];
    const pos = hand.indexOf(c);
    for (let k = 0; k < 14; k++) {
      if (!counts[k]) continue;
      const fake = { id: -100 - k, r: k === 13 ? -1 : k, s: null };
      hand[pos] = fake;
      const bp = bestPlay(st, p, level, () => 0.5, unseen);
      ev += (counts[k] / U) * (bp ? bp.value : -1);
    }
    hand[pos] = c;
    return ev - 1 - current;
  }

  // Returns the list of moves the computer makes this turn (swaps first, then one ending move).
  function aiTurn(st, level, rng) {
    rng = rng || Math.random;
    const p = st.turn;
    const moves = [];
    if (level === 2) {
      // In-game House: with nothing playable it pays 1 point to swap one card,
      // plays it if it can, and otherwise discards the whole hand.
      if (!playMoves(st, p).length) {
        const options = st.hands[p].filter(c => canSwap(st, p, c));
        if (options.length) {
          const mv = { type: "swap", id: options[Math.floor(rng() * options.length)].id };
          apply(st, mv, rng);
          moves.push(mv);
        }
      }
      const bp = bestPlay(st, p, level, rng);
      moves.push(bp ? bp.move : { type: "discardHand" });
      return moves;
    }
    // Swaps (Hard and up).
    if (level >= 3) {
      for (let guard = 0; guard < 4; guard++) {
        const unseen = unseenCounts(st, p, level);
        const cur = bestPlay(st, p, level, rng, unseen);
        const curV = cur ? cur.value : -1;
        let pick = null, pg = level >= 3 ? TUNE.swapT : 1.5;
        for (const c of st.hands[p]) {
          if (!canSwap(st, p, c)) continue;
          if (level === 2 && !(c.r >= 0 && st.board[c.r] && !canSteal(st, p, c))) continue; // Normal only ditches dead cards
          const g = swapGain(st, p, c, level, unseen, curV);
          if (g > pg) { pg = g; pick = c; }
        }
        if (!pick) break;
        const mv = { type: "swap", id: pick.id };
        apply(st, mv, rng);
        moves.push(mv);
      }
    }
    const bp = bestPlay(st, p, level, rng);
    const mv = bp ? (bp.move || bp) : { type: "discardHand" };
    moves.push(mv);
    return moves; // the last one still needs apply()
  }

  // Preview helper for the UI.
  function preview(st, p, card) {
    const out = [];
    if (card.r === -1) {
      if (jokerOk(st.board)) for (let s = 0; s < SLOTS; s++) if (!st.board[s]) out.push({ slot: s, kind: "play", pts: scoreAt(st.board, s) });
    } else if (!st.board[card.r]) out.push({ slot: card.r, kind: "play", pts: scoreAt(st.board, card.r) });
    else if (canSteal(st, p, card)) out.push({ slot: card.r, kind: "steal", pts: STEAL_PTS });
    return out;
  }

  const api = {
    RANKS, SUITS, HAND, SWAPS, SLOTS, STEAL_PTS, jokerOk,
    makeRng, newGame, apply, playMoves, hasPlay, canSwap, canSteal, scoreAt, neighbours,
    preview, aiTurn, filled, TUNE,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Portau = api;
})(typeof window !== "undefined" ? window : globalThis);

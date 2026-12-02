/* The Roll of English Monarchs — learning app.
   Depends on HOUSES, MONARCHS and RHYME from data.js. */
(function () {
  "use strict";

  const THIS_YEAR = new Date().getFullYear();
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rand = (n) => Math.floor(Math.random() * n);
  const pick = (arr) => arr[rand(arr.length)];
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  /* ---------- Storage (per-browser convenience only) ---------- */
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
    },
  };

  /* ---------- Monarch helpers ---------- */
  MONARCHS.forEach((m, i) => {
    m.index = i;
    m.segments = m.reigns || [[m.start, m.end]];
  });
  const byId = Object.fromEntries(MONARCHS.map((m) => [m.id, m]));

  function roman(n) {
    const map = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
    let out = "";
    for (const [v, s] of map) while (n >= v) { out += s; n -= v; }
    return out;
  }
  const title = (m) => (m.num ? `${m.name} ${roman(m.num)}` : m.name);
  const titleHtml = (m) => (m.num ? `${esc(m.name)} <span class="num">${roman(m.num)}</span>` : esc(m.name));
  const segEnd = (s) => (s[1] == null ? THIS_YEAR : s[1]);
  const reignText = (m) =>
    m.segments.map((s) => (s[1] == null ? `${s[0]}–present` : s[0] === s[1] ? `${s[0]}` : `${s[0]}–${s[1]}`)).join(" and ");
  const reignLength = (m) => m.segments.reduce((t, s) => t + (segEnd(s) - s[0]), 0);
  const lengthText = (m) => {
    const n = reignLength(m);
    return n < 1 ? "under a year" : n === 1 ? "1 year" : `${n} years`;
  };
  const lengthShort = (m) => {
    const n = reignLength(m);
    return n < 1 ? "<1 yr" : n === 1 ? "1 yr" : `${n} yrs`;
  };
  const reignedIn = (m, y) => m.segments.some((s) => y >= s[0] && y <= segEnd(s));

  /* ---------- Settings & pools ---------- */
  const settings = Object.assign({ saxon: false, focus: "all", cardMode: "name", orderMode: "run" }, store.get("kq-settings", {}));
  const saveSettings = () => store.set("kq-settings", settings);
  let mastery = store.get("kq-mastery", {});

  const FOCI = [
    { group: "Era", id: "all", label: "Every monarch", test: () => true },
    { group: "Era", id: "early", label: "Before 1066", test: (m) => m.saxon, saxonOnly: true },
    { group: "Era", id: "medieval", label: "1066 to 1485", test: (m) => !m.saxon && m.start < 1485 },
    { group: "Era", id: "tudorstuart", label: "1485 to 1714", test: (m) => m.start >= 1485 && m.start < 1714 },
    { group: "Era", id: "modern", label: "1714 to today", test: (m) => m.start >= 1714 },
  ];
  // One focus per house, in order of first appearance.
  [...new Set(MONARCHS.filter((m) => !m.gap).map((m) => m.house))].forEach((h) => {
    const early = MONARCHS.filter((m) => m.house === h).every((m) => m.saxon);
    FOCI.push({ group: "House", id: "h-" + h, label: HOUSES[h].name, test: (m) => m.house === h, saxonOnly: early });
  });

  const eraOk = (m) => settings.saxon || !m.saxon;
  const focusDef = () => FOCI.find((f) => f.id === settings.focus) || FOCI[0];
  const rollPool = () => MONARCHS.filter((m) => eraOk(m) && focusDef().test(m));
  const gamePool = () => rollPool().filter((m) => m.quiz !== false);

  /* Succession is worked out from reign segments so that interrupted reigns
     (Æthelred, Henry VI, Edward IV) give the right predecessor and successor. */
  function segmentLine() {
    const segs = [];
    MONARCHS.filter((m) => m.quiz !== false && eraOk(m)).forEach((m) =>
      m.segments.forEach((s, k) => segs.push({ m, k, start: s[0] }))
    );
    segs.sort((a, b) => a.start - b.start || a.m.index - b.m.index);
    return segs;
  }
  function successor(m) {
    const segs = segmentLine();
    const i = segs.findIndex((s) => s.m === m && s.k === m.segments.length - 1);
    return i >= 0 && i < segs.length - 1 ? segs[i + 1].m : null;
  }
  function predecessor(m) {
    const segs = segmentLine();
    const i = segs.findIndex((s) => s.m === m && s.k === 0);
    return i > 0 ? segs[i - 1].m : null;
  }
  const sequence = () => MONARCHS.filter((m) => m.quiz !== false && eraOk(m));

  /* ---------- Heraldry ---------- */
  function shield(houseKey, size = 30) {
    const h = HOUSES[houseKey];
    const path = "M2 2 H38 V20 C38 34 28 42 20 46 C12 42 2 34 2 20 Z";
    const field2 = h.field2
      ? `<path d="M20 2 H38 V20 C38 34 28 42 20 46 Z" fill="${h.field2}"/>`
      : "";
    return `<svg class="shield" width="${size}" height="${Math.round(size * 1.2)}" viewBox="0 0 40 48" role="img" aria-label="${esc(h.name)}: ${esc(h.tincture)}">
      <path d="${path}" fill="${h.field}"/>${field2}
      <circle cx="20" cy="20" r="5.5" fill="${h.charge}"/>
      <path d="${path}" fill="none" stroke="#b88a2a" stroke-width="2.5"/>
    </svg>`;
  }
  const seal = () =>
    `<svg class="sealmark" width="16" height="16" viewBox="0 0 16 16" role="img" aria-label="Learned"><circle cx="8" cy="8" r="7" fill="#8e1f16"/><circle cx="8" cy="8" r="4.2" fill="none" stroke="#c9584a" stroke-width="1"/></svg>`;
  const isLearned = (m) => (mastery[m.id] || 0) >= 2;

  /* ---------- Tabs & routing ---------- */
  const TABS = ["roll", "cards", "quiz", "order", "rhyme"];
  function show(tab) {
    if (!TABS.includes(tab)) tab = "roll";
    $$(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
    $$(".panel").forEach((p) => (p.hidden = p.id !== "panel-" + tab));
    $("#controls").hidden = tab === "rhyme";
    current = tab;
    refresh(tab);
  }
  let current = "roll";
  $$(".tab").forEach((b) =>
    b.addEventListener("click", () => {
      if (location.hash !== "#" + b.dataset.tab) location.hash = b.dataset.tab;
      else show(b.dataset.tab);
    })
  );
  window.addEventListener("hashchange", () => show(location.hash.slice(1)));

  function refresh(tab) {
    if (tab === "roll") renderRoll();
    if (tab === "cards") nextCard();
    if (tab === "quiz") nextQuestion();
    if (tab === "order") newOrder();
    if (tab === "rhyme") renderRhyme();
  }

  /* ---------- Controls ---------- */
  const saxonBox = $("#opt-saxon");
  const focusSel = $("#opt-focus");
  function buildFocus() {
    const groups = {};
    FOCI.filter((f) => settings.saxon || !f.saxonOnly).forEach((f) => (groups[f.group] = groups[f.group] || []).push(f));
    focusSel.innerHTML = Object.entries(groups)
      .map(([g, fs]) => `<optgroup label="${g}">${fs.map((f) => `<option value="${f.id}">${esc(f.label)}</option>`).join("")}</optgroup>`)
      .join("");
    if (!$$("option", focusSel).some((o) => o.value === settings.focus)) settings.focus = "all";
    focusSel.value = settings.focus;
  }
  saxonBox.checked = settings.saxon;
  buildFocus();
  saxonBox.addEventListener("change", () => {
    settings.saxon = saxonBox.checked;
    buildFocus();
    saveSettings();
    setEyebrow();
    refresh(current);
  });
  const setEyebrow = () => ($("#eyebrow").textContent = `Anno Domini ${settings.saxon ? 924 : 1066} to the present day`);
  setEyebrow();
  focusSel.addEventListener("change", () => {
    settings.focus = focusSel.value;
    saveSettings();
    refresh(current);
  });

  /* ---------- The Roll ---------- */
  function renderRoll() {
    const list = rollPool();
    const maxLen = Math.max(...MONARCHS.map(reignLength));
    let html = "";
    let lastHouse = null;
    let open = false;
    list.forEach((m) => {
      if (m.house !== lastHouse) {
        if (open) html += "</ol>";
        const h = HOUSES[m.house];
        const run = [];
        for (let i = list.indexOf(m); i < list.length && list[i].house === m.house; i++) run.push(list[i]);
        const from = run[0].start;
        const last = run[run.length - 1];
        const to = last.end == null ? "present" : last.end;
        const label = m.gap ? h.name : h.name.replace(/^House of /, "");
        html += `<div class="house">
          <span class="initial" aria-hidden="true">${esc(label.charAt(0))}</span>
          <div><h2>${esc(m.gap ? h.name : "The House of " + label)}</h2>
          <span class="meta">${from}–${to} · ${run.filter((r) => !r.gap).length || "no"} ${run.length === 1 && !m.gap ? "reign" : m.gap ? "monarch" : "reigns"}</span></div>
          ${shield(m.house, 28)}
        </div><ol class="roll">`;
        open = true;
        lastHouse = m.house;
      }
      const pct = Math.max(0.6, (reignLength(m) / maxLen) * 100);
      const pre = predecessor(m), suc = successor(m);
      const cls = ["entry", m.gap ? "gap" : "", m.disputed ? "disputed" : ""].join(" ");
      html += `<li class="${cls}" data-id="${m.id}">
        <button class="row" type="button" aria-expanded="false" aria-controls="d-${m.id}">
          <span class="year">${m.start}</span>
          <span class="who"><span class="name">${titleHtml(m)}</span>${m.epithet ? ` <span class="epithet">${esc(m.epithet)}</span>` : ""}${isLearned(m) ? seal() : ""}</span>
          <span class="span">${lengthShort(m)}</span>
          <span class="lenbar" style="width:${pct.toFixed(1)}%" aria-hidden="true"></span>
        </button>
        <div class="detail" id="d-${m.id}" hidden>
          <p class="when">${reignText(m)} · ${lengthText(m)} · ${esc(HOUSES[m.house].name)}</p>
          <p>${esc(m.fact)}</p>
          ${m.quiz !== false && (pre || suc) ? `<p class="when">${pre ? "After " + esc(title(pre)) : ""}${pre && suc ? " · " : ""}${suc ? "Followed by " + esc(title(suc)) : ""}</p>` : ""}
        </div>
      </li>`;
    });
    if (open) html += "</ol>";
    if (!list.length) html = `<p class="note">No monarchs match this focus. Choose “Every monarch” above.</p>`;
    $("#roll").innerHTML = html;
    $$("#roll .row").forEach((b) =>
      b.addEventListener("click", () => {
        const d = b.nextElementSibling;
        d.hidden = !d.hidden;
        b.setAttribute("aria-expanded", String(!d.hidden));
      })
    );
    findYear();
  }

  const yearIn = $("#find-year");
  function findYear() {
    $$("#roll .entry.hit").forEach((e) => e.classList.remove("hit"));
    const out = $("#find-out");
    const y = parseInt(yearIn.value, 10);
    if (!yearIn.value) { out.textContent = "Type a year to see who wore the crown."; return; }
    if (isNaN(y)) { out.textContent = "Enter a year as a number, such as 1415."; return; }
    const first = settings.saxon ? 924 : 1066;
    if (y < first) { out.textContent = settings.saxon ? "The roll begins with Æthelstan in 924." : "The roll begins in 1066. Tick “Kings before 1066” to go further back."; return; }
    if (y > THIS_YEAR) { out.textContent = "That year has not come yet."; return; }
    const who = MONARCHS.filter((m) => eraOk(m) && reignedIn(m, y) && !m.disputed);
    if (who.length === 1 && who[0].gap) out.textContent = `In ${y} there was no monarch: this was the Interregnum (1649–1660).`;
    else {
      const names = who.filter((m) => !m.gap).map((m) => `${title(m)} (${reignText(m)})`);
      const list = names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names[0];
      out.textContent = names.length > 1 ? `In ${y} the crown changed hands: ${list}.` : `In ${y} the monarch was ${list}.`;
    }
    let firstHit = null;
    who.forEach((m) => {
      const el = $(`#roll .entry[data-id="${m.id}"]`);
      if (el) { el.classList.add("hit"); firstHit = firstHit || el; }
    });
    return firstHit;
  }
  yearIn.addEventListener("input", findYear);
  $("#find-go").addEventListener("click", () => {
    const el = findYear();
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  });
  yearIn.addEventListener("keydown", (e) => { if (e.key === "Enter") $("#find-go").click(); });

  /* ---------- Study cards (simple Leitner boxes) ---------- */
  let card = null, flipped = false;
  const cardModeSel = $("#card-mode");
  cardModeSel.value = settings.cardMode;
  cardModeSel.addEventListener("change", () => { settings.cardMode = cardModeSel.value; saveSettings(); nextCard(); });

  function cardDeck() {
    const deck = gamePool();
    return settings.cardMode === "next" ? deck.filter((m) => successor(m)) : deck;
  }
  function nextCard() {
    const deck = cardDeck();
    renderProgress(deck);
    if (!deck.length) { card = null; $("#card").innerHTML = `<p>No cards for this focus.</p>`; return; }
    const weights = [8, 4, 2, 1];
    const choices = deck.length > 1 && card ? deck.filter((m) => m !== card) : deck;
    const total = choices.reduce((t, m) => t + weights[mastery[m.id] || 0], 0);
    let r = Math.random() * total;
    card = choices.find((m) => (r -= weights[mastery[m.id] || 0]) < 0) || choices[0];
    flipped = false;
    drawCard();
  }
  function drawCard() {
    const m = card;
    const mode = settings.cardMode;
    const el = $("#card");
    let html;
    if (!flipped) {
      if (mode === "name") html = `${shield(m.house, 34)}<div class="big">${titleHtml(m)}</div>${m.epithet ? `<div class="epithet">${esc(m.epithet)}</div>` : ""}<div class="hint">When did this monarch reign?</div>`;
      else if (mode === "dates") html = `${shield(m.house, 34)}<div class="bigyear">${reignText(m)}</div><div class="hint">${esc(HOUSES[m.house].name)} · Who reigned?</div>`;
      else html = `${shield(m.house, 34)}<div class="big">${titleHtml(m)}</div><div class="hint">Who came next?</div>`;
      html += `<div class="hint">Tap the card to turn it over</div>`;
    } else {
      if (mode === "next") {
        const s = successor(m);
        html = `${shield(s.house, 34)}<div class="big">${titleHtml(s)}</div><div class="bigyear">${reignText(s)}</div><p class="fact">${esc(s.fact)}</p>`;
      } else {
        const pre = predecessor(m), suc = successor(m);
        html = `<div class="big">${titleHtml(m)}</div>${m.epithet ? `<div class="epithet">${esc(m.epithet)}</div>` : ""}
          <div class="bigyear">${reignText(m)}</div>
          <div class="hint">${esc(HOUSES[m.house].name)} · ${lengthText(m)}</div>
          <p class="fact">${esc(m.fact)}</p>
          <div class="nbrs">${pre ? "After " + esc(title(pre)) : "First on the roll"} · ${suc ? "Followed by " + esc(title(suc)) : "Reigning today"}</div>`;
      }
    }
    el.innerHTML = html;
    el.setAttribute("aria-label", flipped ? "Answer side of the card" : "Question side of the card. Activate to turn over.");
    $("#card-knew").disabled = !flipped;
    $("#card-again").disabled = !flipped;
  }
  function flip() { if (card) { flipped = !flipped; drawCard(); } }
  $("#card").addEventListener("click", flip);
  $("#card").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });
  function grade(knew) {
    if (!card) return;
    const box = mastery[card.id] || 0;
    mastery[card.id] = knew ? Math.min(3, box + 1) : 0;
    store.set("kq-mastery", mastery);
    nextCard();
  }
  $("#card-knew").addEventListener("click", () => grade(true));
  $("#card-again").addEventListener("click", () => grade(false));
  $("#card-skip").addEventListener("click", nextCard);

  function renderProgress(deck) {
    const learned = deck.filter(isLearned).length;
    $("#progress-text").textContent = `${learned} of ${deck.length} learned in this focus`;
    $("#progress-bar").style.width = deck.length ? (learned / deck.length) * 100 + "%" : "0";
  }

  /* ---------- Quiz ---------- */
  const tally = { right: 0, asked: 0, streak: 0, best: store.get("kq-best", 0) };
  let answered = false;

  function distinctNames(correct, pool, n) {
    const out = [];
    for (const m of shuffle(pool)) {
      if (out.length >= n) break;
      if (m !== correct && !out.includes(m) && title(m) !== title(correct)) out.push(m);
    }
    return out;
  }
  function neighbours(m, span) {
    const seq = sequence();
    const i = seq.indexOf(m);
    return seq.slice(Math.max(0, i - span), i + span + 1).filter((x) => x !== m);
  }

  const QUESTION_TYPES = [
    function after(m) {
      const s = successor(m);
      if (!s) return null;
      const wrong = distinctNames(s, neighbours(s, 4).filter((x) => x !== m), 3);
      return { q: `Who came to the throne after <strong>${titleHtml(m)}</strong>?`, answer: s, options: [s, ...wrong], show: title,
        explain: `${title(s)} followed ${title(m)} in ${s.segments.find((g) => g[0] >= segEnd(m.segments[m.segments.length - 1]))?.[0] ?? s.start}.` };
    },
    function before(m) {
      const p = predecessor(m);
      if (!p) return null;
      const wrong = distinctNames(p, neighbours(p, 4).filter((x) => x !== m), 3);
      return { q: `Who reigned immediately before <strong>${titleHtml(m)}</strong>?`, answer: p, options: [p, ...wrong], show: title,
        explain: `${title(p)} reigned ${reignText(p)}.` };
    },
    function began(m) {
      const years = [...new Set(neighbours(m, 5).map((x) => x.start))].filter((y) => y !== m.start);
      // Pad with plausible nearby years if neighbours are thin.
      while (years.length < 3) { const y = m.start + (rand(2) ? 1 : -1) * (3 + rand(25)); if (y !== m.start && !years.includes(y) && y <= THIS_YEAR) years.push(y); }
      const wrong = shuffle(years).slice(0, 3);
      return { q: `In which year did <strong>${titleHtml(m)}</strong> come to the throne?`, answer: m.start, options: [m.start, ...wrong], show: String,
        explain: `${title(m)} reigned ${reignText(m)}.` };
    },
    function reigning(m) {
      const segs = m.segments.filter((s) => segEnd(s) - s[0] >= 2);
      if (!segs.length) return null;
      const s = pick(segs);
      const y = s[0] + 1 + rand(segEnd(s) - s[0] - 1);
      const wrong = distinctNames(m, neighbours(m, 4).filter((x) => !reignedIn(x, y)), 3);
      return { q: `Who was on the throne in <strong>${y}</strong>?`, answer: m, options: [m, ...wrong], show: title,
        explain: `${title(m)} reigned ${reignText(m)}.` };
    },
    function longer(m) {
      const others = gamePool().filter((x) => x !== m && Math.abs(reignLength(x) - reignLength(m)) >= 3);
      if (!others.length) return null;
      const o = pick(others);
      const win = reignLength(m) > reignLength(o) ? m : o;
      return { q: `Who reigned for longer?`, answer: win, options: shuffle([m, o]), show: title, fixed: true,
        explain: `${title(m)}: ${lengthText(m)}. ${title(o)}: ${lengthText(o)}.` };
    },
  ];

  function nextQuestion() {
    const pool = gamePool();
    answered = false;
    $("#feedback").textContent = "";
    $("#quiz-next").hidden = true;
    if (!pool.length) { $("#question").textContent = "No monarchs in this focus."; $("#options").innerHTML = ""; return; }
    let qn = null;
    for (let tries = 0; !qn && tries < 40; tries++) qn = pick(QUESTION_TYPES)(pick(pool));
    if (!qn) { $("#question").textContent = "Choose a wider focus for more questions."; $("#options").innerHTML = ""; return; }
    $("#question").innerHTML = qn.q;
    const opts = qn.fixed ? qn.options : shuffle(qn.options);
    $("#options").innerHTML = opts.map((o, i) => `<button class="opt" type="button" data-i="${i}">${esc(qn.show(o))}</button>`).join("");
    $$("#options .opt").forEach((b) =>
      b.addEventListener("click", () => {
        if (answered) return;
        answered = true;
        const choice = opts[+b.dataset.i];
        const ok = choice === qn.answer;
        tally.asked++;
        if (ok) { tally.right++; tally.streak++; tally.best = Math.max(tally.best, tally.streak); store.set("kq-best", tally.best); }
        else tally.streak = 0;
        $$("#options .opt").forEach((x) => {
          x.disabled = true;
          if (opts[+x.dataset.i] === qn.answer) x.classList.add("right");
        });
        if (!ok) b.classList.add("wrong");
        $("#feedback").textContent = (ok ? "Right. " : "Not quite. ") + qn.explain;
        renderTally();
        $("#quiz-next").hidden = false;
        $("#quiz-next").focus();
      })
    );
    renderTally();
  }
  function renderTally() {
    $("#t-score").textContent = `${tally.right}/${tally.asked}`;
    $("#t-streak").textContent = tally.streak;
    $("#t-best").textContent = tally.best;
  }
  $("#quiz-next").addEventListener("click", nextQuestion);

  /* ---------- Put them in order ---------- */
  let orderItems = [], orderChecked = false;
  const orderModeSel = $("#order-mode");
  orderModeSel.value = settings.orderMode;
  orderModeSel.addEventListener("change", () => { settings.orderMode = orderModeSel.value; saveSettings(); newOrder(); });

  function newOrder() {
    const pool = gamePool();
    const n = Math.min(6, pool.length);
    let chosen;
    if (settings.orderMode === "run") {
      const i = rand(pool.length - n + 1);
      chosen = pool.slice(i, i + n);
    } else {
      chosen = [];
      for (const m of shuffle(pool)) {
        if (chosen.length >= n) break;
        if (!chosen.some((c) => c.start === m.start)) chosen.push(m);
      }
    }
    orderItems = shuffle(chosen);
    // Make sure it doesn't start already solved.
    if (orderItems.length > 1 && isSolved()) orderItems.reverse();
    orderChecked = false;
    $("#order-result").textContent = n < 2 ? "Choose a wider focus to play." : "";
    drawOrder();
  }
  const correctOrder = () => orderItems.slice().sort((a, b) => a.start - b.start || a.index - b.index);
  const isSolved = () => correctOrder().every((m, i) => orderItems[i].start === m.start);

  function drawOrder() {
    const right = correctOrder();
    $("#order").innerHTML = orderItems
      .map((m, i) => {
        const cls = orderChecked ? (orderItems[i].start === right[i].start ? "ok" : "bad") : "";
        return `<li class="${cls}">
          <span class="pos">${roman(i + 1)}</span>
          <span class="who"><span class="name">${titleHtml(m)}</span>${orderChecked ? `<span class="yrs">${reignText(m)}</span>` : ""}</span>
          <span class="moves">
            <button type="button" data-i="${i}" data-d="-1" aria-label="Move ${esc(title(m))} up" ${i === 0 ? "disabled" : ""}>↑</button>
            <button type="button" data-i="${i}" data-d="1" aria-label="Move ${esc(title(m))} down" ${i === orderItems.length - 1 ? "disabled" : ""}>↓</button>
          </span>
        </li>`;
      })
      .join("");
    $$("#order .moves button").forEach((b) =>
      b.addEventListener("click", () => {
        const i = +b.dataset.i, j = i + +b.dataset.d;
        [orderItems[i], orderItems[j]] = [orderItems[j], orderItems[i]];
        orderChecked = false;
        $("#order-result").textContent = "";
        drawOrder();
        const again = $(`#order .moves button[data-i="${j}"][data-d="${b.dataset.d}"]`) || $(`#order .moves button[data-i="${j}"]:not([disabled])`);
        if (again) again.focus();
      })
    );
  }
  $("#order-check").addEventListener("click", () => {
    if (orderItems.length < 2) return;
    orderChecked = true;
    const right = correctOrder();
    const n = orderItems.filter((m, i) => m.start === right[i].start).length;
    $("#order-result").textContent =
      n === orderItems.length ? "All in the right order. Well done." : `${n} of ${orderItems.length} in the right place. Keep moving them and check again, or reveal the answer.`;
    drawOrder();
  });
  $("#order-reveal").addEventListener("click", () => {
    orderItems = correctOrder();
    orderChecked = true;
    $("#order-result").textContent = "Here is the correct order, earliest first.";
    drawOrder();
  });
  $("#order-new").addEventListener("click", newOrder);

  /* ---------- Rhyme ---------- */
  let rhymeLine = 0;
  function renderRhyme() {
    $("#verse").innerHTML = RHYME.map(
      (l, i) => `<li><button type="button" data-i="${i}" aria-pressed="${i === rhymeLine}">${esc(l.text)}</button></li>`
    ).join("");
    $$("#verse button").forEach((b) => b.addEventListener("click", () => { rhymeLine = +b.dataset.i; renderRhyme(); }));
    const line = RHYME[rhymeLine];
    $("#gloss").innerHTML = `<ol start="${RHYME.slice(0, rhymeLine).reduce((t, l) => t + l.ids.length, 1)}">${line.ids
      .map((id) => byId[id])
      .map((m) => `<li><strong>${titleHtml(m)}</strong>${m.epithet ? ` <span class="epithet">${esc(m.epithet)}</span>` : ""} <span class="yrs">· ${reignText(m)}</span></li>`)
      .join("")}</ol>`;
  }

  /* ---------- Reset ---------- */
  const resetBtn = $("#reset");
  let resetArmed = false;
  resetBtn.addEventListener("click", () => {
    if (!resetArmed) {
      resetArmed = true;
      resetBtn.textContent = "Click again to clear your progress";
      setTimeout(() => { resetArmed = false; resetBtn.textContent = "Reset progress"; }, 4000);
      return;
    }
    mastery = {};
    store.set("kq-mastery", mastery);
    store.set("kq-best", 0);
    tally.best = 0;
    resetArmed = false;
    resetBtn.textContent = "Progress cleared";
    refresh(current);
  });

  /* ---------- Turning rollers ---------- */
  // The parchment's surface moves at roughly the scroll speed; the front face of
  // a roller is foreshortened, so its markings travel a little slower.
  let rollQueued = false;
  function turnRollers() {
    rollQueued = false;
    document.documentElement.style.setProperty("--roll", (-window.scrollY * 0.7).toFixed(1) + "px");
  }
  window.addEventListener("scroll", () => {
    if (!rollQueued) { rollQueued = true; requestAnimationFrame(turnRollers); }
  }, { passive: true });
  turnRollers();

  show(location.hash.slice(1));
})();

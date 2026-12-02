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
  const settings = Object.assign({ saxon: false, focus: "all", cardMode: "name", orderMode: "run", rollView: "list" }, store.get("kq-settings", {}));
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
  const shield = (houseKey, size = 30) => Heraldry.shield(houseKey, size);
  const seal = () =>
    `<svg class="sealmark" width="16" height="16" viewBox="0 0 16 16" role="img" aria-label="Learned"><circle cx="8" cy="8" r="7" fill="#8e1f16"/><circle cx="8" cy="8" r="4.2" fill="none" stroke="#c9584a" stroke-width="1"/></svg>`;
  const isLearned = (m) => (mastery[m.id] || 0) >= 2;

  /* ---------- Tabs & routing ---------- */
  const TABS = ["roll", "cards", "quiz", "order", "rhyme"];
  // #roll and #tree are two views of the same tab.
  function show(tab) {
    if (tab === "tree") { settings.rollView = "tree"; tab = "roll"; saveSettings(); }
    else if (tab === "roll") { settings.rollView = "list"; saveSettings(); }
    else if (!TABS.includes(tab)) tab = "roll";
    $$(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
    $$(".panel").forEach((p) => (p.hidden = p.id !== "panel-" + tab));
    $("#controls").hidden = tab === "rhyme";
    current = tab;
    refresh(tab);
  }
  let current = "roll";
  const go = (target) => {
    if (location.hash !== "#" + target) location.hash = target;
    else show(target);
  };
  $$(".tab").forEach((b) =>
    b.addEventListener("click", () => go(b.dataset.tab === "roll" && settings.rollView === "tree" ? "tree" : b.dataset.tab))
  );
  $$(".viewswitch button").forEach((b) => b.addEventListener("click", () => go(b.dataset.view === "tree" ? "tree" : "roll")));
  window.addEventListener("hashchange", () => show(location.hash.slice(1)));

  function refresh(tab) {
    if (tab === "roll") renderRollView();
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
          <span class="meta">${from}–${to} · ${run.filter((r) => !r.gap).length || "no"} ${run.length === 1 && !m.gap ? "reign" : m.gap ? "monarch" : "reigns"}</span>
          <span class="meta blazon">${esc(h.blazon)}</span></div>
          ${shield(m.house, 40)}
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
    $$("#roll .entry.hit, #tree .tnode.hit").forEach((e) => e.classList.remove("hit"));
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
      const els = settings.rollView === "tree" ? $$(`#tree .tnode[data-m="${m.id}"]`) : $$(`#roll .entry[data-id="${m.id}"]`);
      els.forEach((el) => { el.classList.add("hit"); firstHit = firstHit || el; });
    });
    return firstHit;
  }
  yearIn.addEventListener("input", findYear);
  $("#find-go").addEventListener("click", () => {
    const el = findYear();
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
  });
  yearIn.addEventListener("keydown", (e) => { if (e.key === "Enter") $("#find-go").click(); });


  /* ---------- Family tree ---------- */
  function renderRollView() {
    const tree = settings.rollView === "tree";
    $$(".viewswitch button").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.view === "tree") === tree)));
    $("#roll").hidden = tree;
    $("#roll-note").hidden = tree;
    $("#tree").hidden = !tree;
    if (tree) renderTree(); else renderRoll();
  }

  const TW = 118, TH = 56, TGAP = 18, TROW = 86;
  const people = FAMILY.map((f) => {
    const mon = f.m ? byId[f.m] : !f.name && byId[f.id] ? byId[f.id] : null;
    return Object.assign({}, f, { mon, kids: [] });
  });
  const personById = Object.fromEntries(people.map((p) => [p.id, p]));
  people.forEach((p) => p.parent && personById[p.parent].kids.push(p));
  const personName = (p) => p.name || title(p.mon);
  // Interrupted reigns are shortened to fit a tree box: 1422–61, 1470–71.
  const shortReign = (m) => m.segments.length < 2 ? reignText(m) : m.segments
    .map(([a, b]) => `${a}–${Math.floor(a / 100) === Math.floor(b / 100) ? String(b).slice(-2) : b}`).join(", ");
  const personSub = (p) => (p.mon ? p.reign || shortReign(p.mon) : p.note || "");

  /* Tidy layout: lay out each subtree, then push sibling subtrees apart just
     far enough that their outlines (per generation) never overlap. */
  function place(n) {
    if (!n.kids.length) { n.contour = [[-TW / 2, TW / 2]]; return; }
    n.kids.forEach(place);
    let merged = null;
    const offs = [];
    n.kids.forEach((k) => {
      if (!merged) { offs.push(0); merged = k.contour.map((c) => c.slice()); return; }
      let off = -Infinity;
      for (let d = 0; d < Math.min(merged.length, k.contour.length); d++) off = Math.max(off, merged[d][1] - k.contour[d][0] + TGAP);
      offs.push(off);
      k.contour.forEach(([l, r], d) => { if (d < merged.length) merged[d][1] = r + off; else merged.push([l + off, r + off]); });
    });
    const mid = (offs[0] + offs[offs.length - 1]) / 2;
    n.kids.forEach((k, i) => (k.dx = offs[i] - mid));
    n.contour = [[-TW / 2, TW / 2], ...merged.map(([l, r]) => [l - mid, r - mid])];
  }
  function assign(n, x, depth, out) {
    n.x = x; n.depth = depth;
    out.push(n);
    n.kids.forEach((k) => assign(k, x + k.dx, depth + 1, out));
  }

  function treeSection(heading, roots) {
    const top = { id: "_root", kids: roots, virtual: true };
    place(top);
    const all = [];
    assign(top, 0, -1, all);
    const nodes = all.filter((n) => !n.virtual);
    const minX = Math.min(...nodes.map((n) => n.x)) - TW / 2;
    const maxX = Math.max(...nodes.map((n) => n.x)) + TW / 2;
    const depth = Math.max(...nodes.map((n) => n.depth));
    const pad = 16;
    const W = Math.ceil(maxX - minX + pad * 2);
    const H = (depth + 1) * TROW - (TROW - TH) + pad * 2;
    const X = (n) => n.x - minX + pad;
    const Y = (n) => n.depth * TROW + pad;

    const numbers = Object.fromEntries(sequence().map((m, i) => [m.id, i + 1]));
    const inFocus = new Set(rollPool().map((m) => m.id));
    let lines = "", marks = "", html = "";
    nodes.forEach((n) => {
      const px = X(n), py = Y(n);
      if (n.kids.length) {
        const my = py + TH + (TROW - TH) / 2;
        n.kids.forEach((k) => (lines += `<path d="M${px} ${py + TH}V${my}H${X(k)}V${Y(k)}"/>`));
      }
      const sp = n.spouse && personById[n.spouse];
      if (sp && nodes.includes(sp) && sp.depth === n.depth) {
        const [a, b] = X(n) < X(sp) ? [n, sp] : [sp, n];
        const y = py + TH / 2, x1 = X(a) + TW / 2, x2 = X(b) - TW / 2;
        marks += `<path class="wed" d="M${x1} ${y}H${x2}"/><text x="${(x1 + x2) / 2}" y="${y - 5}">m.</text>`;
      }
      const m = n.mon;
      const cls = ["tnode", m ? "monarch" : "kin", m && m.disputed ? "disputed" : "", m && !inFocus.has(m.id) ? "dim" : ""].join(" ");
      html += `<button type="button" class="${cls}" data-id="${n.id}" ${m ? `data-m="${m.id}"` : ""} style="left:${px - TW / 2}px;top:${py}px;width:${TW}px;height:${TH}px">
        ${m && numbers[m.id] ? `<span class="tnum" title="Order on the throne">${numbers[m.id]}</span>` : ""}
        <span class="tname">${esc(personName(n))}</span>
        <span class="tsub">${esc(personSub(n))}</span>
      </button>`;
    });
    return `<h3 class="treehead">${heading}</h3>
      <div class="treescroll"><div class="treebox" style="width:${W}px;height:${H}px">
        <svg class="treelines" width="${W}" height="${H}" aria-hidden="true">${lines}${marks}</svg>
        ${html}
        <div class="tpop" hidden></div>
      </div></div>`;
  }

  function renderTree() {
    let html = `<div class="legend">
        <span><i class="lg-mon"></i> Monarch</span>
        <span><i class="lg-kin"></i> Parent who did not reign</span>
        <span><b class="tnum">7</b> Order on the throne</span>
        <span><i class="lg-wed"></i> Married</span>
      </div>
      <p class="note">Each monarch hangs from the parent through whom the crown came to them. Tap anyone to see how they fit in. Scroll sideways to see every branch.</p>`;
    if (settings.saxon) html += treeSection("Before the Conquest", ["edwardelder", "sweyn", "godwinearl"].map((id) => personById[id]));
    html += treeSection(settings.saxon ? "From the Conquest" : "From William the Conqueror", [personById.william1]);
    $("#tree").innerHTML = html;
    $$("#tree .tnode").forEach((b) => b.addEventListener("click", () => showPerson(b)));
    // Open each tree with its founding ancestor in the middle of the view.
    $$("#tree .treescroll").forEach((sc) => {
      const root = $(".tnode", sc);
      if (root) sc.scrollLeft = root.offsetLeft + TW / 2 - sc.clientWidth / 2;
    });
    findYear();
  }

  function showPerson(btn) {
    const box = btn.closest(".treebox");
    const pop = $(".tpop", box);
    $$("#tree .tnode.sel").forEach((x) => x !== btn && x.classList.remove("sel"));
    if (btn.classList.contains("sel")) { btn.classList.remove("sel"); pop.hidden = true; return; }
    btn.classList.add("sel");
    const p = personById[btn.dataset.id], m = p.mon;
    const list = (arr) => arr.length > 1 ? arr.slice(0, -1).join(", ") + " and " + arr[arr.length - 1] : arr[0];
    const parent = p.parent && personById[p.parent];
    const kids = p.kids.map(personName);
    const spouse = p.spouse ? personById[p.spouse] : people.find((q) => q.spouse === p.id);
    let body = `<button type="button" class="tclose" aria-label="Close">×</button>
      <strong>${esc(personName(p))}</strong>${m && m.epithet && !p.name ? ` <em>${esc(m.epithet)}</em>` : ""}`;
    if (m) body += `<p class="when">${esc(p.reign || reignText(m))} · ${esc(HOUSES[m.house].name)}</p><p>${esc(m.fact)}</p>`;
    else body += `<p class="when">${esc(p.note)}</p>`;
    const rel = [];
    if (parent) rel.push(`Child of ${esc(personName(parent))}.`);
    if (spouse) rel.push(`Married ${esc(personName(spouse))}.`);
    if (kids.length) rel.push(`Parent of ${esc(list(kids))}.`);
    if (rel.length) body += `<p class="rel">${rel.join(" ")}</p>`;
    pop.innerHTML = body;
    pop.hidden = false;
    const left = Math.max(8, Math.min(btn.offsetLeft + TW / 2 - 130, box.offsetWidth - 268));
    pop.style.left = left + "px";
    pop.style.top = btn.offsetTop + TH + 8 + "px";
    $(".tclose", pop).addEventListener("click", () => { btn.classList.remove("sel"); pop.hidden = true; btn.focus(); });
  }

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
      if (mode === "name") html = `${shield(m.house, 56)}<div class="big">${titleHtml(m)}</div>${m.epithet ? `<div class="epithet">${esc(m.epithet)}</div>` : ""}<div class="hint">When did this monarch reign?</div>`;
      else if (mode === "dates") html = `${shield(m.house, 56)}<div class="bigyear">${reignText(m)}</div><div class="hint">${esc(HOUSES[m.house].name)} · Who reigned?</div>`;
      else html = `${shield(m.house, 56)}<div class="big">${titleHtml(m)}</div><div class="hint">Who came next?</div>`;
      html += `<div class="hint">Tap the card to turn it over</div>`;
    } else {
      if (mode === "next") {
        const s = successor(m);
        html = `${shield(s.house, 56)}<div class="big">${titleHtml(s)}</div><div class="bigyear">${reignText(s)}</div><p class="fact">${esc(s.fact)}</p>`;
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

  show(location.hash.slice(1) || (settings.rollView === "tree" ? "tree" : ""));
})();

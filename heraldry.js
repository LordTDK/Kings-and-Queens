/* Royal arms of the houses of England, drawn as SVG.
   Every coat is laid out in a 40 × 48 box and clipped to a heater shield.
   Composite arms (quartered, impaled) nest those boxes inside one another. */
const Heraldry = (function () {
  "use strict";

  const T = { or: "#d8a42c", gules: "#b0261c", azure: "#2650a0", argent: "#f5f0e2", sable: "#1f1b19", vert: "#2f6b34" };
  const SHIELD = "M1 1 H39 V20 C39 34.5 29 42.5 20 47 C11 42.5 1 34.5 1 20 Z";

  /* ---------- Charges (drawn once, reused with <use>) ---------- */
  const SPRITE = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
    <clipPath id="kq-shield"><path d="${SHIELD}"/></clipPath>

    <symbol id="kq-lion-pg" viewBox="0 0 40 24">
      <g fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
        <path d="M11 11.5C18 10 26 10.4 31 11.8" stroke-width="6.4" fill="none"/>
        <circle cx="11.2" cy="11.4" r="4.6" stroke="none"/>
        <circle cx="8" cy="7" r="5.3" stroke="none"/>
        <path d="M10.5 13L5.6 12.8L2.6 9.8" stroke-width="2.4" fill="none"/>
        <path d="M13.6 14.4L14 21.4L16.6 21.7" stroke-width="2.4" fill="none"/>
        <path d="M29.6 13.2L32.6 17.6L31 21.4L33.6 21.7" stroke-width="2.6" fill="none"/>
        <path d="M27 13.8L25 18L22.6 21.4L25.2 21.7" stroke-width="2.4" fill="none"/>
        <path d="M32.6 10.8C37.6 8.6 36.6 3.4 33.6 3.6" stroke-width="1.4" fill="none"/>
        <path d="M33.8 1.4l1.8 1.9-1.3 2-1.8-1.5z" stroke-width=".8"/>
      </g>
      <g fill="none" stroke="#000" stroke-opacity=".5" stroke-width=".6" stroke-linecap="round">
        <path d="M5.9 6.1h1.3M8.8 6.1h1.3M8 7.2v1.5M6.7 9.4q1.3.9 2.6 0"/>
        <path d="M3.6 4.2q1 1.2.2 2.6M12.4 4.2q-1 1.2-.2 2.6"/>
      </g>
    </symbol>

    <symbol id="kq-lion-r" viewBox="0 0 24 30">
      <g fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
        <path d="M10 10C12 14.5 13.5 17.5 14.5 21" stroke-width="6" fill="none"/>
        <circle cx="9.2" cy="7" r="4.3" stroke="none"/>
        <path d="M5.6 6.2L3.4 7.3L5.7 8.8" stroke-width="1.8"/>
        <path d="M9.5 11L5 7.5L3 4" stroke-width="2.3" fill="none"/>
        <path d="M10.5 13.5L5.5 14.5L3.4 12.6" stroke-width="2.3" fill="none"/>
        <path d="M14 21L10.5 25.5L8 28.6" stroke-width="2.5" fill="none"/>
        <path d="M15 21L18.2 24.8L21.2 25.4" stroke-width="2.5" fill="none"/>
        <path d="M16.5 20C21.5 18.5 22.5 12 19.5 9.5" stroke-width="1.3" fill="none"/>
        <path d="M19.5 7.4l1.7 1.9-1.3 1.9-1.7-1.5z" stroke-width=".8"/>
      </g>
      <circle cx="7.4" cy="6" r=".6" fill="#000" fill-opacity=".5"/>
    </symbol>

    <symbol id="kq-horse" viewBox="0 0 40 24">
      <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 12C20 11 27 11.4 31 12.4" stroke-width="6"/>
        <path d="M12.5 10.5L8.5 4" stroke-width="4"/>
        <path d="M8.5 4L3.6 6.2" stroke-width="2.8"/>
        <path d="M9 3L9.4 1" stroke-width="1.2"/>
        <path d="M12 14L7 16.5L5 15.4M14 14.5L12.4 20L14 22M29 14L33 18.4L35.4 21M28 14.5L26 18.6L27.6 22" stroke-width="2"/>
        <path d="M32 11C36 11 37 15 38.4 18.6" stroke-width="2"/>
      </g>
    </symbol>

    <symbol id="kq-sagittary" viewBox="0 0 40 26">
      <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
        <path d="M15 15.5C22 14.4 28 14.8 33 15.8" stroke-width="6.4"/>
        <path d="M15.4 17.4L13.4 22L14.8 25M17.6 17.8L18.4 25M31.4 17.4L34.2 21.2L33.2 25M29.4 17.8L27.4 25" stroke-width="2.1"/>
        <path d="M34.2 14.4C38 14.4 39 18 38.2 22" stroke-width="1.8"/>
        <path d="M15 14.6L13.4 7" stroke-width="4"/>
        <path d="M13.2 8.4L6 8.2" stroke-width="1.5"/>
        <path d="M2.6 8.2H17" stroke-width=".8"/>
        <path d="M6 1.4Q1 8.2 6 15" stroke-width="1.3"/>
      </g>
      <circle cx="12.8" cy="3.8" r="2.5" fill="currentColor"/>
    </symbol>

    <symbol id="kq-fleur" viewBox="0 0 10 12">
      <g fill="currentColor">
        <path d="M5 0C6.7 2 6.7 4.7 5 7.1C3.3 4.7 3.3 2 5 0Z"/>
        <path d="M4.6 7.1C3.4 4.4.4 4.2.2 6.6C.1 8.1 1.6 8.7 2.5 7.9C1.7 7.7 1.4 6.6 2.2 6.3C3.2 6 4 6.8 4.6 7.1Z"/>
        <path d="M5.4 7.1C6.6 4.4 9.6 4.2 9.8 6.6C9.9 8.1 8.4 8.7 7.5 7.9C8.3 7.7 8.6 6.6 7.8 6.3C6.8 6 6 6.8 5.4 7.1Z"/>
        <rect x="2.4" y="7.1" width="5.2" height="1.4" rx=".3"/>
        <path d="M4.2 8.5L5 11.8L5.8 8.5Z"/>
        <path d="M3.4 8.5C3 9.8 2.2 10.3 1.4 10.1C2.3 9.6 2.5 9 2.7 8.5Z"/>
        <path d="M6.6 8.5C7 9.8 7.8 10.3 8.6 10.1C7.7 9.6 7.5 9 7.3 8.5Z"/>
      </g>
    </symbol>

    <symbol id="kq-harp" viewBox="0 0 12 14">
      <g stroke="${T.argent}" stroke-width=".45">
        <path d="M3.6 2.4L8.9 11.4M5.1 2.1L9.2 9.3M6.6 2.5L9.5 7.2M8.1 2.6L9.9 5"/>
      </g>
      <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
        <path d="M2.2 2.2C5 .4 7.5 3.4 10.6 1.6" stroke-width="1.4"/>
        <path d="M10.4 1.8L8.6 13" stroke-width="1.9"/>
        <path d="M2.2 2.2C.8 6 1.6 10 4 13H8.8" stroke-width="1.4"/>
      </g>
    </symbol>

    <symbol id="kq-martlet" viewBox="0 0 10 6">
      <path fill="currentColor" d="M.4 2.4C.8 1.2 2.4 1 3.4 1.7C5 1.1 6.8.9 10 .2L7.6 2.8L10 5.4C7 4.8 5 4.4 3.6 3.8C2.4 4.4.9 3.8.4 2.4Z"/>
    </symbol>

    <symbol id="kq-heart" viewBox="0 0 4 4">
      <path fill="currentColor" d="M2 3.8C0 2.3 0 .5 1 .4C1.6.3 2 .9 2 1.2C2 .9 2.4.3 3 .4C4 .5 4 2.3 2 3.8Z"/>
    </symbol>

    <symbol id="kq-leopard-face" viewBox="0 0 8 8">
      <g fill="currentColor"><circle cx="4" cy="4.5" r="3.2"/><circle cx="1.4" cy="1.7" r="1.2"/><circle cx="6.6" cy="1.7" r="1.2"/></g>
      <path d="M2.7 3.9h.8M4.5 3.9h.8M4 4.7v1M3 6.3q1 .7 2 0" fill="none" stroke="#000" stroke-opacity=".5" stroke-width=".45" stroke-linecap="round"/>
    </symbol>
  </defs></svg>`;

  const use = (id, x, y, w, h, color) => `<use href="#${id}" x="${x}" y="${y}" width="${w}" height="${h}" color="${color}"/>`;
  const field = (c) => `<rect width="40" height="48" fill="${c}"/>`;
  /* Place a whole coat (40 × 48 units) into a box of the current coat. */
  const region = (coat, x, y, w, h) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 40 48" preserveAspectRatio="none" overflow="hidden">${coat}</svg>`;
  const quarterly = (a, b, c, d) => region(a, 0, 0, 20, 24) + region(b, 20, 0, 20, 24) + region(c, 0, 24, 20, 24) + region(d, 20, 24, 20, 24) +
    `<path d="M20 0V48M0 24H40" stroke="#000" stroke-opacity=".25" stroke-width=".5"/>`;
  const impaled = (a, b) => region(a, 0, 0, 20, 48) + region(b, 20, 0, 20, 48) + `<path d="M20 0V48" stroke="#000" stroke-opacity=".25" stroke-width=".5"/>`;
  const inescutcheon = (coat, x, y, w) =>
    `<svg x="${x}" y="${y}" width="${w}" height="${w * 1.2}" viewBox="0 0 40 48"><g clip-path="url(#kq-shield)">${coat}</g><path d="${SHIELD}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="2"/></svg>`;

  /* ---------- The coats ---------- */
  const C = {};
  C.england = () => field(T.gules) +
    use("kq-lion-pg", 5, 1.5, 30, 18, T.or) + use("kq-lion-pg", 5, 16, 30, 18, T.or) + use("kq-lion-pg", 8, 30.5, 24, 14.4, T.or);
  C.france = () => field(T.azure) +
    use("kq-fleur", 3.5, 4, 14, 16.8, T.or) + use("kq-fleur", 22.5, 4, 14, 16.8, T.or) + use("kq-fleur", 13, 26, 14, 16.8, T.or);
  C.scotland = () => field(T.or) +
    `<rect x="4.5" y="4.5" width="31" height="39" fill="none" stroke="${T.gules}" stroke-width="1.3"/>` +
    `<rect x="7.3" y="7.3" width="25.4" height="33.4" fill="none" stroke="${T.gules}" stroke-width="1.3"/>` +
    use("kq-lion-r", 9, 9.5, 22, 29, T.gules);
  C.ireland = () => field(T.azure) + use("kq-harp", 10, 4, 20, 26, T.or);
  C.franceEngland = () => quarterly(C.france(), C.england(), C.england(), C.france());
  C.hanoverQuarter = () =>
    field(T.gules) +
    `<path d="M0 24L20 24L20 48H0Z" fill="${T.or}"/>` +
    `<path d="M0 0L20 24L40 0Z" fill="${T.gules}"/><path d="M0 0L20 24V48H0Z" fill="${T.or}"/>` +
    use("kq-heart", 3, 30, 3.5, 3.5, T.gules) + use("kq-heart", 12, 40, 3.5, 3.5, T.gules) + use("kq-heart", 3, 41, 3.5, 3.5, T.gules) +
    use("kq-lion-pg", 10, 1, 20, 12, T.or) + use("kq-lion-pg", 13, 10, 14, 8.4, T.or) +
    use("kq-lion-r", 3, 24, 13, 17, T.azure) +
    use("kq-horse", 21, 28, 18, 12, T.argent) +
    `<path d="M0 0L20 24L40 0M20 24V48" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".6"/>` +
    `<path d="M15 20h10v6c0 3-2 5-5 6c-3-1-5-3-5-6z" fill="${T.gules}" stroke="${T.or}" stroke-width=".8"/>`;
  C.stgeorge = () => field(T.argent) + `<path d="M20 0V48M0 21H40" stroke="${T.gules}" stroke-width="8"/>`;
  C.standrew = () => field(T.azure) + `<path d="M0 0L40 48M40 0L0 48" stroke="${T.argent}" stroke-width="7"/>`;
  C.cromwell = () => field(T.sable) + use("kq-lion-r", 6, 6, 28, 36, T.argent);

  const ARMS = {
    confessor: () => field(T.azure) +
      `<g fill="${T.or}">
        <rect x="18.4" y="6" width="3.2" height="30"/><rect x="7" y="17.4" width="26" height="3.2"/>
        <path d="M16 6.5L20 2.5L24 6.5Z M16 35.5L20 39.5L24 35.5Z M7.5 15L3.5 19L7.5 23Z M32.5 15L36.5 19L32.5 23Z"/>
      </g>` +
      use("kq-martlet", 5, 7.5, 9, 5.4, T.or) + use("kq-martlet", 26, 7.5, 9, 5.4, T.or) +
      use("kq-martlet", 5, 25.5, 9, 5.4, T.or) + use("kq-martlet", 26, 25.5, 9, 5.4, T.or) + use("kq-martlet", 15.5, 38, 9, 5.4, T.or),
    denmark: () => field(T.or) +
      [[3, 3], [17, 2], [33, 4], [3, 15], [34, 16], [4, 28], [33, 29], [12, 40], [24, 40], [18, 14], [18, 28]]
        .map(([x, y]) => use("kq-heart", x, y, 3.6, 3.6, T.gules)).join("") +
      use("kq-lion-pg", 6, 2, 28, 16.8, T.azure) + use("kq-lion-pg", 6, 16, 28, 16.8, T.azure) + use("kq-lion-pg", 9, 30, 22, 13.2, T.azure),
    godwin: () => field(T.gules) +
      `<rect y="15" width="40" height="3.6" fill="${T.or}"/><rect y="28.5" width="40" height="3.6" fill="${T.or}"/>` +
      [[5, 4.5], [16, 4.5], [27, 4.5], [10, 19.5], [22, 19.5], [16, 34]].map(([x, y]) => use("kq-leopard-face", x, y, 8, 8, T.or)).join(""),
    normandy: () => field(T.gules) + use("kq-lion-pg", 4, 4, 32, 19.2, T.or) + use("kq-lion-pg", 6, 23, 28, 16.8, T.or),
    blois: () => field(T.gules) + use("kq-sagittary", 3, 9, 34, 22, T.or),
    england: C.england,
    royal1406: C.franceEngland,
    stuart: () => quarterly(C.franceEngland(), C.scotland(), C.ireland(), C.franceEngland()),
    protectorate: () => quarterly(C.stgeorge(), C.standrew(), C.ireland(), C.stgeorge()) + inescutcheon(C.cromwell(), 13, 14, 14),
    hanover: () => quarterly(impaled(C.england(), C.scotland()), C.france(), C.ireland(), C.hanoverQuarter()),
    uk: () => quarterly(C.england(), C.scotland(), C.ireland(), C.england()),
  };

  /* ---------- Rose badges ---------- */
  function rose(kind, size) {
    const petals = (r, d, fill) => [0, 72, 144, 216, 288]
      .map((a) => { const t = (a - 90) * Math.PI / 180; return `<circle cx="${(10 + d * Math.cos(t)).toFixed(2)}" cy="${(10 + d * Math.sin(t)).toFixed(2)}" r="${r}" fill="${fill}" stroke="#5a1a10" stroke-opacity=".45" stroke-width=".5"/>`; })
      .join("");
    const barbs = [36, 108, 180, 252, 324]
      .map((a) => `<path d="M10 10L10 1.2" transform="rotate(${a} 10 10)" stroke="${T.vert}" stroke-width="2" stroke-linecap="round"/>`).join("");
    const outer = kind === "white" ? T.argent : "#b8261a";
    let inner = "";
    if (kind === "tudor") inner = petals(2.1, 2.3, T.argent);
    const label = { red: "Red rose of Lancaster", white: "White rose of York", tudor: "Tudor rose" }[kind];
    return `<svg class="badge" width="${size}" height="${size}" viewBox="0 0 20 20" role="img" aria-label="${label}"><title>${label}</title>
      ${barbs}${petals(3.6, 4.6, outer)}${inner}<circle cx="10" cy="10" r="1.9" fill="${T.or}"/></svg>`;
  }

  let installed = false;
  function install() {
    if (installed) return;
    document.body.insertAdjacentHTML("afterbegin", SPRITE);
    installed = true;
  }

  function shield(house, size) {
    install();
    const h = HOUSES[house];
    const label = `Arms of the ${h.name}${h.attributed ? " (attributed)" : ""}: ${h.blazon}`;
    const svg = `<svg class="shield" width="${size}" height="${Math.round(size * 1.2)}" viewBox="0 0 40 48" role="img" aria-label="${label.replace(/"/g, "&quot;")}">
      <title>${label}</title>
      <g clip-path="url(#kq-shield)">${ARMS[h.arms]()}</g>
      <path d="${SHIELD}" fill="none" stroke="#3a2812" stroke-width="1.6"/>
    </svg>`;
    return h.badge ? `<span class="arms">${svg}${rose(h.badge, Math.round(size * 0.6))}</span>` : `<span class="arms">${svg}</span>`;
  }

  return { shield, install };
})();

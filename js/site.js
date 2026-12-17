// Tingkap Travel concept: shared behaviour for all pages. Each block runs only where its markup exists.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
const QS = new URLSearchParams(location.search);
const isStatic = QS.has("static");
if (isStatic) document.documentElement.classList.add("static");
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
let LANG = store.get("tingkap-lang") === "en" ? "en" : "bm";
const lang = () => LANG;
const T = {
  bm: { d: "H", n: "M", days: "hari", nights: "malam", from: "Dari / dewasa", view: "Lihat pakej", open: "Dibuka", save: "Jimat ", found: "pakej", none: "Tiada pakej sepadan. Cuba naikkan bajet atau tukar destinasi.", next: "Destinasi seterusnya", dist: "Jarak dari KUL", air: "Anggaran di udara", hrs: "jam", pk: "Pakej", dur: "Tempoh", hotel: "Penginapan", meals: "Makanan", season: "Musim terbaik", price: "Harga seorang", flight: "Pilihan penerbangan", itin: "Itinerari", day: "Hari", halal: "Mesra Muslim", cmp: "Banding", cmpN: "dipilih (maks. 3)", adult: "Harga dewasa", was: "Harga asal", route: "Laluan", airline: "Penerbangan", fromP: "dari", pkgs: "pakej", demo: "Ini laman konsep. Butang ini tidak menghantar apa-apa.", cmpMin: "Pilih sekurang-kurangnya dua pakej untuk dibandingkan." },
  en: { d: "D", n: "N", days: "days", nights: "nights", from: "From / adult", view: "View package", open: "Open", save: "Save ", found: "packages", none: "No matching packages. Try a higher budget or another destination.", next: "Next destination", dist: "Distance from KUL", air: "Est. time in the air", hrs: "hrs", pk: "Packages", dur: "Length", hotel: "Stay", meals: "Meals", season: "Best season", price: "Price per person", flight: "Flight options", itin: "Itinerary", day: "Day", halal: "Muslim-friendly", cmp: "Compare", cmpN: "selected (max. 3)", adult: "Adult price", was: "Original price", route: "Route", airline: "Airline", fromP: "from", pkgs: "packages", demo: "This is a concept site. This button does not send anything.", cmpMin: "Choose at least two packages to compare." },
};
const t = (k) => T[lang()][k];
const dur = (x) => `${x.days}${t("d")}${x.nights}${t("n")}`;
const durLong = (x) => `${x.days} ${t("days")} ${x.nights} ${t("nights")}`;
const dname = (d) => (lang() === "en" ? d.en : d.name);
const PAX = { bm: { Adult: "Dewasa", "Child Not Bed": "Kanak-kanak tanpa katil", "Child With Bed": "Kanak-kanak dengan katil", "Child Twin": "Kanak-kanak (twin)", "Single Bed Room": "Bilik seorang" }, en: {} };
const WA_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.1-5.2A8.5 8.5 0 1 1 21 11.5Z"/></svg>';
const cheapest = (dest) => TRIPS.filter((x) => x.dest === dest).sort((a, b) => a.price - b.price)[0];
const rerender = []; // functions to call again when the language changes
let cmp = [];

let noteTimer;
function demoNote() {
  let n = $("#demo-note");
  if (!n) { n = document.createElement("div"); n.id = "demo-note"; n.setAttribute("role", "status"); document.body.appendChild(n); }
  n.textContent = t("demo"); n.classList.add("on");
  clearTimeout(noteTimer); noteTimer = setTimeout(() => n.classList.remove("on"), 3200);
}
document.addEventListener("click", (e) => { const a = e.target.closest("[data-wa], #d-wa"); if (a) { e.preventDefault(); demoNote(); } });
$$("[data-wa]").forEach((a) => { a.href = "#"; if (!a.closest(".qtiles")) a.insertAdjacentHTML("afterbegin", WA_ICON); });

// menu
const nav = $("#nav"), burger = $(".burger");
burger.addEventListener("click", () => burger.setAttribute("aria-expanded", nav.classList.toggle("open")));

function card(x, compare) {
  const d = destOf(x.dest);
  return `<article class="card">
    <div class="ph"><img src="${x.img}" alt="${x.title}"><span class="code">KUL → ${x.code}</span>${compare ? `<label class="cmp-ck"><input type="checkbox" data-cmp="${x.id}"${cmp.includes(x.id) ? " checked" : ""}> ${t("cmp")}</label>` : ""}</div>
    <div class="bd"><h3>${x.title}</h3><p class="rt">${x.route.length ? x.route.join(" · ") : x.sub}</p>
      <div class="meta"><span>${durLong(x)}</span><span>${dname(d)}</span><span>${t("halal")}</span></div></div>
    <div class="ft"><div class="price"><small>${t("from")}</small>${x.was ? `<s>${rm(x.was)}</s>` : ""}<b>${rm(x.price)}</b></div><button class="btn btn-navy" data-open="${x.id}">${t("view")}</button></div>
  </article>`;
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-open]"); if (b) openTrip(b.dataset.open); });

/* ---------- home: window-seat hero ---------- */
if ($("#glass")) {
  const HERO = ["japan", "turkey", "korea", "egypt", "europe", "china", "uae", "vietnam", "morocco", "balkans"];
  let hi = 0, touched = false, busy = false, drag = null;
  const shade = $("#shade"), glass = $("#glass");
  const paintHero = () => {
    const d = destOf(HERO[hi]), x = cheapest(d.id), nx = destOf(HERO[(hi + 1) % HERO.length]);
    $("#win-img").src = d.img; $("#win-img2").src = nx.img; $("#hero-bg").src = d.img;
    $("#h-code").textContent = x.code;
    $("#h-dest").textContent = `${t("next")} · ${dname(d)}`;
    $("#h-title").textContent = x.title;
    $("#h-dur").textContent = durLong(x);
    $("#h-was").textContent = x.was ? rm(x.was) : "";
    $("#h-price").textContent = rm(x.price);
    $("#h-open").dataset.open = x.id;
  };
  const setShade = (pct, anim) => { shade.classList.toggle("anim", !!anim); shade.style.height = pct + "%"; };
  const nextDest = () => {
    if (busy) return; busy = true;
    if (reduce || isStatic) { hi = (hi + 1) % HERO.length; paintHero(); setShade(0); busy = false; return; }
    setShade(100, true);
    setTimeout(() => { hi = (hi + 1) % HERO.length; paintHero(); setTimeout(() => { setShade(0, true); setTimeout(() => (busy = false), 560); }, 180); }, 580);
  };
  glass.addEventListener("pointerdown", (e) => { if (busy) return; touched = true; drag = { y: e.clientY, h: glass.clientHeight, moved: 0 }; glass.setPointerCapture(e.pointerId); });
  glass.addEventListener("pointermove", (e) => { if (!drag) return; const dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.abs(dy)); setShade(Math.max(0, Math.min(100, (dy / drag.h) * 100))); });
  const endDrag = () => { if (!drag) return; const pct = parseFloat(shade.style.height) || 0, click = drag.moved < 6; drag = null; if (click || pct > 40) nextDest(); else setShade(0, true); };
  glass.addEventListener("pointerup", endDrag); glass.addEventListener("pointercancel", endDrag);
  glass.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); touched = true; nextDest(); } });
  $("#glass2").addEventListener("click", () => { touched = true; nextDest(); });
  paintHero(); rerender.push(paintHero);
  if (!reduce && !isStatic) {
    setShade(100); setTimeout(() => setShade(0, true), 500);
    setInterval(() => { if (!touched && !document.hidden && scrollY < 500 && !document.body.classList.contains("open-d")) nextDest(); }, 6500);
  }
}

/* ---------- home: search goes to the package list ---------- */
if ($("#search")) {
  DESTS.forEach((d) => $("#s-dest").insertAdjacentHTML("beforeend", `<option value="${d.id}" data-en="${d.en}">${d.name}</option>`));
  const go = (dest, budget, len) => { const p = new URLSearchParams(); if (dest !== "all") p.set("dest", dest); if (+budget < 99999) p.set("budget", budget); if (len !== "all") p.set("len", len); location.href = "pakej.html" + (p.toString() ? "?" + p : ""); };
  $("#search").addEventListener("submit", (e) => { e.preventDefault(); go($("#s-dest").value, $("#s-budget").value, $("#s-len").value); });
  $("#quick").addEventListener("click", (e) => { const b = e.target.closest("[data-q]"); if (b) go(b.dataset.q, 99999, "all"); });
  const sLen = { all: () => true, short: (x) => x.days <= 6, mid: (x) => x.days >= 7 && x.days <= 8, long: (x) => x.days >= 9 };
  const sBtn = $("#search button[type=submit] span");
  const live = () => { const d = $("#s-dest").value, n = TRIPS.filter((x) => (d === "all" || x.dest === d) && x.price <= +$("#s-budget").value && sLen[$("#s-len").value](x)).length;
    sBtn.textContent = lang() === "en" ? (n ? `Show ${n} package${n > 1 ? "s" : ""}` : "No match yet") : (n ? `Lihat ${n} pakej` : "Tiada padanan"); };
  const chips = () => { $("#quick").innerHTML = `<span>${lang() === "en" ? "Popular:" : "Carian popular:"}</span>` + ["japan", "turkey", "korea", "egypt", "europe"].map((id) => { const d = destOf(id); return `<button type="button" data-q="${id}"><span class="qi"><img src="${d.img}" alt=""></span>${dname(d)} <small>${rm(cheapest(id).price)}</small></button>`; }).join(""); };
  $("#search").addEventListener("change", live); live(); chips(); rerender.push(live, chips);
}

/* ---------- departure board ---------- */
if ($("#board-rows")) {
  const boardEl = $("#board-rows"), GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", ROWS = 5; let bnext = ROWS;
  const rowVals = (x) => [x.code, x.title.replace(/[•+]/g, " ").replace(/\s+/g, " "), dur(x), rm(x.price), x.was ? t("save") + rm(x.was - x.price) : t("open")];
  const tiles = (s) => [...s.toUpperCase()].map((ch) => (ch === " " ? '<i class="sp">&nbsp;</i>' : `<i>${ch}</i>`)).join("");
  const put = (el, s) => { if (el.classList.contains("s")) el.textContent = s; else el.innerHTML = tiles(s); };
  const makeRow = (x) => {
    const b = document.createElement("button"); b.className = "brow"; b.dataset.open = x.id; const v = rowVals(x);
    b.innerHTML = `<span class="c">${tiles(v[0])}</span><span>${tiles(v[1])}</span><span>${tiles(v[2])}</span><span>${tiles(v[3])}</span><span class="s ${x.was ? "deal" : ""}">${v[4]}</span><span class="go" aria-hidden="true">→</span>`;
    return b;
  };
  const flip = (el, text) => {
    const target = text.toUpperCase(); let f = 0; const total = 12;
    const tm = setInterval(() => { f++; const done = Math.floor((f / total) * target.length);
      put(el, target.split("").map((ch, i) => (i < done || ch === " " ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join(""));
      if (f >= total) { put(el, text); clearInterval(tm); } }, 45);
  };
  const buildBoard = () => { boardEl.innerHTML = ""; TRIPS.slice(0, ROWS).forEach((x) => boardEl.appendChild(makeRow(x))); bnext = ROWS; };
  buildBoard(); rerender.push(buildBoard);
  const clock = () => { $("#b-clock").textContent = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Kuala_Lumpur" }); };
  clock(); if (!isStatic) setInterval(clock, 1000);
  if (!reduce && !isStatic) setInterval(() => {
    const row = boardEl.children[bnext % ROWS], x = TRIPS[bnext % TRIPS.length]; bnext++;
    row.dataset.open = x.id; row.querySelector(".s").classList.toggle("deal", !!x.was);
    rowVals(x).forEach((v, i) => flip(row.children[i], v));
  }, 2800);
}

/* ---------- promo slider ---------- */
if ($(".promo-track")) {
  const track = $(".promo-track"), slides = track.children.length, dots = $("#dots"); let pi = 0, hover = false;
  dots.innerHTML = Array.from({ length: slides }, () => "<i></i>").join("");
  const goPromo = (i) => { pi = (i + slides) % slides; track.style.transform = `translateX(-${pi * 100}%)`; $$("i", dots).forEach((d, k) => d.classList.toggle("on", k === pi)); };
  $(".promo .pv").onclick = () => goPromo(pi - 1); $(".promo .nx").onclick = () => goPromo(pi + 1);
  $(".promo").addEventListener("mouseenter", () => (hover = true)); $(".promo").addEventListener("mouseleave", () => (hover = false));
  goPromo(0);
  if (!reduce && !isStatic) setInterval(() => { if (!hover && !document.hidden) goPromo(pi + 1); }, 5500);
}

/* ---------- home: featured packages ---------- */
if ($("#grid-feat")) {
  const feat = () => { $("#grid-feat").innerHTML = TRIPS.filter((x) => x.was).sort((a, b) => (b.was - b.price) - (a.was - a.price)).slice(0, 6).map((x) => card(x)).join(""); };
  feat(); rerender.push(feat);
}

/* ---------- destination tiles (home strip + destinations page) ---------- */
const tile = (d, g) => { const list = TRIPS.filter((x) => x.dest === d.id), c = cheapest(d.id);
  return `<a class="dtile" href="destinasi.html#${d.id}" data-dest="${d.id}"><img src="${d.img}" alt=""><span class="dt-code">${d.code}</span><span class="dt-t"><b>${dname(d)}</b><small>${list.length} ${t("pkgs")} · ${t("fromP")} ${rm(c.price)}</small>${g ? `<small>${(Math.round(g.km / 10) * 10).toLocaleString()} km · ≈ ${Math.round(g.km / 850 + 0.5)} ${t("hrs")}</small>` : ""}</span></a>`; };
if ($("#dstrip")) {
  const strip = $("#dstrip"), paint = () => { strip.innerHTML = DESTS.map((d) => tile(d)).join(""); };
  paint(); rerender.push(paint);
  const step = () => strip.querySelector(".dtile").offsetWidth + 18;
  $("#ds-pv").onclick = () => strip.scrollBy({ left: -step() * 2, behavior: isStatic ? "instant" : "smooth" });
  $("#ds-nx").onclick = () => strip.scrollBy({ left: step() * 2, behavior: isStatic ? "instant" : "smooth" });
}

/* ---------- package list page ---------- */
if ($("#grid")) {
  const grid = $("#grid"), MAXB = 11500;
  const st = { region: "all", dest: QS.get("dest") || "all", budget: Math.min(MAXB, +QS.get("budget") || MAXB), len: QS.get("len") || "all", sort: "price", q: "" };
  const lenOk = { all: () => true, short: (x) => x.days <= 6, mid: (x) => x.days >= 7 && x.days <= 8, long: (x) => x.days >= 9 };
  const sorters = { price: (a, b) => a.price - b.price, "price-d": (a, b) => b.price - a.price, save: (a, b) => ((b.was || b.price) - b.price) - ((a.was || a.price) - a.price), days: (a, b) => a.days - b.days || a.price - b.price };
  DESTS.forEach((d) => $("#f-dest").insertAdjacentHTML("beforeend", `<option value="${d.id}" data-en="${d.en}">${d.name}</option>`));
  if (!destOf(st.dest)) st.dest = "all"; if (!lenOk[st.len]) st.len = "all";
  const sync = () => { $("#f-dest").value = st.dest; $("#f-len").value = st.len; $("#f-sort").value = st.sort; $("#budget").value = st.budget; $("#f-q").value = st.q; $$("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.v === st.region)); };
  const renderGrid = () => {
    const q = st.q.trim().toLowerCase();
    const list = TRIPS.filter((x) => x.price <= st.budget && (st.region === "all" || destOf(x.dest).region === st.region) && (st.dest === "all" || x.dest === st.dest) && lenOk[st.len](x)
      && (!q || (x.title + " " + x.route.join(" ") + " " + x.sub + " " + destOf(x.dest).name + " " + destOf(x.dest).en).toLowerCase().includes(q))).sort(sorters[st.sort]);
    grid.innerHTML = list.length ? list.map((x) => card(x, true)).join("") : `<div class="empty">${t("none")}</div>`;
    $("#count").innerHTML = `<b>${list.length}</b> / ${TRIPS.length} ${t("found")}`;
    $("#budget-v").textContent = rm(st.budget);
    $$("#pk-fan img").forEach((im, i) => { const x = list[i]; im.hidden = !x; if (x) { im.src = x.img; im.alt = x.title; im.dataset.open = x.id; } });
  };
  // compare up to three
  const bar = $("#cmp-bar"), modal = $("#cmp-modal");
  const paintCmp = () => {
    bar.hidden = !cmp.length;
    $("#cmp-n").textContent = `${cmp.length} ${t("cmpN")}`;
    $("#cmp-names").textContent = cmp.map((id) => TRIPS.find((x) => x.id === id).title).join("  ·  ");
  };
  $("#budget").addEventListener("input", (e) => { st.budget = +e.target.value; renderGrid(); });
  $("#f-q").addEventListener("input", (e) => { st.q = e.target.value; renderGrid(); });
  $("#f-dest").addEventListener("change", (e) => { st.dest = e.target.value; st.region = "all"; sync(); renderGrid(); });
  $("#f-len").addEventListener("change", (e) => { st.len = e.target.value; renderGrid(); });
  $("#f-sort").addEventListener("change", (e) => { st.sort = e.target.value; renderGrid(); });
  $("#tabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; st.region = b.dataset.v; st.dest = "all"; sync(); renderGrid(); });
  $("#f-reset").addEventListener("click", () => { Object.assign(st, { region: "all", dest: "all", budget: MAXB, len: "all", sort: "price", q: "" }); sync(); renderGrid(); });
  sync(); renderGrid(); rerender.push(() => { renderGrid(); paintCmp(); });
  grid.addEventListener("change", (e) => { const c = e.target.closest("[data-cmp]"); if (!c) return;
    if (c.checked) { if (cmp.length >= 3) { c.checked = false; return; } cmp.push(c.dataset.cmp); } else cmp = cmp.filter((id) => id !== c.dataset.cmp);
    paintCmp(); });
  $("#cmp-clear").onclick = () => { cmp = []; paintCmp(); renderGrid(); };
  const closeCmp = () => modal.classList.remove("on");
  $("#cmp-open").onclick = () => {
    const xs = cmp.map((id) => TRIPS.find((x) => x.id === id));
    if (xs.length < 2) { $("#cmp-n").textContent = t("cmpMin"); return; }
    const min = Math.min(...xs.map((x) => x.price)), td = (x, h) => `<td${x.price === min ? ' class="best"' : ""}>${h}</td>`;
    const row = (label, f) => `<tr><th>${label}</th>${xs.map((x) => td(x, f(x))).join("")}</tr>`;
    $("#cmp-body").innerHTML = `<table class="cmp"><tr><th></th>${xs.map((x) => td(x, `${x.price === min ? `<span class="tag">${lang() === "en" ? "Lowest price" : "Harga terendah"}</span>` : ""}<img src="${x.img}" alt=""><b>${x.title}</b>`)).join("")}</tr>
      ${row(t("adult"), (x) => `<strong>${rm(x.price)}</strong>`)}${row(t("was"), (x) => (x.was ? `<s>${rm(x.was)}</s> (${t("save")}${rm(x.was - x.price)})` : "-"))}
      ${row(t("dur"), durLong)}${row(t("route"), (x) => (x.route.length ? x.route.join(" → ") : x.sub || "-"))}${row(t("hotel"), (x) => x.hotel || "-")}${row(t("meals"), (x) => x.meals || "-")}${row(t("season"), (x) => x.season || "-")}
      ${row(t("airline"), (x) => (x.options ? x.options.map((o) => `${o.label} ${rm(o.price)}`).join("<br>") : "-"))}
      <tr><th></th>${xs.map((x) => td(x, `<button class="btn btn-navy" data-open="${x.id}">${t("view")}</button>`)).join("")}</tr></table>`;
    modal.classList.add("on");
  };
  $("#cmp-x").onclick = closeCmp; modal.addEventListener("click", (e) => { if (e.target === modal || e.target.closest("[data-open]")) closeCmp(); });
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeCmp());
}

/* ---------- route map: true bearing and distance from KUL ---------- */
if ($("#radar")) {
  const svg = $("#radar"), C = { x: 600, y: 470 }, SCALE = 0.046, NS = "http://www.w3.org/2000/svg", rad = (v) => (v * Math.PI) / 180;
  const geo = (d) => {
    const p1 = rad(KUL.lat), p2 = rad(d.lat), dl = rad(d.lon - KUL.lon);
    const a = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
    const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const brg = Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl));
    return { km, x: C.x + km * SCALE * Math.sin(brg), y: C.y - km * SCALE * Math.cos(brg) };
  };
  const el = (tag, attrs, html) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (html) n.innerHTML = html; return n; };
  const arcPath = (p) => { const mx = (C.x + p.x) / 2, my = (C.y + p.y) / 2, dx = p.x - C.x, dy = p.y - C.y, side = dx < 0 ? 1 : -1; return `M${C.x},${C.y} Q${mx + dy * 0.2 * side},${my - dx * 0.2 * side} ${p.x},${p.y}`; };
  let picked = "turkey";
  const pick = (id, scroll) => {
    picked = id; const d = destOf(id), list = TRIPS.filter((x) => x.dest === id);
    $$(".node,.arc", svg).forEach((n) => n.classList.toggle("on", n.dataset.id === id));
    $$("#chips button").forEach((c) => c.classList.toggle("on", c.dataset.id === id));
    $$("#dtiles .dtile").forEach((c) => c.classList.toggle("on", c.dataset.dest === id));
    $("#plane").innerHTML = reduce || isStatic ? "" : `<circle r="6" fill="#FFC42E"><animateMotion dur="3s" repeatCount="indefinite" path="${arcPath(d.g)}"/></circle>`;
    $("#dp-code").textContent = `KUL → ${d.code} · ${d.city}`;
    $("#dp-name").textContent = dname(d); $("#dp-img").src = d.img;
    $("#dp-st").innerHTML = `<div><b>${(Math.round(d.g.km / 10) * 10).toLocaleString()} KM</b>${t("dist")}</div><div><b>≈ ${Math.round(d.g.km / 850 + 0.5)} ${t("hrs")}</b>${t("air")}</div><div><b>${list.length}</b>${t("pk")}</div>`;
    $("#dp-ls").innerHTML = list.map((x) => `<button data-open="${x.id}"><span>${x.title} · ${dur(x)}</span><span>${rm(x.price)}</span></button>`).join("");
    $("#dp-all").href = "pakej.html?dest=" + id;
    if (scroll) $("#destinasi").scrollIntoView({ behavior: isStatic || reduce ? "instant" : "smooth" });
  };
  [2500, 5000, 7500, 10000].forEach((km) => { svg.appendChild(el("circle", { class: "ring", cx: C.x, cy: C.y, r: km * SCALE })); const b = rad(279); svg.appendChild(el("text", { class: "ring-l", x: C.x + km * SCALE * Math.sin(b) + 6, y: C.y - km * SCALE * Math.cos(b) + 16 }, `${km.toLocaleString()} KM`)); });
  DESTS.forEach((d) => { d.g = geo(d); svg.appendChild(el("path", { class: "arc", d: arcPath(d.g), "data-id": d.id })); });
  svg.appendChild(el("g", { id: "plane" }));
  DESTS.forEach((d) => {
    const g = el("g", { class: "node", "data-id": d.id, tabindex: 0, role: "button", "aria-label": d.name });
    g.appendChild(el("circle", { class: "hit", cx: d.g.x, cy: d.g.y, r: 22 }));
    g.appendChild(el("circle", { cx: d.g.x, cy: d.g.y, r: 7 }));
    g.appendChild(el("text", { x: d.g.x + d.dx, y: d.g.y + d.dy, "text-anchor": d.anchor || "start" }, d.code));
    g.addEventListener("click", () => pick(d.id));
    g.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), pick(d.id)));
    svg.appendChild(g);
    const b = document.createElement("button"); b.dataset.id = d.id; b.textContent = d.name; b.dataset.en = d.en; b.addEventListener("click", () => pick(d.id)); $("#chips").appendChild(b);
  });
  const k = el("g", { class: "kul" }); k.appendChild(el("circle", { cx: C.x, cy: C.y, r: 8 })); k.appendChild(el("text", { x: C.x + 15, y: C.y + 5 }, "KUL")); svg.appendChild(k);
  if (destOf(location.hash.slice(1))) picked = location.hash.slice(1);
  // tiles below the map
  let dsort = "near";
  const order = { near: (a, b) => a.g.km - b.g.km, cheap: (a, b) => cheapest(a.id).price - cheapest(b.id).price, az: (a, b) => dname(a).localeCompare(dname(b)) };
  const paintTiles = () => { $("#dtiles").innerHTML = [...DESTS].sort(order[dsort]).map((d) => tile(d, d.g)).join(""); $$("#dtiles .dtile").forEach((c) => c.classList.toggle("on", c.dataset.dest === picked)); };
  $("#dtiles").addEventListener("click", (e) => { const a = e.target.closest(".dtile"); if (!a) return; e.preventDefault(); history.replaceState(null, "", "#" + a.dataset.dest); pick(a.dataset.dest, true); });
  $("#dsort").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; dsort = b.dataset.v; $$("#dsort button").forEach((x) => x.classList.toggle("on", x === b)); paintTiles(); });
  paintTiles(); pick(picked); rerender.push(() => { paintTiles(); pick(picked); });
}

/* ---------- trip drawer (every page) ---------- */
let cur = null, sel = null, pax = 2;
function paintDrawer() {
  const x = cur, d = destOf(x.dest), prices = sel ? sel.prices : x.prices, adult = (prices.find((p) => /Adult/.test(p.label)) || prices[0]).price;
  $("#d-code").textContent = `KUL → ${x.code} · ${dname(d)}`;
  $("#d-body").innerHTML = `<img src="${x.img}" alt="">
    <h2 id="d-title">${x.title}</h2>
    <p class="d-route">${x.route.length ? "Kuala Lumpur → " + x.route.join(" → ") : x.sub}</p>
    <div class="facts"><div>${t("dur")}<b>${durLong(x)}</b></div><div>${t("hotel")}<b>${x.hotel || "Hotel"}</b></div><div>${t("meals")}<b>${x.meals || "Halal"}</b></div><div>${t("season")}<b>${x.season || "-"}</b></div></div>
    ${x.options ? `<h3>${t("flight")}</h3><div class="opts">${x.options.map((o, i) => `<button data-o="${i}" class="${o === sel ? "on" : ""}">${o.label} · ${rm(o.price)}</button>`).join("")}</div>` : ""}
    <h3>${t("price")}</h3>
    <table class="ptable">${prices.map((p) => `<tr><td>${PAX[lang()][p.label] || p.label}</td><td>${p.was ? `<s>${rm(p.was)}</s>` : ""}${rm(p.price)}</td></tr>`).join("")}</table>
    <h3>${t("itin")}</h3>
    ${x.itin.map((dy, i) => `<details class="day"${i === 0 ? " open" : ""}><summary><b>${t("day")} ${i + 1}</b><span>${dy.h || ""}</span></summary><ul>${dy.items.map((s) => `<li>${s}</li>`).join("")}</ul></details>`).join("")}`;
  $("#d-pax").textContent = pax;
  $("#d-total").textContent = rm(adult * pax);
  $("#d-wa").href = "#";
}
function openTrip(id, push = true) {
  cur = TRIPS.find((x) => x.id === id); if (!cur) return;
  sel = cur.options ? cur.options[0] : null; pax = 2; paintDrawer();
  $("#d-body").scrollTop = 0; document.body.classList.add("open-d");
  if (push) history.pushState(null, "", "#p-" + id);
  $("#d-close").focus({ preventScroll: true });
}
function closeTrip(push = true) { document.body.classList.remove("open-d"); cur = null; if (push) history.pushState(null, "", location.pathname + location.search); }
$("#d-body").addEventListener("click", (e) => { const b = e.target.closest("[data-o]"); if (!b) return; const y = $("#d-body").scrollTop; sel = cur.options[+b.dataset.o]; paintDrawer(); $("#d-body").scrollTop = y; });
$("#d-minus").onclick = () => { pax = Math.max(1, pax - 1); paintDrawer(); };
$("#d-plus").onclick = () => { pax = Math.min(30, pax + 1); paintDrawer(); };
$("#d-close").onclick = () => closeTrip(); $("#scrim").onclick = () => closeTrip();
document.addEventListener("keydown", (e) => e.key === "Escape" && cur && closeTrip());
const fromHash = () => { const m = location.hash.match(/^#p-(.+)/); if (m) openTrip(m[1], false); else if (cur) closeTrip(false); };
window.addEventListener("popstate", fromHash); fromHash();
rerender.push(() => cur && paintDrawer());

/* ---------- small interactions ---------- */
// numbers count up when they scroll into view
if ($("[data-count]") && !reduce && !isStatic && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; io.unobserve(e.target);
    const n = e.target, end = +n.dataset.count, pre = n.dataset.pre || "", suf = n.dataset.suf || "", plain = n.dataset.plain, from = plain ? end - 60 : 0, t0 = performance.now();
    const tick = (now) => { const p = Math.min(1, (now - t0) / 900), v = Math.round(from + (end - from) * (1 - (1 - p) ** 3)); n.textContent = pre + (plain ? v : v.toLocaleString()) + suf; if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick); }), { threshold: 0.6 });
  $$("[data-count]").forEach((n) => io.observe(n));
}
// lightbox for photos
{ const lb = $("#lb"); if (lb) {
  let set = [], at = 0;
  const close = () => lb.classList.remove("on");
  const show = (i) => { at = (i + set.length) % set.length; $("#lb-img").src = set[at].src; $("#lb-img").alt = set[at].alt; };
  document.addEventListener("click", (e) => { const i = e.target.closest("img[data-lb]"); if (!i) return; set = $$("img[data-lb]"); show(set.indexOf(i)); lb.classList.add("on"); $$(".lb-a").forEach((b) => (b.hidden = set.length < 2)); });
  lb.addEventListener("click", (e) => { if (e.target.id === "lb-pv") show(at - 1); else if (e.target.id === "lb-nx") show(at + 1); else close(); });
  document.addEventListener("keydown", (e) => { if (!lb.classList.contains("on")) return; if (e.key === "Escape") close(); if (e.key === "ArrowLeft") show(at - 1); if (e.key === "ArrowRight") show(at + 1); });
} }
// segmented tabs that show one panel: buttons with data-v, panels with the same data-v
const tabs = (bar, panels) => { if (!$(bar)) return null;
  const set = (v) => { $$(bar + " button").forEach((b) => { b.classList.toggle("on", b.dataset.v === v); b.setAttribute("aria-selected", b.dataset.v === v); }); $$(panels).forEach((p) => p.classList.toggle("on", p.dataset.v === v)); $$(panels + ".on iframe[data-src]").forEach((f) => { if (!f.getAttribute("src")) f.src = f.dataset.src; }); };
  $(bar).addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) set(b.dataset.v); }); return set; };
const setOffice = tabs("#otabs", ".office"); if (setOffice && !isStatic) setOffice(location.hash === "#png" ? "png" : "kl");
// about: story timeline
if ($("#st-years")) {
  const ys = $$("#st-years button"); let si = 0;
  const go = (i) => { si = Math.max(0, Math.min(ys.length - 1, i)); ys.forEach((b, k) => { b.classList.toggle("on", k === si); b.classList.toggle("done", k < si); b.setAttribute("aria-selected", k === si); });
    $$(".st-p").forEach((p, k) => p.classList.toggle("on", k === si)); $("#st-fill").style.width = (si / ys.length) * 100 + "%"; $("#st-pv").disabled = si === 0; $("#st-nx").disabled = si === ys.length - 1; };
  ys.forEach((b, k) => b.addEventListener("click", () => go(k)));
  $("#st-pv").onclick = () => go(si - 1); $("#st-nx").onclick = () => go(si + 1); go(0);
}
// sections ease in as they scroll into view
if (!reduce && !isStatic && "IntersectionObserver" in window) {
  const els = $$("main section .head, main .grid, .spec, .vbox, .st, .pass, .dtiles, .faqs, .office-cards > div, .board, .promo, .usps li, .blog-list, .office");
  els.forEach((n) => n.setAttribute("data-rv", "")); document.documentElement.classList.add("rv");
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  els.forEach((n) => io.observe(n));
}
// the enquiry form shows how it works but sends nothing
if ($("#qform")) $("#qform").addEventListener("submit", (e) => { e.preventDefault(); demoNote(); });
// route strip: duplicate once so the strip loops seamlessly
{ const tr = $("#air-track"); if (tr) { const n = tr.children.length; tr.innerHTML += tr.innerHTML; [...tr.children].slice(n).forEach((i) => i.setAttribute("aria-hidden", "true")); } }

/* ---------- BM / EN (remembered across pages) ---------- */
function setLang(l) {
  LANG = l === "en" ? "en" : "bm"; store.set("tingkap-lang", LANG);
  document.documentElement.lang = LANG === "en" ? "en" : "ms";
  $$("[data-en]").forEach((n) => { if (n.dataset.bm === undefined) n.dataset.bm = n.innerHTML; n.innerHTML = LANG === "en" ? n.dataset.en : n.dataset.bm; });
  $$(".lang button").forEach((b) => b.classList.toggle("on", b.dataset.lang === LANG));
  rerender.forEach((f) => f());
}
$$(".lang button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
if (LANG === "en") setLang("en");

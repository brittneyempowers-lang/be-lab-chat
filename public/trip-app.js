/* Cesora Travel — traveler page behavior. Plain JS, no build step. */
(function () {
  "use strict";
  var DATA = JSON.parse(document.getElementById("trip-data").textContent);
  var CODE = DATA.code;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- small helpers ---------- */
  var toastEl = $(".toast"), toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 1800);
  }
  function store(key, val) {
    try {
      if (val === undefined) return JSON.parse(localStorage.getItem(key) || "null");
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { return null; }
  }
  function clock(local) {
    var hh = +local.slice(11, 13), mm = local.slice(14, 16);
    return (hh % 12 || 12) + ":" + mm + " " + (hh < 12 ? "AM" : "PM");
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function ago(iso) {
    var m = Math.round((Date.now() - Date.parse(iso)) / 60000);
    if (m < 1) return "just now";
    if (m < 60) return m + " min ago";
    var h = Math.round(m / 60);
    return h + " hr" + (h > 1 ? "s" : "") + " ago";
  }

  /* ---------- tabs ---------- */
  var TABS = ["home", "flights", "stay", "pack", "docs"];
  function show(tab, push) {
    if (TABS.indexOf(tab) < 0) tab = "home";
    $$("section[data-tab]").forEach(function (s) { s.hidden = s.getAttribute("data-tab") !== tab; });
    $$("[data-tab-btn]").forEach(function (b) { b.setAttribute("aria-selected", String(b.getAttribute("data-tab-btn") === tab)); });
    if (push) history.replaceState(null, "", "#" + tab);
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }
  $$("[data-tab-btn]").forEach(function (b) { b.addEventListener("click", function () { show(b.getAttribute("data-tab-btn"), true); }); });
  $$("[data-goto]").forEach(function (b) { b.addEventListener("click", function () { show(b.getAttribute("data-goto"), true); }); });
  show(location.hash.slice(1) || "home", false);

  /* ---------- copy ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]");
    if (!b) return;
    var text = b.getAttribute("data-copy");
    var done = function () { toast("Copied " + text); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { toast(text); });
    else toast(text);
  });

  /* ---------- countdown ---------- */
  var cd = $("[data-countdown]");
  function tick() {
    if (!cd) return;
    var ms = Date.parse(cd.getAttribute("data-countdown")) - Date.now();
    if (ms <= 0) { cd.innerHTML = '<div style="flex:1"><b>Travel day</b><span>safe travels</span></div>'; cd = null; return; }
    $("[data-u=d]", cd).textContent = Math.floor(ms / 86400000);
    $("[data-u=h]", cd).textContent = Math.floor(ms / 3600000) % 24;
    $("[data-u=m]", cd).textContent = Math.floor(ms / 60000) % 60;
  }
  tick();
  setInterval(tick, 30000);

  /* ---------- live flight status ---------- */
  var LABEL = {
    scheduled: ["Scheduled", ""], on_time: ["On time", "ok"], delayed: ["Delayed", "warn"], boarding: ["Boarding", "ok"],
    departed: ["Departed", "ok"], in_air: ["In the air", "ok"], landed: ["Landed", "ok"], cancelled: ["Cancelled", "bad"],
    diverted: ["Diverted", "warn"], unknown: ["Scheduled", ""],
  };
  function set(id, part, html) { $$('[data-live="' + id + ":" + part + '"]').forEach(function (el) { el.innerHTML = html; }); }
  function timeHtml(scheduled, live) {
    if (!live || live.slice(0, 16) === scheduled.slice(0, 16)) return esc(clock(scheduled));
    return "<s>" + esc(clock(scheduled)) + "</s>" + esc(clock(live));
  }
  function note(id, html) { $$('[data-note="' + id + '"]').forEach(function (el) { el.innerHTML = html; }); }

  function render(f, res) {
    var pills = $$('[data-pill="' + f.id + '"]');
    if (!res.live) {
      var why = res.reason === "early"
        ? "Live updates (gate, delays, landing time) start the day before you fly."
        : res.reason === "done" ? "This flight is complete." : res.reason === "sample" ? "Sample flight — live updates turn on once real details are added." : "";
      note(f.id, esc(why));
      return;
    }
    var d = res.data, lab = LABEL[d.status] || LABEL.unknown;
    pills.forEach(function (p) { p.textContent = lab[0] + (d.status === "delayed" && d.delayMinutes ? " " + d.delayMinutes + "m" : ""); p.className = "pill " + lab[1]; });
    set(f.id, "dep", timeHtml(f.depart, d.departure.actual || d.departure.estimated));
    set(f.id, "arr", timeHtml(f.arrive, d.arrival.actual || d.arrival.estimated));
    if (d.departure.gate) set(f.id, "gate", esc(d.departure.gate));
    if (d.departure.terminal) set(f.id, "term", esc(d.departure.terminal));
    if (d.arrival.baggage) set(f.id, "bag", esc(d.arrival.baggage));
    var parts = [];
    if (d.note) parts.push(esc(d.note));
    var src = d.sources && d.sources[0] ? ' · <a href="' + esc(d.sources[0].url) + '" target="_blank" rel="noopener">source</a>' : "";
    parts.push("Checked " + ago(d.checkedAt) + src + (res.stale ? " · couldn't reach a newer update" : ""));
    if (!d.departure.gate) parts.push("Gate usually posts 1–2 hours before boarding.");
    note(f.id, parts.join("<br>"));
  }

  var busy = {};
  function check(f, manual) {
    if (busy[f.id]) return;
    busy[f.id] = true;
    if (manual) note(f.id, "Checking…");
    fetch("/api/flight", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: CODE, flight: f.id }) })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res.error) throw new Error(res.error);
        store("cesora:live:" + CODE + ":" + f.id, res);
        render(f, res);
        if (manual) toast("Flight info updated");
      })
      .catch(function () {
        var last = store("cesora:live:" + CODE + ":" + f.id);
        if (last) render(f, last);
        if (manual) toast("Couldn't check right now — try again soon");
      })
      .then(function () { busy[f.id] = false; });
  }
  function checkAll() {
    DATA.flights.forEach(function (f) {
      if (Date.parse(f.arrive) + 6 * 3600000 < Date.now()) return render(f, { live: false, reason: "done" });
      check(f, false);
    });
  }
  /* show the last answer instantly, then refresh */
  DATA.flights.forEach(function (f) { var last = store("cesora:live:" + CODE + ":" + f.id); if (last) render(f, last); });
  checkAll();
  setInterval(function () { if (!document.hidden) checkAll(); }, 10 * 60 * 1000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) checkAll(); });
  $$("[data-refresh]").forEach(function (b) {
    b.addEventListener("click", function () {
      var f = DATA.flights.filter(function (x) { return x.id === b.getAttribute("data-refresh"); })[0];
      if (f) check(f, true);
    });
  });

  /* ---------- packing checklist ---------- */
  var PK = "cesora:pack:" + CODE;
  var pack = store(PK) || { checked: {}, custom: [] };
  var list = $("[data-checklist]");
  function allItems() {
    var n = 0, done = 0;
    DATA.packing.forEach(function (g) { g.items.forEach(function (t) { n++; if (pack.checked[t]) done++; }); });
    pack.custom.forEach(function (t) { n++; if (pack.checked["+" + t]) done++; });
    return { n: n, done: done };
  }
  function row(key, text, removable) {
    return '<label class="check"><input type="checkbox" data-key="' + esc(key) + '"' + (pack.checked[key] ? " checked" : "") + "><span>" + esc(text) + "</span>" +
      (removable ? '<button class="x" type="button" data-remove="' + esc(text) + '" aria-label="Remove ' + esc(text) + '">×</button>' : "") + "</label>";
  }
  function drawPack() {
    var html = "";
    DATA.packing.forEach(function (g) {
      html += '<div class="muted" style="font-size:12px;text-transform:uppercase;letter-spacing:.1em;margin:14px 0 2px">' + esc(g.group) + "</div>";
      g.items.forEach(function (t) { html += row(t, t, false); });
    });
    if (pack.custom.length) {
      html += '<div class="muted" style="font-size:12px;text-transform:uppercase;letter-spacing:.1em;margin:14px 0 2px">My additions</div>';
      pack.custom.forEach(function (t) { html += row("+" + t, t, true); });
    }
    if (list) list.innerHTML = html;
    var c = allItems();
    $$("[data-pack-count]").forEach(function (el) { el.textContent = c.done + " of " + c.n + " packed"; });
    $$("[data-pack-bar]").forEach(function (el) { el.style.width = (c.n ? (100 * c.done) / c.n : 0) + "%"; });
  }
  if (list) {
    list.addEventListener("change", function (e) {
      var k = e.target.getAttribute("data-key");
      if (!k) return;
      if (e.target.checked) pack.checked[k] = true; else delete pack.checked[k];
      store(PK, pack);
      drawPack();
      var c = allItems();
      if (c.n && c.done === c.n) toast("All packed. Have a beautiful trip!");
    });
    list.addEventListener("click", function (e) {
      var t = e.target.getAttribute("data-remove");
      if (t === null) return;
      e.preventDefault();
      pack.custom = pack.custom.filter(function (x) { return x !== t; });
      delete pack.checked["+" + t];
      store(PK, pack);
      drawPack();
    });
  }
  var addForm = $("[data-add-item]");
  if (addForm) addForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var input = $("input", addForm), t = input.value.trim();
    if (t && pack.custom.indexOf(t) < 0) { pack.custom.push(t); store(PK, pack); drawPack(); }
    input.value = "";
  });
  var reset = $("[data-reset-pack]");
  if (reset) reset.addEventListener("click", function () { pack.checked = {}; store(PK, pack); drawPack(); });
  drawPack();

  /* ---------- documents (kept on this device in IndexedDB) ---------- */
  var MAX = 15 * 1024 * 1024;
  var docsEl = $("[data-docs]");
  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error("no_idb"));
      var r = indexedDB.open("cesora-trip", 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("docs", { keyPath: "id" }); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction("docs", mode), s = t.objectStore("docs"), out = fn(s);
        t.oncomplete = function () { res(out && out.result); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }
  var urls = [];
  function size(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
  function drawDocs() {
    tx("readonly", function (s) { return s.getAll(); }).then(function (all) {
      urls.forEach(URL.revokeObjectURL); urls = [];
      var mine = (all || []).filter(function (d) { return d.code === CODE; }).sort(function (a, b) { return b.added - a.added; });
      if (!mine.length) { docsEl.innerHTML = '<p class="muted" style="text-align:center;margin:8px 0">Nothing saved yet. Your boarding passes and ID photos will live here.</p>'; return; }
      docsEl.innerHTML = mine.map(function (d) {
        var u = URL.createObjectURL(d.blob); urls.push(u);
        var isImg = /^image\//.test(d.type);
        var thumb = isImg ? '<img class="thumb" src="' + u + '" alt="">' : '<div class="thumb">' + (d.type === "application/pdf" ? "PDF" : "FILE") + "</div>";
        return '<div class="doc">' + thumb + '<div style="min-width:0"><div class="name">' + esc(d.name) + '</div><div class="meta">' + size(d.size) + " · added " + new Date(d.added).toLocaleDateString() + "</div></div>" +
          '<div class="btns"><a class="iconbtn" href="' + u + '" target="_blank" rel="noopener" aria-label="Open ' + esc(d.name) + '">↗</a>' +
          '<button class="iconbtn" data-del="' + esc(d.id) + '" aria-label="Delete ' + esc(d.name) + '">×</button></div></div>';
      }).join("");
    }).catch(function () {
      docsEl.innerHTML = '<p class="muted">This browser can\'t save files (private browsing may block it). Try opening the link in Safari or Chrome normally.</p>';
    });
  }
  var fileInput = $("#file");
  if (fileInput) fileInput.addEventListener("change", function () {
    var files = Array.prototype.slice.call(fileInput.files || []);
    var ok = files.filter(function (f) { return f.size <= MAX; });
    if (ok.length < files.length) toast("Files over 15 MB were skipped");
    Promise.all(ok.map(function (f) {
      return tx("readwrite", function (s) {
        return s.put({ id: Date.now() + "-" + Math.random().toString(36).slice(2), code: CODE, name: f.name, type: f.type, size: f.size, added: Date.now(), blob: f });
      });
    })).then(function () { if (ok.length) toast("Saved to this phone"); drawDocs(); })
      .catch(function () { toast("Couldn't save — your phone may be low on space"); });
    fileInput.value = "";
  });
  if (docsEl) {
    docsEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-del]");
      if (!b || !confirm("Delete this file from your phone?")) return;
      tx("readwrite", function (s) { return s.delete(b.getAttribute("data-del")); }).then(drawDocs);
    });
    drawDocs();
    /* ask the browser not to clear these files when space is tight */
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  }
})();

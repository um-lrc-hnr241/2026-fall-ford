/* Memories: six journals on a shelf. Open one to a two-page spread and turn its pages. */
(function () {
  var shelf = document.querySelector(".study-shelf");
  var codex = document.getElementById("codex");
  if (!shelf || !codex) return;
  var L = codex.querySelector(".codex-left"), R = codex.querySelector(".codex-right");
  var leaf = codex.querySelector(".codex-leaf"), front = codex.querySelector(".codex-front"), back = codex.querySelector(".codex-back");
  var label = codex.querySelector(".codex-label"), count = codex.querySelector(".codex-count");
  var prev = codex.querySelector(".codex-prev"), next = codex.querySelector(".codex-next");
  var tomes = Array.prototype.slice.call(shelf.querySelectorAll(".tome"));
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var pages = [], spread = 0, busy = false, current = null;

  function pagesFor(key) {
    var sec = document.querySelector('.journal-data [data-book="' + key + '"]');
    var name = sec ? sec.getAttribute("data-name") : key;
    var role = sec ? (sec.querySelector(".shelf-head .label") || {}).textContent || "" : "";
    var link = sec && sec.querySelector(".shelf-head a");
    var out = ['<div class="pg-title"><p class="label">Cornerstone memories</p><h2>' + name + '’s journal</h2><p class="pg-role">' + role.replace(/^Host \d+\s*·\s*/, "") + "</p>" +
      (link ? '<a class="text-link" href="' + link.getAttribute("href") + '">' + name + "’s builds →</a>" : "") + "</div>"];
    var cards = sec ? sec.querySelectorAll(".entries > li:not(.is-empty)") : [];
    Array.prototype.forEach.call(cards, function (c) { out.push('<div class="pg-entry">' + c.innerHTML + "</div>"); });
    if (!cards.length) out.push('<div class="pg-blank"><p class="label">The first page</p><p>' + name + "’s first memory will be written here.</p></div>");
    if (out.length % 2) out.push('<div class="pg-end"><span>✦</span></div>');
    return out;
  }
  function paint() {
    L.innerHTML = pages[spread * 2] || ""; R.innerHTML = pages[spread * 2 + 1] || "";
    var n = Math.ceil(pages.length / 2);
    count.textContent = "pages " + (spread * 2 + 1) + "–" + Math.min(pages.length, spread * 2 + 2) + " of " + pages.length;
    prev.disabled = spread === 0; next.disabled = spread >= n - 1;
  }
  function turn(dir) {
    var n = Math.ceil(pages.length / 2), to = spread + dir;
    if (busy || to < 0 || to >= n) return;
    if (reduce) { spread = to; paint(); return; }
    busy = true;
    leaf.hidden = false;
    leaf.className = "codex-leaf " + (dir > 0 ? "from-right" : "from-left");
    if (dir > 0) { front.innerHTML = pages[spread * 2 + 1] || ""; back.innerHTML = pages[to * 2] || ""; R.innerHTML = pages[to * 2 + 1] || ""; }
    else { front.innerHTML = pages[spread * 2] || ""; back.innerHTML = pages[to * 2 + 1] || ""; L.innerHTML = pages[to * 2] || ""; }
    void leaf.offsetWidth;
    leaf.classList.add("is-turning");
    setTimeout(function () { spread = to; paint(); leaf.hidden = true; leaf.className = "codex-leaf"; busy = false; }, 900);
  }
  function open(t) {
    current = t.getAttribute("data-book");
    tomes.forEach(function (b) { b.classList.toggle("is-out", b === t); b.setAttribute("aria-expanded", b === t ? "true" : "false"); });
    pages = pagesFor(current); spread = 0; paint();
    codex.style.setProperty("--c", getComputedStyle(t).getPropertyValue("--c"));
    label.textContent = t.querySelector(".tome-title").textContent + "’s journal";
    codex.hidden = false;
    requestAnimationFrame(function () { codex.classList.add("is-open"); codex.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); });
  }
  function close() {
    codex.classList.remove("is-open"); codex.hidden = true;
    tomes.forEach(function (b) { b.classList.remove("is-out"); b.setAttribute("aria-expanded", "false"); });
    var t = shelf.querySelector('.tome[data-book="' + current + '"]'); if (t) t.focus();
  }
  tomes.forEach(function (t) { t.setAttribute("aria-controls", "codex"); t.setAttribute("aria-expanded", "false"); t.addEventListener("click", function () { open(t); }); });
  prev.addEventListener("click", function () { turn(-1); });
  next.addEventListener("click", function () { turn(1); });
  codex.querySelector(".codex-close").addEventListener("click", close);
  R.addEventListener("click", function (e) { if (!e.target.closest("a")) turn(1); });
  L.addEventListener("click", function (e) { if (!e.target.closest("a")) turn(-1); });
  document.addEventListener("keydown", function (e) {
    if (codex.hidden) return;
    if (e.key === "ArrowRight") turn(1); else if (e.key === "ArrowLeft") turn(-1); else if (e.key === "Escape") close();
  });
  var sx = 0;
  codex.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
  codex.addEventListener("touchend", function (e) { var d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 40) turn(d < 0 ? 1 : -1); });
})();

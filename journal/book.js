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
    return out;
  }
  // A long entry flows onto the next page, like a real book, instead of being cut off.
  function fits() { return L.scrollHeight <= L.clientHeight + 1; }
  function paginate(raw) {
    var out = [], keep = L.innerHTML;
    raw.forEach(function (html) {
      L.innerHTML = html;
      if (fits()) { out.push(html); return; }
      var src = L.firstElementChild, cls = src.className, box;
      var kids = Array.prototype.slice.call(src.children);
      function fresh(cont) { L.innerHTML = ""; box = document.createElement("div"); box.className = cls + (cont ? " pg-cont" : ""); L.appendChild(box); }
      function most(p, words) { // how many words fit on this page
        var lo = 0, hi = words.length;
        while (lo < hi) { var mid = (lo + hi + 1) >> 1; p.textContent = words.slice(0, mid).join(" "); if (fits()) lo = mid; else hi = mid - 1; }
        return lo;
      }
      fresh(false);
      kids.forEach(function (k) {
        box.appendChild(k.cloneNode(true));
        if (fits()) return;
        box.removeChild(box.lastChild);
        var isText = k.tagName === "P" && !k.classList.contains("label");
        if (!isText) { if (box.children.length) out.push(L.innerHTML); fresh(true); box.appendChild(k.cloneNode(true)); return; }
        var rest = k.textContent.trim().split(/\s+/), p = document.createElement("p");
        box.appendChild(p);
        var n = most(p, rest);
        if (!n) {
          // nothing fits: carry any heading left alone at the bottom over with the text
          box.removeChild(p);
          var carry = [];
          while (box.lastElementChild && box.lastElementChild.tagName !== "P" || (box.lastElementChild && box.lastElementChild.classList.contains("label"))) carry.unshift(box.removeChild(box.lastElementChild));
          if (box.children.length) out.push(L.innerHTML);
          fresh(!carry.length); carry.forEach(function (c) { box.appendChild(c); });
        } else {
          p.textContent = rest.slice(0, n).join(" "); out.push(L.innerHTML); rest = rest.slice(n); fresh(true);
        }
        while (rest.length) {
          p = document.createElement("p"); box.appendChild(p);
          p.textContent = rest.join(" ");
          if (fits()) break;
          n = Math.max(1, most(p, rest));
          p.textContent = rest.slice(0, n).join(" "); out.push(L.innerHTML); rest = rest.slice(n); fresh(true);
        }
      });
      if (box.children.length) out.push(L.innerHTML);
    });
    L.innerHTML = keep;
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
    codex.style.setProperty("--c", getComputedStyle(t).getPropertyValue("--c"));
    label.textContent = t.querySelector(".tome-title").textContent + "’s journal";
    codex.hidden = false;
    pages = paginate(pagesFor(current)); spread = 0; paint();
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
  // the page size changes with the window: lay the book out again, keeping your place
  var rt = 0;
  addEventListener("resize", function () {
    if (codex.hidden || !current) return;
    clearTimeout(rt);
    rt = setTimeout(function () {
      var at = spread * 2 / Math.max(1, pages.length);
      pages = paginate(pagesFor(current));
      spread = Math.min(Math.floor(at * pages.length / 2), Math.ceil(pages.length / 2) - 1);
      paint();
    }, 200);
  });
  var sx = 0;
  codex.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
  codex.addEventListener("touchend", function (e) { var d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 40) turn(d < 0 ? 1 : -1); });
})();

/* Draw Your Own Route (Dec 7): an optional game at the centre of the maze.
   A switch only holds its gate open while someone stands on it, so you cannot open a gate
   and walk through it alone. Press Loop and your last run replays as a ghost: your earlier
   selves hold the doors for the later ones. Reach the centre and the camera rises over every
   route you walked; the routes become ripples in Dolores's puddle, and the musical parts
   heard at each gate finally play together. Nothing on the page is locked behind it. */
(function routeGame() {
  var host = document.querySelector(".route-game");
  if (!host) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  var MAP = [
    "###########",
    "#S.......A#",
    "#.#######.#",
    "#.#.....#.#",
    "#.#.###.#.#",
    "#.#.bC#.a.#",
    "#.#.###.#.#",
    "#.#..B..#.#",
    "#.#######.#",
    "#.........#",
    "###########"
  ];
  var N = MAP.length, find = function (ch) {
    for (var r = 0; r < N; r++) { var c = MAP[r].indexOf(ch); if (c >= 0) return [r, c]; }
  };
  var S = find("S"), C = find("C");
  var SW = { a: find("A"), b: find("B") }, GATE = { a: find("a"), b: find("b") }, NAME = { a: "I", b: "II" };
  var DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]], WAIT = 4, MAXG = 6;
  var ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];
  var same = function (p, q) { return p[0] === q[0] && p[1] === q[1]; };
  var cell = function (p) { return MAP[p[0]][p[1]]; };

  /* ---------- markup ---------- */
  host.innerHTML =
    '<div class="rt-board"><canvas class="rt-canvas" tabindex="0" aria-label="Maze game board. Use the arrow keys to move, space to wait, L to loop, R to start over."></canvas>' +
    '<div class="rt-start"><button type="button" class="rt-begin">Begin</button><p>Arrow keys or swipe · Space waits · L loops</p></div></div>' +
    '<div class="rt-side">' +
    '<p class="rt-status" aria-live="polite">Reach the centre.</p>' +
    '<dl class="rt-stats"><div><dt>Run</dt><dd class="rt-run">I</dd></div><div><dt>Ghosts</dt><dd class="rt-ghosts">0</dd></div><div><dt>Steps</dt><dd class="rt-steps">0</dd></div></dl>' +
    '<div class="rt-pad" aria-label="Controls">' +
    '<button type="button" data-d="0" aria-label="Up">↑</button><button type="button" data-d="3" aria-label="Left">←</button>' +
    '<button type="button" data-d="4" class="rt-wait" aria-label="Wait one step">Wait</button>' +
    '<button type="button" data-d="1" aria-label="Right">→</button><button type="button" data-d="2" aria-label="Down">↓</button></div>' +
    '<div class="rt-acts"><button type="button" class="rt-loop">Loop <kbd>L</kbd></button><button type="button" class="rt-reset">Start over <kbd>R</kbd></button></div>' +
    "</div>";
  var cv = host.querySelector(".rt-canvas"), g = cv.getContext("2d");
  var statusEl = host.querySelector(".rt-status");
  var runEl = host.querySelector(".rt-run"), ghostEl = host.querySelector(".rt-ghosts"), stepEl = host.querySelector(".rt-steps");

  /* ---------- state ---------- */
  var runs = [], moves = [], path = [S.slice()], t = 0, me = S.slice(), won = false, started = false;
  var anim = 1, animFrom = null, openWas = { a: false, b: false }, heard = {}, flash = 0, flashAt = null;

  function posOf(p, k) { return p[Math.min(k, p.length - 1)]; }
  function held(sw, k, mine) {
    if (mine && same(mine, SW[sw])) return true;
    for (var i = 0; i < runs.length; i++) if (same(posOf(runs[i], k), SW[sw])) return true;
    return false;
  }
  function gateAt(p) { for (var k in GATE) if (same(GATE[k], p)) return k; return ""; }
  function say(s) { statusEl.textContent = s; }
  function stats() {
    runEl.textContent = ROMAN[Math.min(runs.length, ROMAN.length - 1)];
    ghostEl.textContent = runs.length; stepEl.textContent = t;
  }

  function step(d) {
    if (won || !started) return;
    var next = me.slice();
    if (d !== WAIT) {
      next = [me[0] + DIRS[d][0], me[1] + DIRS[d][1]];
      if (cell(next) === "#") return;
      var gk = gateAt(next);
      if (gk && !held(gk, t + 1, null)) {
        flash = 1; flashAt = GATE[gk];
        say("Gate " + NAME[gk] + " is shut. It only opens while someone stands on switch " + NAME[gk] + ".");
        return;
      }
    }
    animFrom = { me: me.slice(), t: t };
    moves.push(d); me = next; path.push(me.slice()); t++; anim = 0;
    stats();
    // the gates: each one, opening for the first time, plays its own part
    ["a", "b"].forEach(function (k) {
      var o = held(k, t, me);
      if (o && !openWas[k]) { audio.part(k); if (!heard[k]) heard[k] = 1; }
      openWas[k] = o;
    });
    if (same(me, C)) return win();
    if (same(me, SW.a) && !runs.length) say("Gate I is open, but only while you stand here. Press Loop: this run will replay as a ghost.");
    else if (same(me, SW.b)) say("Switch II holds gate II. Stay here and press Loop again.");
    else if (same(me, SW.a)) say("You are holding gate I yourself. Let a ghost do it.");
    else if (runs.length && t === 1) say("Your ghost repeats your last run, step for step. Let it hold the switch.");
  }
  function loop() {
    if (won || !started || !moves.length) return;
    if (runs.length >= MAXG) { say("Too many ghosts. Press Start over."); return; }
    runs.push(path.slice());
    reset(false);
    say("Run " + ROMAN[runs.length] + ". Ghost " + ROMAN[runs.length - 1] + " walks your last route.");
  }
  function reset(all) {
    if (all) runs = [];
    moves = []; path = [S.slice()]; me = S.slice(); t = 0; anim = 1; animFrom = null; won = false;
    openWas = { a: held("a", 0, me), b: held("b", 0, me) };
    stats();
    if (all) say("Reach the centre. Step on a switch to open its gate.");
  }

  /* ---------- drawing ---------- */
  var size = 0, cs = 0, dpr = 1;
  function fit() {
    var w = Math.min(host.querySelector(".rt-board").clientWidth, 560);
    dpr = Math.min(devicePixelRatio || 1, 2);
    size = w; cs = w / N;
    cv.width = Math.round(w * dpr); cv.height = Math.round(w * dpr);
    cv.style.width = w + "px"; cv.style.height = w + "px";
  }
  function xy(p) { return [p[1] * cs + cs / 2, p[0] * cs + cs / 2]; }
  function lerp(p, q, k) { return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }
  function trail(ctx, pts, k, cs2) {
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) { var x = pts[i][1] * cs2 + cs2 / 2, y = pts[i][0] * cs2 + cs2 / 2; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
  }
  function board(ctx, cs2, k, time, opts) {
    opts = opts || {};
    var wallA = opts.wallAlpha == null ? 1 : opts.wallAlpha;
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
      if (MAP[r][c] !== "#") continue;
      ctx.fillStyle = "rgba(18,24,38," + wallA + ")"; ctx.fillRect(c * cs2, r * cs2, cs2, cs2);
      ctx.strokeStyle = "rgba(207,220,242," + (0.13 * wallA) + ")"; ctx.lineWidth = 1; ctx.strokeRect(c * cs2 + .5, r * cs2 + .5, cs2 - 1, cs2 - 1);
    }
    if (wallA < .05) return;
    ctx.globalAlpha = wallA;
    // switches and gates
    ["a", "b"].forEach(function (key) {
      var on = opts.allOpen || held(key, t, me), p = SW[key], q = GATE[key];
      var x = p[1] * cs2 + cs2 / 2, y = p[0] * cs2 + cs2 / 2;
      ctx.beginPath(); ctx.arc(x, y, cs2 * .3, 0, 7);
      ctx.fillStyle = on ? "rgba(207,220,242,.32)" : "rgba(207,220,242,.04)"; ctx.fill();
      ctx.strokeStyle = on ? "#fff" : "rgba(248,248,246,.6)"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "rgba(248,248,246,.85)"; ctx.font = "600 " + Math.round(cs2 * .26) + "px 'Cormorant SC', serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(NAME[key], x, y + 1);
      var gx = q[1] * cs2, gy = q[0] * cs2, fl = flashAt && same(flashAt, q) ? flash : 0;
      if (on) {
        ctx.setLineDash([3, 4]); ctx.strokeStyle = "rgba(207,220,242,.35)"; ctx.strokeRect(gx + 4, gy + 4, cs2 - 8, cs2 - 8); ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = "rgba(248,248,246," + (.75 + fl * .25) + ")"; ctx.lineWidth = 2 + fl * 2;
        var vert = MAP[q[0]][q[1] - 1] !== "#" ; // corridor runs left-right: bars stand up
        for (var i = 1; i <= 3; i++) {
          ctx.beginPath();
          if (vert) { ctx.moveTo(gx + cs2 * i / 4, gy + 3); ctx.lineTo(gx + cs2 * i / 4, gy + cs2 - 3); }
          else { ctx.moveTo(gx + 3, gy + cs2 * i / 4); ctx.lineTo(gx + cs2 - 3, gy + cs2 * i / 4); }
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(248,248,246,.7)"; ctx.font = "600 " + Math.round(cs2 * .2) + "px 'Cormorant SC', serif";
        ctx.fillText(NAME[key], gx + cs2 / 2, gy - cs2 * .12 + (q[0] === 5 ? 0 : 0));
      }
    });
    // the centre: a diamond, breathing
    var cx = C[1] * cs2 + cs2 / 2, cy = C[0] * cs2 + cs2 / 2, br = reduce ? 0 : Math.sin(time * 2.2) * .06;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
    ctx.shadowColor = "rgba(207,220,242,.9)"; ctx.shadowBlur = cs2 * .5;
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; var d = cs2 * (.3 + br); ctx.strokeRect(-d / 2, -d / 2, d, d);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  function draw(time) {
    var ctx = g; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "#070a10"; ctx.fillRect(0, 0, size, size);
    var k = anim < 1 ? anim : 1, e = 1 - Math.pow(1 - k, 3);
    // trails: earlier routes, then this one
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    runs.forEach(function (p) { ctx.strokeStyle = "rgba(207,220,242,.12)"; ctx.lineWidth = 2; trail(ctx, p, 1, cs); });
    ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = 2; trail(ctx, path, 1, cs);
    board(ctx, cs, k, time);
    // ghosts
    runs.forEach(function (p, i) {
      var from = animFrom ? posOf(p, animFrom.t) : posOf(p, t), to = posOf(p, t), q = lerp(from, to, e);
      var x = q[1] * cs + cs / 2, y = q[0] * cs + cs / 2;
      ctx.beginPath(); ctx.arc(x, y, cs * .22, 0, 7);
      ctx.fillStyle = "rgba(207,220,242,.22)"; ctx.fill();
      ctx.strokeStyle = "rgba(207,220,242,.7)"; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = "rgba(248,248,246,.9)"; ctx.font = "600 " + Math.round(cs * .2) + "px 'Cormorant SC', serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(ROMAN[i], x, y + 1);
    });
    // you
    var pf = animFrom ? animFrom.me : me, pq = lerp(pf, me, e), px = pq[1] * cs + cs / 2, py = pq[0] * cs + cs / 2;
    ctx.save(); ctx.shadowColor = "rgba(255,255,255,.95)"; ctx.shadowBlur = cs * .6;
    ctx.beginPath(); ctx.arc(px, py, cs * .24, 0, 7); ctx.fillStyle = "#fff"; ctx.fill(); ctx.restore();
  }
  var last = performance.now(), raf = 0, visible = false;
  function frame(now) {
    raf = 0;
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    if (anim < 1) anim = Math.min(1, anim + dt / (reduce ? .001 : .14));
    if (flash > 0) flash = Math.max(0, flash - dt * 2.5);
    draw(now / 1000);
    if (visible && !won) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) kick(); }).observe(cv);
  fit(); reset(true); kick();
  addEventListener("resize", function () { fit(); kick(); });

  /* ---------- input ---------- */
  function begin() {
    if (started) return;
    started = true; host.classList.add("is-playing");
    audio.init();
    cv.focus({ preventScroll: true });
    say("Reach the centre. Step on a switch to open its gate.");
  }
  host.querySelector(".rt-begin").addEventListener("click", begin);
  var KEYS = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3, W: 0, D: 1, S: 2, A: 3, " ": WAIT };
  host.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.tagName === "BUTTON" && (e.key === " " || e.key === "Enter")) return;
    var used = true;
    if (e.key in KEYS) { if (!started) begin(); step(KEYS[e.key]); kick(); }
    else if (e.key === "l" || e.key === "L") { loop(); kick(); }
    else if (e.key === "r" || e.key === "R") { reset(true); kick(); }
    else used = false;
    if (used) { e.preventDefault(); e.stopPropagation(); }
  });
  host.querySelectorAll(".rt-pad button").forEach(function (b) {
    b.addEventListener("click", function () { if (!started) begin(); step(+b.getAttribute("data-d")); kick(); });
  });
  host.querySelector(".rt-loop").addEventListener("click", function () { loop(); kick(); });
  host.querySelector(".rt-reset").addEventListener("click", function () { reset(true); kick(); });
  var sx = 0, sy = 0;
  cv.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; if (!started) begin(); });
  cv.addEventListener("pointerup", function (e) {
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    step(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0)); kick();
  });

  /* ---------- music: original, written in code (A minor, with the site's Score) ---------- */
  var audio = (function () {
    var AC = window.AudioContext || window.webkitAudioContext, ctx = null, out = null, verb = null;
    function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
    function init() {
      if (ctx || !AC) return;
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(ctx.destination);
      out = ctx.createGain(); out.gain.value = .7; out.connect(comp);
      verb = ctx.createConvolver();
      var len = ctx.sampleRate * 3.4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (var ch = 0; ch < 2; ch++) { var d = buf.getChannelData(ch); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4); }
      verb.buffer = buf; var vg = ctx.createGain(); vg.gain.value = .45; verb.connect(vg); vg.connect(out);
    }
    function voice(type, f, t, dur, peak, att, rel, cut, send) {
      var o = ctx.createOscillator(), a = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = type; o.frequency.value = f; lp.type = "lowpass"; lp.frequency.value = cut || 2400;
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(peak, t + att);
      a.gain.setValueAtTime(peak, t + Math.max(att, dur - rel)); a.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(lp); lp.connect(a); a.connect(out); if (send !== 0) a.connect(verb);
      o.start(t); o.stop(t + dur + .05);
      return lp;
    }
    var BEAT = 60 / 66, E8 = BEAT / 2;
    // part I (gate I): the low pulse
    function pulse(t, bars, vol) {
      for (var i = 0; i < bars * 8; i++) {
        var m = [45, 45, 45, 45, 41, 41, 43, 43][Math.floor(i / 4) % 8] || 45;
        voice("triangle", hz(m - 12), t + i * E8, E8 * .9, (i % 4 === 0 ? .22 : .13) * vol, .005, .2, 700, 0);
      }
    }
    // part II (gate II): the motif
    function motif(t, vol) {
      [69, 72, 76, 74, 72, 71, 69].forEach(function (m, i) {
        voice("triangle", hz(m), t + i * E8 * 1.5, E8 * 2.6, .1 * vol, .01, .6, 3000);
      });
    }
    // part III (the centre): strings
    function strings(t, dur, chord, vol) {
      chord.forEach(function (m) {
        [-7, 0, 7].forEach(function (cents) {
          var o = voice("sawtooth", hz(m) * Math.pow(2, cents / 1200), t, dur, .03 * vol, dur * .35, dur * .4, 1100);
        });
      });
    }
    function braam(t, vol) {
      [33, 45, 52, 57].forEach(function (m) {
        [-10, 10].forEach(function (c) {
          var lp = voice("sawtooth", hz(m) * Math.pow(2, c / 1200), t, 3.2, .085 * vol, .06, 2.2, 180);
          lp.frequency.setValueAtTime(180, t); lp.frequency.exponentialRampToValueAtTime(1600, t + .5); lp.frequency.exponentialRampToValueAtTime(220, t + 3);
        });
      });
    }
    function boom(t, vol) {
      var o = ctx.createOscillator(), a = ctx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(28, t + 1.4);
      a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(.9 * vol, t + .02); a.gain.exponentialRampToValueAtTime(.0001, t + 1.8);
      o.connect(a); a.connect(out); o.start(t); o.stop(t + 1.9);
      var n = ctx.createBufferSource(), nb = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate), d = nb.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      var f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 500; var ng = ctx.createGain(); ng.gain.value = .35 * vol;
      n.buffer = nb; n.connect(f); f.connect(ng); ng.connect(out); ng.connect(verb); n.start(t);
    }
    return {
      init: init,
      part: function (k) {
        if (!ctx) return; if (ctx.state === "suspended") ctx.resume();
        var t = ctx.currentTime + .05;
        if (k === "a") pulse(t, 1, .9); else motif(t, .9);
      },
      finale: function () {
        if (!ctx) init(); if (!ctx) return; if (ctx.state === "suspended") ctx.resume();
        var t = ctx.currentTime + .1;
        boom(t, 1); strings(t, 4, [45, 52, 57], .8);
        // as each route is drawn, its part comes back
        pulse(t + 1.2, 1, .7);
        motif(t + 2.4, .8);
        // then everything at once
        var T = t + 4.2;
        braam(T, 1); boom(T, .8);
        pulse(T, 4, 1); motif(T + BEAT * 2, 1); motif(T + BEAT * 10, 1);
        strings(T, 8, [45, 48, 52, 57], 1);
        strings(T + 8, 6, [41, 45, 48, 53, 57], .9);
        braam(T + 8, .7);
        strings(T + 13, 7, [45, 52, 57, 64], .8);
      }
    };
  })();

  /* ---------- reaching the centre: the camera rises, the routes become ripples ---------- */
  function win() {
    won = true;
    var all = runs.concat([path.slice()]);
    say("You reached the centre with " + runs.length + " ghost" + (runs.length === 1 ? "" : "s") + " holding the doors.");
    var score = document.querySelector(".score-toggle"), scoreWasOn = score && score.getAttribute("aria-pressed") === "true";
    if (scoreWasOn) score.click();
    audio.finale();

    var cine = document.createElement("div");
    cine.className = "rt-cine"; cine.setAttribute("role", "dialog"); cine.setAttribute("aria-label", "You reached the centre");
    cine.innerHTML = '<img class="rt-cine-bg" src="../images/dolores-maze.jpg" alt="">' +
      '<canvas class="rt-cine-cv" aria-hidden="true"></canvas>' +
      '<div class="rt-cine-copy"><p class="rt-c1">Every route you walked was still there.</p>' +
      '<p class="rt-c2">Your earlier selves held the doors for the later ones.</p>' +
      '<p class="rt-c3">Layer on layer, until there was a way to the centre.</p>' +
      '<button type="button" class="rt-cine-done">Return to the centre</button></div>' +
      '<p class="rt-cine-skip">Esc to skip</p>';
    document.body.appendChild(cine);
    var cc = cine.querySelector("canvas"), x2 = cc.getContext("2d"), W = 0, H = 0, pr = Math.min(devicePixelRatio || 1, 2);
    function sizeIt() { W = innerWidth; H = innerHeight; cc.width = W * pr; cc.height = H * pr; }
    sizeIt();
    requestAnimationFrame(function () { cine.classList.add("is-on"); });
    var t0 = performance.now(), ripples = [], spawned = false, done = false, raf2 = 0;
    // points along every route, for ripples
    var seeds = [];
    all.forEach(function (p, i) { p.forEach(function (q, j) { if (j % 2 === 0) seeds.push({ q: q, i: i, j: j }); }); });

    function frame2(now) {
      var T = (now - t0) / 1000;
      if (reduce) T = Math.max(T, 6.5);
      x2.setTransform(pr, 0, 0, pr, 0, 0); x2.clearRect(0, 0, W, H);
      var fitS = Math.min(W, H) * .78, cs2 = fitS / N;
      // camera: from the centre cell, rising until the whole maze is in view
      var rise = Math.min(1, T / 3.2), e = 1 - Math.pow(1 - rise, 3), zoom = 3.2 - 2.2 * e;
      x2.save();
      x2.translate(W / 2, H / 2); x2.scale(zoom, zoom); x2.rotate((1 - e) * -.18);
      x2.translate(-fitS / 2, -fitS / 2);
      var wallA = T < 3.8 ? 1 : Math.max(0, 1 - (T - 3.8) / 1.4);
      board(x2, cs2, 1, T, { wallAlpha: wallA, allOpen: true });
      // routes drawn one after another, oldest first, then the one that arrived
      x2.lineCap = "round"; x2.lineJoin = "round";
      var lineA = T < 5 ? 1 : Math.max(0, 1 - (T - 5) / 2.5);
      all.forEach(function (p, i) {
        var startAt = .5 + i * (2.6 / all.length), k = Math.max(0, Math.min(1, (T - startAt) / 1.2));
        if (!k) return;
        var n = Math.max(2, Math.ceil(p.length * k)), pts = p.slice(0, n);
        x2.save(); x2.shadowColor = "rgba(207,220,242,.9)"; x2.shadowBlur = 12;
        x2.strokeStyle = (i === all.length - 1 ? "rgba(255,255,255," : "rgba(207,220,242,") + (.85 * lineA) + ")";
        x2.lineWidth = (i === all.length - 1 ? 3 : 2) / zoom * 1.4;
        trail(x2, pts, 1, cs2); x2.restore();
      });
      x2.restore();
      // the routes become ripples in the puddle
      if (T > 4.6 && !spawned) {
        spawned = true;
        seeds.forEach(function (s, n) { ripples.push({ q: s.q, at: 4.6 + (s.j / 40) * 2.2 + (s.i * .25), last: s.i === all.length - 1 }); });
        for (var r = 0; r < 5; r++) ripples.push({ q: C, at: 5 + r * 1.1, big: true });
      }
      var ox = (W - fitS) / 2, oy = (H - fitS) / 2;
      ripples.forEach(function (rp) {
        var a = T - rp.at; if (a < 0 || a > (rp.big ? 6 : 3.2)) return;
        var life = a / (rp.big ? 6 : 3.2), rad = (rp.big ? fitS * .8 : cs2 * 2.4) * (1 - Math.pow(1 - life, 2));
        x2.beginPath(); x2.ellipse(ox + rp.q[1] * cs2 + cs2 / 2, oy + rp.q[0] * cs2 + cs2 / 2, rad, rad * .62, 0, 0, 7);
        x2.strokeStyle = "rgba(230,238,250," + ((rp.big ? .5 : .32) * (1 - life)) + ")"; x2.lineWidth = rp.big ? 1.6 : 1; x2.stroke();
      });
      cine.style.setProperty("--bg", Math.max(0, Math.min(.6, (T - 4) / 3)).toFixed(3));
      if (T > 6.4) cine.classList.add("c1"); if (T > 8.6) cine.classList.add("c2"); if (T > 10.8) cine.classList.add("c3");
      if (!done) raf2 = requestAnimationFrame(frame2);
    }
    raf2 = requestAnimationFrame(frame2);
    function end() {
      if (done) return; done = true;
      cine.classList.remove("is-on");
      removeEventListener("keydown", onKey, true); removeEventListener("resize", sizeIt);
      setTimeout(function () { cancelAnimationFrame(raf2); cine.remove(); if (scoreWasOn && score.getAttribute("aria-pressed") !== "true") score.click(); }, 900);
      host.classList.add("is-won");
      var again = host.querySelector(".rt-again");
      if (!again) {
        again = document.createElement("button"); again.type = "button"; again.className = "rt-again"; again.textContent = "Walk it again";
        host.querySelector(".rt-side").appendChild(again);
        again.addEventListener("click", function () { host.classList.remove("is-won"); again.remove(); reset(true); kick(); cv.focus({ preventScroll: true }); });
      }
      kick();
      again.focus({ preventScroll: true });
    }
    function onKey(e) { if (e.key === "Escape" || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); end(); } }
    addEventListener("keydown", onKey, true); addEventListener("resize", sizeIt);
    cine.querySelector(".rt-cine-done").addEventListener("click", end);
  }
})();

/* Shared labyrinth: five walls, one winding path from the edge (I) to the centre (V). */
var FordMaze = (function () {
  var roman = ["", "I", "II", "III", "IV", "V"];
  var names = ["", "Reflection", "The Hosts", "The Builds", "The Memories", "The Centre"];
  var walls = [95, 77, 59, 41, 23];          /* wall radii, outside in */
  var lanes = [86, 68, 50, 32];              /* corridors I-IV; V is the centre */
  var gates = [180, 60, 250, 120, 320];      /* opening in each wall (deg, 0 = top, clockwise) */
  function pt(r, d) { var t = d * Math.PI / 180; return [(100 + r * Math.sin(t)).toFixed(2), (100 - r * Math.cos(t)).toFixed(2)]; }
  function cw(a, b) { return ((b - a) % 360 + 360) % 360; }

  /* walls with a gap at each gate */
  var wallD = walls.map(function (r, i) {
    var half = (9 / r) * 180 / Math.PI, s = pt(r, gates[i] + half), e = pt(r, gates[i] - half);
    return "M" + s + " A" + r + " " + r + " 0 1 1 " + e;
  }).join(" ");
  /* a few short spurs so it reads as a maze, not as rings */
  var spurs = [[95, 77, 100], [95, 77, 145], [77, 59, 300], [77, 59, 20], [59, 41, 165], [59, 41, 215], [41, 23, 20], [41, 23, 80]];
  wallD += spurs.map(function (s) { return " M" + pt(s[0], s[2]) + " L" + pt(s[1], s[2]); }).join("");

  /* the one true path, and the length walked by the end of each stage */
  var d = "M" + pt(108, gates[0]), len = 0, ends = [0];
  var prevR = 108;
  for (var i = 0; i < 4; i++) {
    var r = lanes[i], a = gates[i], b = gates[i + 1], sweep = cw(a, b);
    d += " L" + pt(r, a); len += prevR - r;
    d += " A" + r + " " + r + " 0 " + (sweep > 180 ? 1 : 0) + " 1 " + pt(r, b); len += r * sweep * Math.PI / 180;
    ends.push(len); prevR = r;
  }
  d += " L100 100"; len += prevR; ends.push(len);
  /* where each stage's label sits: halfway along its corridor */
  function labelAt(k) { if (k === 5) return ["100", "100"]; return pt(lanes[k - 1], gates[k - 1] + cw(gates[k - 1], gates[k]) / 2); }

  function svg(upTo, opts) {
    opts = opts || {};
    var stage = opts.here || 0;
    var lit = ends[upTo], here = upTo === 5 ? ["100", "100"] : pt(lanes[upTo - 1], gates[upTo]);
    var marks = "";
    for (var k = 1; k <= 5; k++) {
      var p = labelAt(k), cls = "mz-num" + (k <= upTo ? " is-lit" : "") + (k === stage ? " is-here" : "");
      var t = '<text class="' + cls + '" x="' + p[0] + '" y="' + p[1] + '">' + roman[k] + "</text>";
      marks += opts.links ? '<a href="' + opts.links[k] + '" aria-label="' + roman[k] + " " + names[k] + '">' + t + "</a>" : t;
    }
    return '<svg class="mz" viewBox="-6 -6 212 212" aria-hidden="' + (opts.links ? "false" : "true") + '" role="' + (opts.links ? "group" : "presentation") + '">' +
      '<circle class="mz-floor" cx="100" cy="100" r="95"/>' +
      '<path class="mz-walls" d="' + wallD + '"/>' +
      '<path class="mz-path" d="' + d + '" style="--lit:' + lit.toFixed(1) + ";--next:" + ends[Math.min(upTo + 1, 5)].toFixed(1) + ";--all:" + len.toFixed(1) + '"/>' +
      '<circle class="mz-core" cx="100" cy="100" r="7"/>' +
      '<circle class="mz-here" cx="' + here[0] + '" cy="' + here[1] + '" r="4.2"/>' + marks + "</svg>";
  }

  return { svg: svg, ends: ends, len: len, roman: roman, names: names };
})();

// Team Ford · the nested host.
// Without this file the page still works: every build card is listed and every link works.
// With it: layers light up by due date, clicking a layer or a note sounds that note and
// opens its build card, and "Play the eight notes" plays them outermost to innermost.

(function () {
  document.documentElement.classList.add("js");

  // =====================================================================
  // Boot-up intro (home page, first visit per session). A black gate:
  // "Enter the park" (with sound) or "Enter silently". Then the lines
  // decode out of scrambled glyphs, TEAM FORD slams in on a low brass hit,
  // and two lids part like eyes opening onto the site. The music is an
  // original cue in a big cinematic style: riser, driving ostinato, BRAAM.
  // Skip, Esc or a tap on Skip ends it at once.
  // =====================================================================
  (function bootIntro() {
    var root = document.documentElement;
    if (!root.classList.contains("intro-pending")) return;
    try { sessionStorage.setItem("ford-booted", "1"); } catch (e) {}

    var done = 0, today = new Date();
    ["2026-09-11", "2026-09-25", "2026-10-09", "2026-10-23", "2026-11-06", "2026-11-20", "2026-12-04", "2026-12-18"]
      .forEach(function (d) { if (new Date(d + "T00:00:00") <= today) done++; });

    var boot = document.createElement("div");
    boot.className = "boot";
    boot.setAttribute("role", "dialog");
    boot.setAttribute("aria-label", "Intro");
    boot.innerHTML =
      '<div class="boot-lid boot-lid-top"></div><div class="boot-lid boot-lid-bottom"></div>' +
      '<div class="boot-maze" aria-hidden="true">' + FordMaze.svg(5, { intro: true }) + '<div class="boot-bloom"></div></div>' +
      '<div class="boot-flash" aria-hidden="true"></div>' +
      '<div class="boot-gate">' +
      '  <p class="boot-kicker">HNR 241 · Fall 2026</p>' +
      '  <p class="boot-name">Team Ford</p>' +
      '  <button class="boot-enter" type="button"><span>Enter the maze</span></button>' +
      '  <button class="boot-silent" type="button">Enter silently</button>' +
      '  <button class="boot-note boot-score" type="button">Best with sound on</button>' +
      "</div>" +
      '<div class="boot-stage" aria-live="polite">' +
      '  <p class="boot-line boot-line-lead"></p>' +
      '  <div class="boot-readout"></div>' +
      '  <h2 class="boot-title" aria-label="Team Ford"></h2>' +
      '  <p class="boot-caption"></p>' +
      "</div>" +
      '<button class="boot-skip" type="button">Skip</button>';
    document.body.appendChild(boot);
    root.classList.add("waking");
    root.classList.remove("intro-pending");

    var stage = boot.querySelector(".boot-stage");
    var timers = [];
    var finished = false;
    var music = null;
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

    // ---------------------------------------------------------- text effects
    var GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·:#*+";
    function decode(el, text, ms) {
      el.classList.add("is-in");
      var start = performance.now();
      (function frame(now) {
        var p = Math.min((now - start) / ms, 1);
        var solved = Math.floor(p * text.length);
        var out = text.slice(0, solved);
        for (var i = solved; i < text.length; i++) {
          out += text[i] === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        el.textContent = out;
        if (p < 1 && !finished) requestAnimationFrame(frame);
        else el.textContent = text;
      })(start);
    }
    function rise(el, text) {
      el.innerHTML = "";
      text.split("").forEach(function (ch, i) {
        var s = document.createElement("span");
        s.textContent = ch === " " ? " " : ch;
        s.style.setProperty("--d", i * 32 + "ms");
        el.appendChild(s);
      });
      el.classList.add("is-in");
    }
    function slam(el, text) {
      el.innerHTML = "";
      text.split("").forEach(function (ch, i) {
        var s = document.createElement("span");
        s.textContent = ch === " " ? " " : ch;
        s.style.setProperty("--d", Math.abs(i - (text.length - 1) / 2) * 40 + "ms");
        el.appendChild(s);
      });
      el.classList.add("is-in");
    }

    // ---------------------------------------------------------- the cue
    function cue() {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      var ctx = new AC();
      var t0 = ctx.currentTime + 0.05;
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4;
      var master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(comp).connect(ctx.destination);
      var verb = ctx.createConvolver();
      var len = ctx.sampleRate * 4.5, ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (var c = 0; c < 2; c++) {
        var d = ir.getChannelData(c);
        for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
      }
      verb.buffer = ir;
      var wet = ctx.createGain(); wet.gain.value = 0.45;
      verb.connect(wet).connect(master);
      function out(node) { node.connect(master); node.connect(verb); }

      function noise(sec) {
        var b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate);
        var dd = b.getChannelData(0);
        for (var k = 0; k < dd.length; k++) dd[k] = Math.random() * 2 - 1;
        var s = ctx.createBufferSource(); s.buffer = b; return s;
      }

      var HIT = 5.1; // seconds after start: the slam

      // riser: filtered noise sweeping up, swelling
      var rn = noise(HIT + 0.2), bp = ctx.createBiquadFilter(), rg = ctx.createGain();
      bp.type = "bandpass"; bp.Q.value = 1.2;
      bp.frequency.setValueAtTime(180, t0);
      bp.frequency.exponentialRampToValueAtTime(7000, t0 + HIT);
      rg.gain.setValueAtTime(0.0001, t0);
      rg.gain.exponentialRampToValueAtTime(0.22, t0 + HIT - 0.05);
      rg.gain.linearRampToValueAtTime(0, t0 + HIT + 0.05);
      rn.connect(bp).connect(rg); out(rg);
      rn.start(t0); rn.stop(t0 + HIT + 0.2);

      // rising strings: three saws climbing an octave
      [110, 164.81, 220].forEach(function (f) {
        var o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(f, t0);
        o.frequency.exponentialRampToValueAtTime(f * 2, t0 + HIT);
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(300, t0);
        lp.frequency.exponentialRampToValueAtTime(3200, t0 + HIT);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.05, t0 + HIT - 0.1);
        g.gain.linearRampToValueAtTime(0, t0 + HIT + 0.05);
        o.connect(lp).connect(g); out(g);
        o.start(t0); o.stop(t0 + HIT + 0.2);
      });

      // driving ostinato: sixteenth notes on low A, getting louder
      var step = 60 / 132 / 4;
      for (var n = 0, t = t0 + 0.4; t < t0 + HIT - 0.05; n++, t += step) {
        var o2 = ctx.createOscillator(), f2 = ctx.createBiquadFilter(), g2 = ctx.createGain();
        o2.type = "sawtooth";
        o2.frequency.value = n % 4 === 3 ? 82.41 : 55; // A1, with E2 on the off-beat
        f2.type = "lowpass";
        f2.frequency.value = 420 + (t - t0) * 260;
        var v = 0.04 + ((t - t0) / HIT) * 0.16;
        g2.gain.setValueAtTime(0.0001, t);
        g2.gain.exponentialRampToValueAtTime(v, t + 0.01);
        g2.gain.exponentialRampToValueAtTime(0.0001, t + step * 0.9);
        o2.connect(f2).connect(g2); g2.connect(master);
        o2.start(t); o2.stop(t + step);
      }

      // drum hits on the beat for the last stretch
      for (var b2 = 0, tb = t0 + 2.6; tb < t0 + HIT - 0.1; b2++, tb += 60 / 132) {
        var k2 = ctx.createOscillator(), kg = ctx.createGain();
        k2.frequency.setValueAtTime(110, tb);
        k2.frequency.exponentialRampToValueAtTime(42, tb + 0.35);
        kg.gain.setValueAtTime(0.5, tb);
        kg.gain.exponentialRampToValueAtTime(0.0001, tb + 0.5);
        k2.connect(kg); out(kg);
        k2.start(tb); k2.stop(tb + 0.55);
      }

      // the BRAAM: detuned brass-like saws, driven, filter blooming open
      var th = t0 + HIT;
      var shaper = ctx.createWaveShaper(), curve = new Float32Array(1024);
      for (var q = 0; q < 1024; q++) { var xx = q / 512 - 1; curve[q] = Math.tanh(xx * 3.2); }
      shaper.curve = curve;
      var bl = ctx.createBiquadFilter(), bg = ctx.createGain();
      bl.type = "lowpass";
      bl.frequency.setValueAtTime(250, th);
      bl.frequency.exponentialRampToValueAtTime(2400, th + 0.18);
      bl.frequency.exponentialRampToValueAtTime(500, th + 4);
      bg.gain.setValueAtTime(0.0001, th);
      bg.gain.exponentialRampToValueAtTime(0.34, th + 0.06);
      bg.gain.exponentialRampToValueAtTime(0.0001, th + 6);
      shaper.connect(bl).connect(bg); out(bg);
      [55, 82.41, 110, 130.81].forEach(function (f) {
        [-9, 9].forEach(function (cents) {
          var o3 = ctx.createOscillator();
          o3.type = "sawtooth"; o3.frequency.value = f; o3.detune.value = cents;
          var og = ctx.createGain(); og.gain.value = 0.25;
          o3.connect(og).connect(shaper);
          o3.start(th); o3.stop(th + 6.2);
        });
      });
      // sub boom under it
      var sub = ctx.createOscillator(), sg = ctx.createGain();
      sub.frequency.setValueAtTime(62, th);
      sub.frequency.exponentialRampToValueAtTime(30, th + 2.5);
      sg.gain.setValueAtTime(0.7, th);
      sg.gain.exponentialRampToValueAtTime(0.0001, th + 3.5);
      sub.connect(sg).connect(master);
      sub.start(th); sub.stop(th + 3.6);

      return {
        stop: function () {
          master.gain.cancelScheduledValues(ctx.currentTime);
          master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
          master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
          setTimeout(function () { ctx.close(); }, 900);
        },
        close: function () { setTimeout(function () { ctx.close(); }, 7000); }
      };
    }

    // ---------------------------------------------------------- sequence
    function run(withSound) {
      boot.classList.add("is-running");
      if (withSound) music = cue();
      var lead = stage.querySelector(".boot-line-lead");
      var readout = stage.querySelector(".boot-readout");
      var lines = [
        "Host · Team Ford · HNR 241 · Fall 2026",
        "Cognition · 6 hosts responding",
        "Builds loaded · " + done + " of 8",
        "Cornerstone memories · present"
      ];
      later(function () { rise(lead, "Bringing yourself back online."); }, 350);
      lines.forEach(function (text, i) {
        later(function () {
          var p = document.createElement("p");
          p.className = "boot-line";
          readout.appendChild(p);
          decode(p, text, 520);
        }, 1900 + i * 620);
      });
      later(function () { stage.classList.add("is-clearing"); }, 4650);
      later(function () {
        stage.classList.add("is-title");
        boot.classList.add("is-hit");
        slam(stage.querySelector(".boot-title"), "TEAM FORD");
      }, 5100);
      later(open, 6900);
    }

    // ---------------------------------------------------------- three more ways in
    var actx = null;
    function audio() {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!actx) {
        actx = new AC();
        var g = actx.createGain(); g.gain.value = 0.9; g.connect(actx.destination); actx.bus = g;
        music = {
          stop: function () { var t = actx.currentTime; g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.5); setTimeout(function () { actx.close(); }, 700); },
          close: function () { setTimeout(function () { actx.close(); }, 6000); }
        };
      }
      return actx;
    }
    function bell(freq, delay, vol, dur) {
      var c = audio(); if (!c) return;
      var t = c.currentTime + (delay || 0); dur = dur || 2.6;
      var out = c.createGain();
      out.gain.setValueAtTime(0.0001, t);
      out.gain.exponentialRampToValueAtTime(vol || 0.28, t + 0.012);
      out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      out.connect(c.bus);
      [[1, "triangle", 1], [2, "sine", 0.4], [3, "sine", 0.12], [4.01, "sine", 0.05]].forEach(function (p) {
        var o = c.createOscillator(), g = c.createGain();
        o.type = p[1]; o.frequency.value = freq * p[0];
        g.gain.setValueAtTime(p[2], t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur / p[0]);
        o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.1);
      });
    }
    function boom(delay) {
      var c = audio(); if (!c) return;
      var t = c.currentTime + (delay || 0);
      var o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(64, t); o.frequency.exponentialRampToValueAtTime(30, t + 2.4);
      g.gain.setValueAtTime(0.8, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
      o.connect(g).connect(c.bus); o.start(t); o.stop(t + 3.3);
      [146.83, 220, 293.66, 349.23, 440].forEach(function (f) { bell(f, delay, 0.12, 5); });
    }
    function caption(text, at, out) {
      var el = stage.querySelector(".boot-caption");
      later(function () { el.classList.remove("is-in"); }, at - 260);
      later(function () { el.textContent = text; el.classList.add("is-in"); }, at);
      if (out) later(function () { el.classList.remove("is-in"); }, out);
    }
    function finale(at) {
      later(function () {
        stage.classList.add("is-title");
        boot.classList.add("is-hit");
        slam(stage.querySelector(".boot-title"), "TEAM FORD");
      }, at);
      later(open, at + 1800);
    }
    var mzPath = boot.querySelector(".mz-path"), mzSvg = boot.querySelector(".mz");
    var NS = "http://www.w3.org/2000/svg";
    function el(tag, attrs) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); return n; }

    // Enter silently: no sound at all. One spark walks the maze and leaves its light behind.
    function runSilent() {
      boot.classList.add("is-running", "mode-silent");
      var L = mzPath.getTotalLength();
      mzPath.style.strokeDasharray = L + " 4000";
      mzPath.style.strokeDashoffset = L;
      var spark = el("circle", { "class": "boot-spark", r: "3.4", cx: "100", cy: "200" });
      mzSvg.appendChild(spark);
      caption("No sound.", 300);
      caption("Only a path.", 1900);
      caption("Follow it in.", 3400, 4700);
      var DUR = 4600, t0 = null;
      later(function () {
        (function step(now) {
          if (finished) return;
          if (t0 === null) t0 = now;
          var p = Math.min((now - t0) / DUR, 1), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          var pt = mzPath.getPointAtLength(e * L);
          spark.setAttribute("cx", pt.x); spark.setAttribute("cy", pt.y);
          mzPath.style.strokeDashoffset = L * (1 - e);
          if (p < 1) requestAnimationFrame(step);
          else spark.classList.add("is-home");
        })(performance.now());
      }, 250);
      finale(5000);
    }

    // Best with sound on: the eight builds as eight notes, each a drop on the water.
    function runScore() {
      boot.classList.add("is-running", "mode-score");
      var FREQ = [293.66, 349.23, 440.0, 392.0, 349.23, 329.63, 293.66, 220.0];
      var R = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
      var L = mzPath.getTotalLength();
      mzPath.style.strokeDasharray = L + " 4000";
      mzPath.style.strokeDashoffset = L;
      FREQ.forEach(function (f, i) {
        later(function () {
          bell(f, 0, 0.3, 2.8);
          var ring = el("circle", { "class": "boot-ripple", cx: "100", cy: "100", r: "8" });
          mzSvg.appendChild(ring);
          setTimeout(function () { ring.remove(); }, 2200);
          mzPath.style.strokeDashoffset = L * (1 - (i + 1) / 8);
          var c = stage.querySelector(".boot-caption");
          c.innerHTML = '<span class="bc-small">Build</span> ' + R[i];
          c.classList.add("is-in", "is-beat");
          setTimeout(function () { c.classList.remove("is-beat"); }, 120);
        }, 400 + i * 520);
      });
      later(function () { stage.querySelector(".boot-caption").classList.remove("is-in"); }, 4500);
      later(function () { boom(0); var big = el("circle", { "class": "boot-ripple is-big", cx: "100", cy: "100", r: "8" }); mzSvg.appendChild(big); }, 4750);
      finale(4750);
    }

    function open() {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout);
      boot.classList.add("is-opening");
      root.classList.remove("waking");
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("wheel", onScrollIntent, true);
      window.removeEventListener("touchmove", onScrollIntent, true);
      if (music) music.close();
      setTimeout(function () { boot.remove(); }, 1400);
    }

    function skip() {
      if (music) { music.stop(); music = null; }
      open();
    }

    // Skip instantly: any key, click or scroll ends the intro, except
    // choosing on the gate (Enter / Space on its buttons, Tab to move).
    function onKey(e) {
      var onGate = !boot.classList.contains("is-running");
      if (onGate && (e.key === "Tab" || e.key === "Shift")) return;
      if (onGate && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        var a = document.activeElement;
        if (a && boot.contains(a) && a.tagName === "BUTTON" && !a.classList.contains("boot-skip")) a.click();
        else run(true);
        return;
      }
      skip();
    }
    function onScrollIntent() { skip(); }

    boot.querySelector(".boot-enter").addEventListener("click", function () { run(true); });
    boot.querySelector(".boot-silent").addEventListener("click", runSilent);
    boot.querySelector(".boot-score").addEventListener("click", runScore);
    boot.querySelector(".boot-skip").addEventListener("click", skip);
    // a click anywhere that isn't one of the gate's buttons skips
    boot.addEventListener("click", function (e) { if (!e.target.closest("button")) skip(); });
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("wheel", onScrollIntent, { capture: true, passive: true });
    window.addEventListener("touchmove", onScrollIntent, { capture: true, passive: true });
    boot.querySelector(".boot-enter").focus();
  })();

  // =====================================================================
  // Home hero: Dolores at the puddle. Scrolling through the hero reveals
  // the maze on her reflection (--mix 0→1). With WebGL, the water ripples
  // and two droplets send out rings; without it, the two <img> layers
  // cross-fade with CSS. Ported from the team's Dolores scroll animation.
  // =====================================================================
  (function doloresHero() {
    var hero = document.querySelector(".hero");
    var canvas = hero && hero.querySelector(".hero-gl");
    if (!hero || !canvas) return;

    var imgA = hero.querySelector(".hero-img-base");
    var imgB = hero.querySelector(".hero-img-maze");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var target = 0;
    var smooth = 0;

    function ease(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function onScroll() {
      var r = hero.getBoundingClientRect();
      var span = hero.offsetHeight - window.innerHeight;
      var raw = span > 0 ? Math.min(Math.max(-r.top / span, 0), 1) : 0;
      var t = Math.min(Math.max((raw - 0.05) / 0.8, 0), 1);
      target = ease(t);
      hero.style.setProperty("--progress", raw.toFixed(4));
      if (!glReady) hero.style.setProperty("--mix", target.toFixed(4));
    }

    var glReady = false;
    window.addEventListener("scroll", function () { requestAnimationFrame(onScroll); }, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();

    if (reduce) return; // keep the calm CSS cross-fade

    var gl = canvas.getContext("webgl", { alpha: false, antialias: false });
    if (!gl) return;

    var VERT =
      "attribute vec2 a_position; varying vec2 v_uv;" +
      "void main(){ v_uv = a_position * 0.5 + 0.5; v_uv.y = 1.0 - v_uv.y; gl_Position = vec4(a_position, 0.0, 1.0); }";

    // Effects are placed in IMAGE coordinates (0–1 across the photo), so the
    // puddle, face and droplets stay put whatever the screen shape.
    var FRAG = [
      "precision highp float;",
      "uniform sampler2D u_a; uniform sampler2D u_b;",
      "uniform float u_time; uniform float u_mix;",
      "uniform vec2 u_res; uniform vec2 u_img; uniform vec2 u_focus;",
      "varying vec2 v_uv;",
      "const vec2 PUDDLE = vec2(0.66, 0.42); const vec2 PUDDLE_R = vec2(0.30, 0.42);",
      "const vec2 DROP1 = vec2(0.855, 0.345); const vec2 DROP2 = vec2(0.90, 0.62);",
      "vec2 rings(vec2 uv, vec2 c, vec2 squash, float speed, float period, float phase, float maxR, float w, float amp) {",
      "  vec2 d = (uv - c) / squash; float dist = length(d); vec2 dir = dist > 0.001 ? normalize(d) : vec2(0.0);",
      "  float s = 0.0;",
      "  for (int k = 0; k < 3; k++) {",
      "    float r = mod(u_time * speed + phase + float(k) * period / 3.0, period) / period;",
      "    float fade = (1.0 - r) * (1.0 - r);",
      "    s += exp(-pow((dist - r * maxR) / w, 2.0)) * fade;",
      "  }",
      "  return dir * s * amp;",
      "}",
      "void main() {",
      "  float ca = u_res.x / u_res.y; float ia = u_img.x / u_img.y;",
      "  vec2 scale = ca > ia ? vec2(1.0, ia / ca) : vec2(ca / ia, 1.0);",
      "  vec2 center = clamp(u_focus, scale * 0.5, 1.0 - scale * 0.5);",
      "  vec2 uv = (v_uv - 0.5) * scale + center;",
      "  vec2 base = uv; float t = u_time;",
      // gentle swell across the puddle
      "  vec2 pd = (base - PUDDLE) / PUDDLE_R; float pdist = length(pd);",
      "  float pmask = smoothstep(1.0, 0.3, pdist);",
      "  if (pmask > 0.0) {",
      "    float wave = (sin(pdist * 28.0 - t * 1.8) * 0.0028 + sin(pdist * 52.0 - t * 2.6 + 1.2) * 0.0016 + sin(pdist * 80.0 - t * 3.9 + 2.5) * 0.0009) * pmask;",
      "    vec2 dir = pdist > 0.001 ? normalize(pd) : vec2(0.0);",
      "    dir += vec2(sin(t * 0.7) * 0.08, cos(t * 0.5) * 0.05) * pmask;",
      "    uv += dir * wave;",
      "  }",
      // droplet one: wobble always, rings grow stronger as the maze appears
      "  vec2 dd = (base - DROP1) / vec2(1.0, 1.6);",
      "  float dm = smoothstep(0.038, 0.008, length(dd));",
      "  uv += vec2(sin(t * 1.1 + 0.3) * 0.0018, sin(t * 0.8 + 1.7) * 0.0022) * dm;",
      "  uv += rings(base, DROP1, vec2(1.0, 1.6), 0.55, 3.0, 0.0, 0.18, 0.012, 0.0025 * (0.35 + 0.65 * smoothstep(0.5, 1.0, u_mix)));",
      // droplet two: always on, subtle, out of phase
      "  vec2 dd2 = (base - DROP2) / vec2(1.0, 1.4);",
      "  float dm2 = smoothstep(0.032, 0.006, length(dd2));",
      "  uv += vec2(sin(t * 0.9 + 1.8) * 0.0014, sin(t * 1.2 + 0.6) * 0.0016) * dm2;",
      "  uv += rings(base, DROP2, vec2(1.0, 1.4), 0.45, 3.2, 0.5, 0.12, 0.010, 0.0018);",
      "  vec4 a = texture2D(u_a, uv); vec4 b = texture2D(u_b, uv);",
      "  gl_FragColor = mix(a, b, u_mix);",
      "}"
    ].join("\n");

    function shader(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    }
    var vs = shader(gl.VERTEX_SHADER, VERT);
    var fs = shader(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    var pos = gl.getAttribLocation(prog, "a_position");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

    var U = {};
    ["u_a", "u_b", "u_time", "u_mix", "u_res", "u_img", "u_focus"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

    function texture(img, unit) {
      var tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }

    function loaded(img) {
      return img.complete && img.naturalWidth ? Promise.resolve() : new Promise(function (res) { img.addEventListener("load", res, { once: true }); });
    }

    var visible = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(hero);
    }

    Promise.all([loaded(imgA), loaded(imgB)]).then(function () {
      texture(imgA, 0);
      texture(imgB, 1);
      gl.uniform1i(U.u_a, 0);
      gl.uniform1i(U.u_b, 1);
      gl.uniform2f(U.u_img, imgA.naturalWidth, imgA.naturalHeight);
      glReady = true;
      hero.classList.add("gl-on");

      function frame(now) {
        requestAnimationFrame(frame);
        if (!visible || document.hidden) return;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var w = Math.round(canvas.clientWidth * dpr);
        var h = Math.round(canvas.clientHeight * dpr);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          gl.viewport(0, 0, w, h);
        }
        smooth += (target - smooth) * 0.06;
        hero.style.setProperty("--mix", smooth.toFixed(4));
        var narrow = canvas.clientWidth < 896;
        gl.uniform1f(U.u_time, now * 0.001);
        gl.uniform1f(U.u_mix, smooth);
        gl.uniform2f(U.u_res, w, h);
        gl.uniform2f(U.u_focus, narrow ? 0.66 : 0.62, narrow ? 0.40 : 0.42);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      requestAnimationFrame(frame);
    });
  })();

  // ---- pie slices sweep in, and sections rise in, as they scroll into view
  var reveals = Array.prototype.slice.call(document.querySelectorAll(".section-head, .feature, .host-stage, .pie-legend, .page-head .wrap, .narrative-head, .host-card, .journal-shelf, .bibliography li, .entry, .ed-reveal, .roll li"));
  var pie = document.querySelector(".pie");
  if ("IntersectionObserver" in window) {
    reveals.forEach(function (el) { el.classList.add("reveal"); });
    if (pie) pie.classList.add("is-armed");
    var io = new IntersectionObserver(function (items) {
      items.forEach(function (it) {
        if (!it.isIntersecting) return;
        it.target.classList.add("is-in");
        io.unobserve(it.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    reveals.concat(pie ? [pie] : []).forEach(function (el) { io.observe(el); });
  }

  // =====================================================================
  // Full-screen reader for individual builds on member pages.
  // Tapping "Read Build N" opens the essay over the whole screen instead
  // of inside the narrow list. Without this script the <details> still
  // opens inline, so nothing is lost.
  // =====================================================================
  (function buildReader() {
    var essays = Array.prototype.slice.call(document.querySelectorAll("details.essay"));
    if (!essays.length || typeof HTMLDialogElement === "undefined") return;

    var who = (document.querySelector(".page-head h1") || {}).textContent || "";
    var dialog = document.createElement("dialog");
    dialog.className = "reader";
    dialog.setAttribute("aria-labelledby", "reader-title");
    dialog.innerHTML =
      '<div class="reader-bar">' +
      '  <p class="label reader-meta"></p>' +
      '  <button class="reader-close" type="button" aria-label="Close">&times;</button>' +
      "</div>" +
      '<article class="reader-page">' +
      '  <header class="reader-head"><h1 id="reader-title"></h1><p class="reader-sub"></p></header>' +
      '  <div class="prose reader-body"></div>' +
      '  <nav class="reader-nav" aria-label="Other builds">' +
      '    <button class="reader-prev" type="button"></button>' +
      '    <button class="reader-next" type="button"></button>' +
      "  </nav>" +
      "</article>";
    document.body.appendChild(dialog);
    var rbar = document.createElement("div");
    rbar.className = "read-progress";
    rbar.setAttribute("aria-hidden", "true");
    dialog.querySelector(".reader-bar").appendChild(rbar);
    dialog.addEventListener("scroll", function () {
      var max = dialog.scrollHeight - dialog.clientHeight;
      rbar.style.setProperty("--read", max > 0 ? (dialog.scrollTop / max).toFixed(4) : 0);
    }, { passive: true });

    var meta = dialog.querySelector(".reader-meta");
    var title = dialog.querySelector("#reader-title");
    var sub = dialog.querySelector(".reader-sub");
    var body = dialog.querySelector(".reader-body");
    var prev = dialog.querySelector(".reader-prev");
    var next = dialog.querySelector(".reader-next");
    var current = -1;

    function info(i) {
      var entry = essays[i].closest(".entry");
      return {
        date: (entry.querySelector(".label") || {}).textContent || "",
        title: (entry.querySelector("h3") || {}).textContent || "",
        sub: (entry.querySelector(".entry-title") || {}).textContent || ""
      };
    }

    function show(i) {
      current = i;
      var d = info(i);
      meta.textContent = who + " · " + d.date;
      title.textContent = d.title;
      sub.textContent = d.sub;
      sub.hidden = !d.sub;
      body.innerHTML = essays[i].querySelector(".prose").innerHTML;
      prev.hidden = i === 0;
      next.hidden = i === essays.length - 1;
      if (i > 0) prev.textContent = "← " + info(i - 1).title;
      if (i < essays.length - 1) next.textContent = info(i + 1).title + " →";
      dialog.scrollTop = 0;
    }

    function open(i) {
      show(i);
      if (!dialog.open) {
        dialog.showModal();
        document.documentElement.classList.add("reader-open");
        history.pushState({ reader: true }, "");
      }
      dialog.querySelector(".reader-close").focus();
    }

    function close() {
      if (dialog.open) dialog.close();
    }

    dialog.addEventListener("close", function () {
      document.documentElement.classList.remove("reader-open");
      if (history.state && history.state.reader) history.back();
      var summary = essays[current] && essays[current].querySelector("summary");
      if (summary) summary.focus();
    });

    // phone back gesture / browser back closes the reader
    window.addEventListener("popstate", function () {
      if (dialog.open) dialog.close();
    });

    dialog.querySelector(".reader-close").addEventListener("click", close);
    prev.addEventListener("click", function () { show(current - 1); });
    next.addEventListener("click", function () { show(current + 1); });

    essays.forEach(function (d, i) {
      d.querySelector("summary").addEventListener("click", function (e) {
        e.preventDefault();
        open(i);
      });
    });
  })();

  // =====================================================================
  // The score: an original, generated soundtrack (organ, pulsing
  // arpeggio, ticking clock) in A minor. Off by default; a header button
  // turns it on, and the choice is remembered across pages. Browsers only
  // allow sound after a tap, so on later pages it resumes on first tap.
  // =====================================================================
  (function score() {
    var header = document.querySelector(".site-header .wrap");
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!header || !AC) return;

    var KEY = "ford-score";
    function pref() { try { return localStorage.getItem(KEY) === "on"; } catch (e) { return false; } }
    function save(on) { try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (e) {} }

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "score-toggle";
    btn.setAttribute("aria-pressed", "false");
    btn.innerHTML = '<span class="score-bars" aria-hidden="true"><i></i><i></i><i></i></span><span class="score-label">Score off</span>';
    header.appendChild(btn);
    var label = btn.querySelector(".score-label");

    var ctx = null, master = null, verb = null, timer = null, playing = false;
    var nextTime = 0, step = 0;
    var BPM = 66, BEAT = 60 / BPM;
    // A minor: Am – F – C – G, then Am – F – Dm – E (original progression)
    var CHORDS = [
      [57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62],
      [57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]
    ];
    function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

    function impulse(seconds) {
      var len = Math.floor(ctx.sampleRate * seconds);
      var buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (var c = 0; c < 2; c++) {
        var d = buf.getChannelData(c);
        for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
      }
      return buf;
    }

    function setup() {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0;
      var lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 5200;
      verb = ctx.createConvolver();
      verb.buffer = impulse(5.5);
      var wet = ctx.createGain(); wet.gain.value = 0.55;
      var dry = ctx.createGain(); dry.gain.value = 0.6;
      master.connect(lp);
      lp.connect(dry).connect(ctx.destination);
      lp.connect(verb).connect(wet).connect(ctx.destination);
    }

    // organ voice: drawbar-style harmonics with slow swell
    function organ(midi, t, dur, vol, attack) {
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + attack);
      g.gain.setValueAtTime(vol, t + Math.max(attack, dur - 1.2));
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      g.connect(master);
      [[1, 1], [2, 0.5], [3, 0.22], [4, 0.16], [6, 0.06], [8, 0.04]].forEach(function (h) {
        var o = ctx.createOscillator();
        var hg = ctx.createGain();
        o.type = "sine";
        o.frequency.value = hz(midi) * h[0];
        o.detune.value = (Math.random() - 0.5) * 6;
        hg.gain.value = h[1];
        o.connect(hg).connect(g);
        o.start(t);
        o.stop(t + dur + 0.05);
      });
    }

    function tick(t, vol) {
      var len = Math.floor(ctx.sampleRate * 0.03);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
      var s = ctx.createBufferSource();
      s.buffer = buf;
      var bp = ctx.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.value = 3200; bp.Q.value = 6;
      var g = ctx.createGain(); g.gain.value = vol;
      s.connect(bp).connect(g).connect(master);
      s.start(t);
    }

    // one bar = 4 beats; 8 bars per cycle; layers enter as the cycles build
    function schedule() {
      while (nextTime < ctx.currentTime + 0.6) {
        var bar = Math.floor(step / 8) % 8;
        var cycle = Math.floor(step / 64);
        var sub = step % 8; // eighth notes within the bar
        var chord = CHORDS[bar];
        var t = nextTime;

        if (sub === 0) {
          // sustained chord + low pedal
          organ(chord[0] - 12, t, BEAT * 4.2, 0.05, 1.6);
          chord.forEach(function (m) { organ(m, t, BEAT * 4.2, 0.035, 1.8); });
          if (cycle >= 2) organ(chord[2] + 12, t, BEAT * 4.2, 0.02, 2.2);
        }
        if (sub % 2 === 0) tick(t, 0.05);
        if (cycle >= 1) {
          // pulsing arpeggio, rising through the chord
          var pattern = [0, 1, 2, 1, 0, 1, 2, 3];
          var idx = pattern[sub];
          var note = idx === 3 ? chord[0] + 12 : chord[idx];
          organ(note + 12, t, BEAT * 0.55, cycle >= 3 ? 0.03 : 0.022, 0.03);
        }
        nextTime += BEAT / 2;
        step++;
      }
    }

    function start(fromStep, fade) {
      if (!ctx) setup();
      ctx.resume();
      if (playing) return;
      playing = true;
      nextTime = ctx.currentTime + 0.1;
      step = fromStep || 0;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.9, ctx.currentTime + (fade || 4));
      schedule();
      timer = setInterval(schedule, 120);
      btn.setAttribute("aria-pressed", "true");
      btn.classList.add("is-on");
      label.textContent = "Score on";
    }

    function stop() {
      if (!playing) return;
      playing = false;
      clearInterval(timer);
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5);
      btn.setAttribute("aria-pressed", "false");
      btn.classList.remove("is-on");
      label.textContent = "Score off";
    }

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (playing) { stop(); save(false); } else { start(); save(true); }
    });

    // Carry the score across pages: remember where it was when the page
    // closes, and pick it up at that point (advanced by the time spent
    // loading) on the next page, so the music keeps its place.
    var POS = "ford-score-pos";
    window.addEventListener("pagehide", function () {
      if (!playing) return;
      try { sessionStorage.setItem(POS, JSON.stringify({ step: step, at: Date.now() })); } catch (e) {}
    });
    if (pref()) {
      var from = 0, fade = 4;
      try {
        var p = JSON.parse(sessionStorage.getItem(POS) || "null");
        if (p && Date.now() - p.at < 30 * 60 * 1000) {
          from = p.step + Math.round((Date.now() - p.at) / 1000 / (BEAT / 2));
          fade = 0.8;
        }
      } catch (e) {}
      start(from, fade);
      // Chrome lets this play after a click on the same site; other
      // browsers keep it paused until the first tap or key.
      if (ctx.state !== "running") {
        var wake = function () {
          ctx.resume();
          if (ctx.state === "running" || ctx.state === "interrupted") off();
        };
        var evs = ["pointerdown", "keydown", "touchstart"];
        var off = function () { evs.forEach(function (ev) { window.removeEventListener(ev, wake, true); }); };
        evs.forEach(function (ev) { window.addEventListener(ev, wake, true); });
        ctx.onstatechange = function () { if (ctx.state === "running") off(); };
      }
    }
  })();

  // =====================================================================
  // Dolores dissolves (home page). The reflection photo is rebuilt from
  // thousands of particles. Scrolling shatters it into a drifting cloud,
  // gathers the cloud into the maze, then into TEAM FORD. Each particle
  // keeps its colour from the photo and brightens as it travels.
  // Needs three.js + WebGL; otherwise the section stays hidden.
  // =====================================================================
  (function doloresDissolve() {
    var section = document.querySelector(".dissolve-section");
    var canvas = section && section.querySelector(".dissolve-gl");
    if (!section || !canvas) return;
    // only reserve the scene's space if this device can draw it
    var probe = document.createElement("canvas");
    if (!(probe.getContext("webgl") || probe.getContext("experimental-webgl"))) return;
    section.classList.add("is-ready"); // hold the space now; particles appear when ready

    // three.js (118 KB) is fetched only when the scene is about to arrive
    var THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
    function whenThree(cb) {
      if (window.THREE) return cb();
      var sc = document.createElement("script");
      sc.src = THREE_URL;
      sc.onload = cb;
      document.head.appendChild(sc);
    }
    var started = false;
    var near = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting || started) return;
      started = true;
      near.disconnect();
      whenThree(init);
    }, { rootMargin: "1200px 0px" });
    near.observe(section);

    function init() {
    var T = window.THREE;
    var renderer;
    try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: "high-performance" }); } catch (e) { return; }

    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var small = window.innerWidth < 700;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x090b10, 1);
    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 9);

    var COLS = small ? 150 : 230, ROWS = Math.round(COLS / 1.5);
    var N = COLS * ROWS;
    var W = 6.6, H = W / 1.5;

    // seeded random so everyone sees the same shapes
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

    // ---- shape B: an original concentric maze glyph, as points along its lines
    function mazePoints(n) {
      var segs = [];
      var rings = [0.45, 0.85, 1.25, 1.65, 2.05];
      rings.forEach(function (r, i) {
        var gap = 0.5 / r + 0.15, start = i * 2.3 + 0.6;
        segs.push({ type: "arc", r: r, a0: start + gap, a1: start + Math.PI * 2 - 0.05, len: r * (Math.PI * 2 - gap) });
        if (i < rings.length - 1) {
          for (var k = 0; k < 2 + (i % 2); k++) {
            var a = start + 1.1 + k * 2.4;
            segs.push({ type: "line", a: a, r0: r, r1: rings[i + 1], len: rings[i + 1] - r });
          }
        }
      });
      var total = segs.reduce(function (s, g) { return s + g.len; }, 0);
      var out = new Float32Array(n * 3);
      for (var p = 0; p < n; p++) {
        var pick = rnd() * total, g = segs[0];
        for (var s = 0; s < segs.length; s++) { pick -= segs[s].len; if (pick <= 0) { g = segs[s]; break; } }
        var x, y, j = (rnd() - 0.5) * 0.035;
        if (g.type === "arc") {
          var ang = g.a0 + rnd() * (g.a1 - g.a0);
          x = Math.cos(ang) * (g.r + j); y = Math.sin(ang) * (g.r + j);
        } else {
          var rr = g.r0 + rnd() * (g.r1 - g.r0);
          x = Math.cos(g.a) * rr + j; y = Math.sin(g.a) * rr + j;
        }
        out[p * 3] = x; out[p * 3 + 1] = y; out[p * 3 + 2] = (rnd() - 0.5) * 0.08;
      }
      return out;
    }

    // ---- shape C: TEAM FORD, sampled from text drawn on a canvas
    function textPoints(n) {
      var c = document.createElement("canvas");
      c.width = 1200; c.height = 260;
      var x = c.getContext("2d");
      x.fillStyle = "#fff";
      x.font = "400 190px 'Times New Roman', Times, serif";
      x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText("TEAM FORD", 600, 138);
      var d = x.getImageData(0, 0, c.width, c.height).data;
      var hits = [];
      for (var yy = 0; yy < c.height; yy += 2) for (var xx = 0; xx < c.width; xx += 2) if (d[(yy * c.width + xx) * 4 + 3] > 128) hits.push(xx, yy);
      var out = new Float32Array(n * 3), sc = (small ? 4.6 : 6.4) / c.width;
      for (var p = 0; p < n; p++) {
        var h = ((rnd() * hits.length / 2) | 0) * 2;
        out[p * 3] = (hits[h] - c.width / 2 + rnd() * 2) * sc;
        out[p * 3 + 1] = -(hits[h + 1] - c.height / 2 + rnd() * 2) * sc;
        out[p * 3 + 2] = (rnd() - 0.5) * 0.05;
      }
      return out;
    }

    var img = new Image();
    var heroMaze = document.querySelector(".hero-img-maze");
    img.src = (heroMaze && heroMaze.currentSrc) || "images/dolores-maze.jpg";
    img.decode().then(build).catch(function () {});

    var uniforms, points;

    function build() {
      // shape A: the photo, one particle per sampled pixel
      var c = document.createElement("canvas");
      c.width = COLS; c.height = ROWS;
      var x = c.getContext("2d");
      x.drawImage(img, 0, 0, COLS, ROWS);
      var px = x.getImageData(0, 0, COLS, ROWS).data;

      var posA = new Float32Array(N * 3), color = new Float32Array(N * 3), rand = new Float32Array(N * 4);
      for (var j = 0; j < ROWS; j++) {
        for (var i = 0; i < COLS; i++) {
          var k = j * COLS + i;
          posA[k * 3] = (i / (COLS - 1) - 0.5) * W;
          posA[k * 3 + 1] = (0.5 - j / (ROWS - 1)) * H;
          posA[k * 3 + 2] = 0;
          // a cool, muted grade to sit in the site's navy palette
          var r = px[k * 4] / 255, g = px[k * 4 + 1] / 255, b = px[k * 4 + 2] / 255;
          var l = r * 0.3 + g * 0.59 + b * 0.11;
          color[k * 3] = l * 0.55 + r * 0.45;
          color[k * 3 + 1] = l * 0.55 + g * 0.45;
          color[k * 3 + 2] = Math.min(1, l * 0.55 + b * 0.45 + 0.04);
          rand[k * 4] = rnd(); rand[k * 4 + 1] = rnd(); rand[k * 4 + 2] = rnd(); rand[k * 4 + 3] = rnd();
        }
      }

      var geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.BufferAttribute(posA, 3));
      geo.setAttribute("posB", new T.BufferAttribute(mazePoints(N), 3));
      geo.setAttribute("posC", new T.BufferAttribute(textPoints(N), 3));
      geo.setAttribute("color", new T.BufferAttribute(color, 3));
      geo.setAttribute("rand", new T.BufferAttribute(rand, 4));

      uniforms = {
        uP: { value: 0 },
        uTime: { value: 0 },
        uSize: { value: 4.3 * renderer.getPixelRatio() },
        uScale: { value: 1 }
      };

      var mat = new T.ShaderMaterial({
        uniforms: uniforms,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: [
          "attribute vec3 posB; attribute vec3 posC; attribute vec4 rand; attribute vec3 color;",
          "uniform float uP; uniform float uTime; uniform float uSize; uniform float uScale;",
          "varying vec3 vColor; varying float vGlow; varying float vAlpha;",
          "float ease(float t){ return t*t*(3.0-2.0*t); }",
          "float seg(float p, float a, float b, float jitter){ return ease(clamp((p - a - jitter) / (b - a), 0.0, 1.0)); }",
          "void main(){",
          "  float j = rand.x * 0.08;",
          // 0 photo | 0.12-0.40 shatter | 0.40-0.58 gather into maze | 0.72-0.92 become TEAM FORD
          "  float shatter = seg(uP, 0.10, 0.38, j);",
          "  float toMaze  = seg(uP, 0.38, 0.58, j);",
          "  float toText  = seg(uP, 0.72, 0.92, j);",
          "  vec3 p = position;",
          "  p = mix(p, posB, toMaze);",
          "  p = mix(p, posC, toText);",
          // the cloud: each particle flies along its own path, peaking between shapes
          "  float cloud = shatter * (1.0 - toMaze) + 0.55 * sin(3.14159 * toText);",
          "  vec3 dir = normalize(vec3(rand.y - 0.5, rand.z - 0.5, rand.w - 0.35) + 0.0001);",
          "  float t = uTime * (0.25 + rand.w * 0.35) + rand.x * 6.2831;",
          "  vec3 swirl = vec3(sin(t + p.y * 0.8), cos(t * 0.9 + p.x * 0.7), sin(t * 0.7 + rand.y * 6.0)) * 0.6;",
          "  p += (dir * (2.2 + rand.x * 3.2) + swirl) * cloud;",
          // shapes breathe gently once formed
          "  p += vec3(sin(uTime * 0.6 + rand.y * 6.28), cos(uTime * 0.5 + rand.z * 6.28), 0.0) * 0.012 * (toMaze + toText);",
          "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
          "  gl_Position = projectionMatrix * mv;",
          "  float glow = max(cloud, max(toMaze * (1.0 - toText) , toText));",
          "  gl_PointSize = uSize * uScale * mix(1.0, 0.55 + rand.z * 0.7, glow) * (9.0 / -mv.z);",
          "  vGlow = glow;",
          "  vColor = mix(color, vec3(0.86, 0.9, 0.97), clamp(glow * 1.1, 0.0, 1.0));",
          "  vAlpha = mix(0.8, 0.85, glow);",
          "}"
        ].join("\n"),
        fragmentShader: [
          "varying vec3 vColor; varying float vGlow; varying float vAlpha;",
          "void main(){",
          "  vec2 c = gl_PointCoord - 0.5; float d = length(c);",
          "  if (d > 0.5) discard;",
          "  float soft = smoothstep(0.5, mix(0.42, 0.05, vGlow), d);",
          "  gl_FragColor = vec4(vColor * mix(0.95, 1.05, vGlow), soft * vAlpha);",
          "}"
        ].join("\n")
      });

      points = new T.Points(geo, mat);
      scene.add(points);
      section.classList.add("is-loaded");
      onScroll();
    }

    // ---- scroll, pointer, render
    var progress = 0, smooth = 0, mx = 0, my = 0, tx = 0, ty = 0;
    function onScroll() {
      var r = section.getBoundingClientRect();
      var span = section.offsetHeight - window.innerHeight;
      progress = span > 0 ? Math.min(Math.max(-r.top / span, 0), 1) : 0;
      section.style.setProperty("--dp", progress.toFixed(3));
    }
    window.addEventListener("scroll", function () { requestAnimationFrame(onScroll); }, { passive: true });
    section.addEventListener("pointermove", function (e) {
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
    });

    var visible = false;
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { rootMargin: "150px" }).observe(section);

    function resize() {
      var w = canvas.clientWidth, h = canvas.clientHeight, pr = renderer.getPixelRatio();
      if (canvas.width !== Math.round(w * pr) || canvas.height !== Math.round(h * pr)) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // fit the photo's width on narrow screens
        var fitZ = (W / 2) / Math.tan((camera.fov * Math.PI / 180) / 2) / camera.aspect * 1.08;
        // on narrow screens crop the photo's sides a little rather than shrinking it to a strip
        camera.position.z = Math.max(9, fitZ * 0.72);
        camera.updateProjectionMatrix();
      }
    }

    var clock = new T.Clock();
    (function frame() {
      requestAnimationFrame(frame);
      if (!visible || !uniforms || document.hidden) return;
      resize();
      smooth += (progress - smooth) * (reduce ? 0.2 : 0.06);
      mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
      uniforms.uP.value = smooth;
      uniforms.uTime.value = reduce ? 0 : clock.getElapsedTime();
      var spin = smooth > 0.45 && smooth < 0.8 ? (smooth - 0.45) * 2.2 : smooth >= 0.8 ? 0.77 * (1 - Math.min((smooth - 0.8) / 0.12, 1)) : 0;
      points.rotation.set(my * 0.12, mx * 0.18, -spin * 0.6);
      renderer.render(scene, camera);
    })();
    }
  })();

  // =====================================================================
  // Reading aids on the Builds page: a thin progress bar and, on wide
  // screens, a sticky table of contents that marks the essay you're in.
  // =====================================================================
  (function readingAids() {
    var essays = document.querySelector(".builds-page .essays");
    if (!essays) return;
    var bar = document.createElement("div");
    bar.className = "read-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    var articles = Array.prototype.slice.call(essays.querySelectorAll("article.narrative[id]"));
    if (articles.length) {
      var toc = document.createElement("nav");
      toc.className = "toc";
      toc.setAttribute("aria-label", "Team builds on this page");
      var html = '<p class="label">On this page</p><ol>';
      articles.forEach(function (a) {
        var label = (a.querySelector(".narrative-head .label") || {}).textContent || "";
        var h = a.querySelector("h2");
        var title = h ? (h.lastChild && h.lastChild.nodeType === 3 ? h.lastChild.textContent : h.textContent) : "";
        html += '<li><a href="#' + a.id + '"><span>' + label.split("·")[0].trim() + "</span>" + title.trim() + "</a></li>";
      });
      toc.innerHTML = html + "</ol>";
      essays.insertBefore(toc, essays.firstChild);
      essays.classList.add("has-toc");

      var links = Array.prototype.slice.call(toc.querySelectorAll("a"));
      if ("IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (!en.isIntersecting) return;
            links.forEach(function (l) { l.classList.toggle("is-current", l.getAttribute("href") === "#" + en.target.id); });
          });
        }, { rootMargin: "-35% 0px -60% 0px" });
        articles.forEach(function (a) { io.observe(a); });
      }
    }

    function update() {
      var r = essays.getBoundingClientRect();
      var total = r.height - window.innerHeight * 0.6;
      var p = total > 0 ? Math.min(Math.max(-r.top / total, 0), 1) : 0;
      bar.style.setProperty("--read", p.toFixed(4));
    }
    window.addEventListener("scroll", function () { requestAnimationFrame(update); }, { passive: true });
    window.addEventListener("resize", update);
    update();
  })();

  // =====================================================================
  // Dormant states: unfinished builds are marked by date so they look
  // intentional. Future builds sleep ("dormant"); past-due ones are
  // "awaiting upload". Text in the cards is left exactly as written.
  // =====================================================================
  (function dormantStates() {
    var DUE = { 1: "2026-09-11", 2: "2026-09-25", 3: "2026-10-09", 4: "2026-10-23", 5: "2026-11-06", 6: "2026-11-20", 7: "2026-12-04", 8: "2026-12-18" };
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    function past(n) { return DUE[n] && new Date(DUE[n] + "T00:00:00") <= today; }
    Array.prototype.forEach.call(document.querySelectorAll(".entry.is-empty[id^='build-']"), function (li) {
      var n = +li.id.replace("build-", "");
      li.classList.add(past(n) ? "is-awaiting" : "is-dormant");
    });
    Array.prototype.forEach.call(document.querySelectorAll(".layer-card"), function (card) {
      if (card.querySelector(".card-empty")) card.classList.add("is-dormant");
    });
    // builds index strip and the "builds completed" count stay correct over time
    var done = 0;
    for (var k = 1; k <= 8; k++) if (past(k)) done++;
    Array.prototype.forEach.call(document.querySelectorAll("[data-due]"), function (el) {
      var due = new Date(el.getAttribute("data-due") + "T00:00:00") <= today;
      el.classList.add(due ? "is-done" : "is-dormant");
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-count="done"]'), function (el) { el.textContent = done; });
  })();

  // =====================================================================
  // Mobile menu: under 40rem the nav folds behind a "Menu" button.
  // Without JavaScript the nav simply wraps, as before.
  // =====================================================================
  (function mobileMenu() {
    var header = document.querySelector(".site-header");
    var nav = header && header.querySelector(".site-nav");
    if (!nav) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "menu-toggle";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "site-menu");
    btn.innerHTML = '<span class="menu-icon" aria-hidden="true"><i></i><i></i></span><span class="menu-label">Menu</span>';
    nav.id = "site-menu";
    header.querySelector(".wrap").insertBefore(btn, nav);
    header.classList.add("has-menu");
    function set(open) {
      header.classList.toggle("menu-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.querySelector(".menu-label").textContent = open ? "Close" : "Menu";
    }
    btn.addEventListener("click", function () { set(!header.classList.contains("menu-open")); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && header.classList.contains("menu-open")) { set(false); btn.focus(); } });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
  })();

  var stage = document.querySelector(".host-stage");
  if (!stage) return;

  var layers = Array.prototype.slice.call(stage.querySelectorAll(".layer"));
  var dots = Array.prototype.slice.call(stage.querySelectorAll(".note-dot"));
  var cards = Array.prototype.slice.call(stage.querySelectorAll(".layer-card"));
  var core = stage.querySelector(".core");
  var DATES = {
    1: "2026-09-11", 2: "2026-09-25", 3: "2026-10-09", 4: "2026-10-23",
    5: "2026-11-06", 6: "2026-11-20", 7: "2026-12-04", 8: "2026-12-18"
  };

  // An original eight-note motif in D minor, falling back to an unresolved low A.
  var FREQS = [293.66, 349.23, 440.0, 392.0, 349.23, 329.63, 293.66, 220.0];

  function byBuild(list, n) {
    return list.filter(function (el) { return el.dataset.build === String(n); });
  }

  // Keep "completed" honest as the semester moves on.
  var today = new Date();
  today.setHours(0, 0, 0, 0);
  Object.keys(DATES).forEach(function (n) {
    var done = new Date(DATES[n] + "T00:00:00") <= today;
    byBuild(layers.concat(dots), n).forEach(function (el) {
      el.classList.toggle("is-done", done);
      el.classList.toggle("is-open", !done);
    });
  });
  if (core && layers.every(function (l) { return l.classList.contains("is-done"); })) {
    core.classList.add("is-awake");
  }

  // ---- sound
  var audio = null;
  function strike(freq) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audio) audio = new AC();
    if (audio.state === "suspended") audio.resume();
    var t = audio.currentTime;
    var out = audio.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.3, t + 0.012);
    out.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    out.connect(audio.destination);
    // piano-ish: fundamental plus quieter overtones that die away first
    [[1, "triangle", 1], [2, "sine", 0.4], [3, "sine", 0.12]].forEach(function (p) {
      var osc = audio.createOscillator();
      var g = audio.createGain();
      osc.type = p[1];
      osc.frequency.value = freq * p[0];
      g.gain.setValueAtTime(p[2], t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2 / p[0]);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 2.3);
    });
  }

  function flash(n) {
    byBuild(layers.concat(dots), n).forEach(function (el) {
      el.classList.add("is-sounding");
      setTimeout(function () { el.classList.remove("is-sounding"); }, 420);
    });
  }

  // ---- selection
  function select(n, withSound) {
    layers.concat(dots, cards).forEach(function (el) {
      el.classList.toggle("is-selected", el.dataset.build === String(n));
    });
    dots.forEach(function (d) { d.setAttribute("aria-pressed", d.dataset.build === String(n) ? "true" : "false"); });
    if (withSound) {
      strike(FREQS[n - 1]);
      flash(n);
    }
  }

  layers.forEach(function (layer) {
    var n = Number(layer.dataset.build);
    layer.addEventListener("click", function () { select(n, true); });
    layer.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        select(n, true);
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        var next = layers[Math.min(n, layers.length - 1)];
        next.focus();
        select(Number(next.dataset.build), true);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        var prev = layers[Math.max(n - 2, 0)];
        prev.focus();
        select(Number(prev.dataset.build), true);
      }
    });
  });

  dots.forEach(function (dot) {
    dot.addEventListener("click", function () { select(Number(dot.dataset.build), true); });
  });

  // Start on the most recent finished layer that has a published team build.
  select(2, false);

  // ---- play all eight
  var button = stage.querySelector(".play-button");
  var playing = false;
  if (button) {
    button.addEventListener("click", function () {
      if (playing) return;
      playing = true;
      button.setAttribute("aria-pressed", "true");
      if (core) core.classList.remove("is-awake");
      var step = 560;
      for (var i = 1; i <= 8; i++) {
        (function (n) {
          setTimeout(function () { select(n, true); }, (n - 1) * step);
        })(i);
      }
      setTimeout(function () {
        if (core) core.classList.add("is-awake");
      }, 8 * step);
      setTimeout(function () {
        var allDone = layers.every(function (l) { return l.classList.contains("is-done"); });
        if (core && !allDone) core.classList.remove("is-awake");
        playing = false;
        button.setAttribute("aria-pressed", "false");
      }, 8 * step + 1600);
    });
  }
})();

// Journal page: a shelf of six books. Clicking a book opens it; each page turn shows the next entry.
// Entries are read from the .journal-data cards in journal/index.html (each .entry-card is one page).
(function () {
  var shelf = document.querySelector(".bookshelf");
  var reader = document.getElementById("jb-reader");
  if (!shelf || !reader) return;

  var leaf = reader.querySelector(".leaf");
  var label = reader.querySelector(".jb-label");
  var count = reader.querySelector(".jb-count");
  var prev = reader.querySelector(".jb-prev");
  var next = reader.querySelector(".jb-next");
  var books = Array.prototype.slice.call(shelf.querySelectorAll(".book"));
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var current = null, pages = [], index = 0, busy = false;

  function pagesFor(id) {
    var sec = document.querySelector('.journal-data [data-book="' + id + '"]');
    if (!sec) return { name: id, pages: [] };
    var name = sec.getAttribute("data-name") || id;
    var cards = Array.prototype.slice.call(sec.querySelectorAll(".entry-card"));
    return { name: name, pages: cards.map(function (c) { return { html: c.innerHTML, empty: c.classList.contains("is-empty") }; }) };
  }

  function show() {
    var p = pages[index];
    leaf.innerHTML = p ? p.html : "";
    if (p && p.empty) leaf.classList.add("leaf-empty"); else leaf.classList.remove("leaf-empty");
    count.textContent = "Page " + (index + 1) + " of " + pages.length;
    prev.disabled = index === 0;
    next.disabled = index === pages.length - 1;
  }

  function turn(delta) {
    var to = index + delta;
    if (busy || to < 0 || to >= pages.length) return;
    var back = delta < 0;
    if (reduce) { index = to; show(); return; }
    busy = true;
    leaf.classList.toggle("is-back", back);
    leaf.classList.add("is-flipping-out");
    setTimeout(function () {
      index = to;
      show();
      leaf.classList.remove("is-flipping-out");
      leaf.classList.add("is-flipping-in");
      setTimeout(function () { leaf.classList.remove("is-flipping-in", "is-back"); busy = false; }, 290);
    }, 280);
  }

  function open(id, focus) {
    var data = pagesFor(id);
    current = id; pages = data.pages; index = 0;
    books.forEach(function (b) { b.setAttribute("aria-expanded", String(b.getAttribute("data-book") === id)); });
    label.textContent = data.name + "’s journal";
    reader.hidden = false;
    show();
    if (focus) reader.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  function close() {
    var b = shelf.querySelector('.book[data-book="' + current + '"]');
    reader.hidden = true;
    books.forEach(function (x) { x.setAttribute("aria-expanded", "false"); });
    current = null;
    if (b) b.focus();
  }

  books.forEach(function (b) {
    b.addEventListener("click", function () { open(b.getAttribute("data-book"), true); });
  });
  prev.addEventListener("click", function () { turn(-1); });
  next.addEventListener("click", function () { turn(1); });
  reader.querySelector(".jb-close").addEventListener("click", close);
  document.addEventListener("keydown", function (e) {
    if (reader.hidden) return;
    if (e.key === "ArrowRight") turn(1);
    else if (e.key === "ArrowLeft") turn(-1);
    else if (e.key === "Escape") close();
  });

  var hash = (location.hash || "").replace("#", "");
  if (hash && books.some(function (b) { return b.getAttribute("data-book") === hash; })) open(hash, false);
})();

/* ===== The maze path (Dec 6): remember which stages a visitor has walked, show depth in the header ===== */
(function mazeDepth() {
  var stage = parseInt(document.body.getAttribute("data-stage") || "0", 10);
  var key = "ford-path", seen = [];
  try { seen = JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) {}
  if (stage && seen.indexOf(stage) < 0) { seen.push(stage); try { localStorage.setItem(key, JSON.stringify(seen)); } catch (e) {} }
  document.querySelectorAll(".site-nav a[data-stage]").forEach(function (a) {
    if (seen.indexOf(parseInt(a.getAttribute("data-stage"), 10)) >= 0) a.classList.add("is-visited");
  });
  var wrap = document.querySelector(".site-header .wrap");
  var centreLink = document.querySelector('.site-nav a[data-stage="5"]');
  if (!wrap || !centreLink) return;
  var roman = ["", "I", "II", "III", "IV", "V"];
  var rings = "";
  for (var i = 1; i <= 4; i++) {
    var r = 26 - i * 5, c = 2 * Math.PI * r, gap = 5;
    var cls = "ring" + (seen.indexOf(i) >= 0 ? " is-visited" : "") + (i === stage ? " is-here" : "");
    rings += '<circle class="' + cls + '" cx="28" cy="28" r="' + r + '" stroke-dasharray="' + (c - gap) + " " + gap + '" transform="rotate(' + (i * 77) + ' 28 28)"/>';
  }
  rings += '<circle class="core' + (seen.indexOf(5) >= 0 ? " is-visited" : "") + '" cx="28" cy="28" r="2.6"/>';
  var a = document.createElement("a");
  a.className = "maze-depth";
  a.href = centreLink.getAttribute("href");
  var label = stage === 5 ? "at the centre" : stage ? "depth " + roman[stage] + " of V" : "off the path";
  a.setAttribute("aria-label", "Path through the maze: " + label + ". " + seen.length + " of 5 stages visited. Go to the centre.");
  a.innerHTML = '<svg viewBox="0 0 56 56" aria-hidden="true">' + rings + '</svg><span class="depth-text">' + label + "</span>";
  var nav = wrap.querySelector(".site-nav");
  wrap.insertBefore(a, nav);
})();

/* ===== Erica's mask: link the legend and the mask parts (Dec 6) ===== */
(function maskLinks() {
  var stage = document.querySelector(".mask-stage");
  if (!stage) return;
  var all = stage.querySelectorAll("[data-m]");
  function on(m) {
    stage.classList.toggle("is-on", !!m);
    all.forEach(function (el) { el.classList.toggle("is-on", el.getAttribute("data-m") === m); });
  }
  all.forEach(function (el) {
    var m = el.getAttribute("data-m");
    el.addEventListener("mouseenter", function () { on(m); });
    el.addEventListener("focus", function () { on(m); });
    el.addEventListener("mouseleave", function () { on(""); });
    el.addEventListener("blur", function () { on(""); });
  });
})();

/* ===== The maze journey (Dec 6): a labyrinth map that shows how deep you are, a gate into the next ring,
   darkness that closes in as you go deeper, and an arrival map at the centre ===== */
(function mazeJourney() {
  var stage = parseInt(document.body.getAttribute("data-stage") || "0", 10);
  if (!stage) return;
  document.documentElement.style.setProperty("--depth", stage);
  document.body.classList.add("is-depth-" + stage);

  var roman = FordMaze.roman, names = FordMaze.names, svg = function (u, o) { o = o || {}; o.here = stage; return FordMaze.svg(u, o); };

  /* 1. the gate at the foot of each page */
  var np = document.querySelector(".next-page a");
  if (np && stage < 5) {
    np.classList.add("mz-gate");
    np.insertAdjacentHTML("afterbegin", '<span class="mz-wrap">' + svg(stage) + "</span>");
    var depthNote = document.createElement("span");
    depthNote.className = "mz-depth";
    depthNote.textContent = "You are at depth " + roman[stage] + " of V";
    np.querySelector(".label").insertAdjacentElement("beforebegin", depthNote);
  }

  /* 2. darkness closes in on the way deeper */
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (np && !reduce) {
    np.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      var r = np.querySelector(".mz-here") || np, b = r.getBoundingClientRect();
      var veil = document.createElement("div");
      veil.className = "mz-veil";
      veil.style.setProperty("--x", (b.left + b.width / 2) + "px");
      veil.style.setProperty("--y", (b.top + b.height / 2) + "px");
      document.body.appendChild(veil);
      np.classList.add("is-going");
      requestAnimationFrame(function () { veil.classList.add("is-on"); });
      setTimeout(function () { location.href = np.href; }, 720);
    });
    window.addEventListener("pageshow", function (e) {
      if (!e.persisted) return;
      var v = document.querySelector(".mz-veil"); if (v) v.remove();
      np.classList.remove("is-going");
    });
  }

  /* 3. the centre: the whole maze, and how much of it you actually walked */
  var map = document.querySelector(".mz-map");
  if (map) {
    var seen = [];
    try { seen = JSON.parse(localStorage.getItem("ford-path") || "[]"); } catch (e) {}
    var links = ["", "../index.html", "../hosts/", "../builds/", "../journal/", "./"];
    map.querySelector(".mz-map-fig").innerHTML = svg(5, { links: links });
    var walked = [1, 2, 3, 4].filter(function (k) { return seen.indexOf(k) >= 0; });
    var missed = [1, 2, 3, 4].filter(function (k) { return seen.indexOf(k) < 0; });
    var note = map.querySelector(".mz-map-note");
    if (!missed.length) {
      note.innerHTML = "You walked every turn of the maze to reach the centre: Reflection, the hosts, the builds and the memories.";
    } else {
      note.innerHTML = "You walked " + walked.length + " of the four turns on the way in. The maze still holds " +
        missed.map(function (k) { return '<a href="' + links[k] + '">' + names[k] + "</a>"; }).join(", ").replace(/, ([^,]*)$/, " and $1") + ".";
    }
  }
})();

/* ===== The centre (Dec 6): a dark room whose walls are written with our own lines; your light reads them ===== */
(function lantern() {
  var box = document.querySelector(".lantern");
  if (!box) return;
  var lines = [
    "If the mask becomes the face, then the feeling of being a self is not hidden underneath social life.",
    "Explaining where a feeling comes from does not remove it.",
    "The activities we do in our ‘free time’ are hardly free.",
    "There is no melody if we merely focus on one note; rather, there must be a sequence before and after.",
    "…is human agency really different from host programming, or are we both running on a social autopilot?",
    "Perhaps human love is also a loop we only feel as freedom.",
    "…we are made out of so many layers, growing in so many shapes…"
  ];
  var text = "";
  for (var i = 0; i < 9; i++) lines.forEach(function (l, j) { text += '<span class="lw lw-' + ((i + j) % 4) + '">' + l + "</span> "; });
  box.querySelectorAll(".lantern-words").forEach(function (el) { el.innerHTML = text; });
  var hero = box.parentElement, x = 0.5, y = 0.45, tx = 0.5, ty = 0.45, user = false, t0 = performance.now();
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function set() { hero.style.setProperty("--lx", (x * 100).toFixed(2) + "%"); hero.style.setProperty("--ly", (y * 100).toFixed(2) + "%"); }
  function move(e) {
    var r = hero.getBoundingClientRect(), p = e.touches ? e.touches[0] : e;
    tx = (p.clientX - r.left) / r.width; ty = (p.clientY - r.top) / r.height; user = true;
    clearTimeout(move.t); move.t = setTimeout(function () { user = false; }, 2600);
  }
  hero.addEventListener("pointermove", move);
  hero.addEventListener("touchmove", move, { passive: true });

  /* flares: the walls ignite on arrival, and a click or tap throws light where you point */
  function flare(fx, fy, max, dur, mark) {
    var s0 = performance.now();
    hero.style.setProperty("--fx", (fx * 100) + "%"); hero.style.setProperty("--fy", (fy * 100) + "%");
    (function f(now) {
      var p = Math.min((now - s0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      hero.style.setProperty("--fr", (e * max).toFixed(1) + "px");
      hero.style.setProperty("--fa", (p < 0.35 ? 1 : 1 - (p - 0.35) / 0.65).toFixed(3));
      if (p < 1) requestAnimationFrame(f); else hero.style.setProperty("--fa", "0");
      if (mark && p > 0.15) found(fx, fy, Math.max(e * max * 0.18, e * 95));
    })(s0);
  }
  hero.addEventListener("click", function (e) {
    if (e.target.closest("a, button")) return;
    var r = hero.getBoundingClientRect();
    flare((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, Math.max(r.width, r.height) * 0.3, 1400, true);
  });

  /* every line your light falls on stays lit; read all seven and the centre wakes */
  var base = box.querySelector(".lantern-words:not(.lantern-lit)");
  var spans = Array.prototype.slice.call(base.querySelectorAll(".lw"));
  var seen = {}, count = hero.querySelector(".lantern-count"), woke = false;
  spans.forEach(function (sp, i) { sp.dataset.line = i % lines.length; });
  function found(fx, fy, rad) {
    var r = hero.getBoundingClientRect(), cx = r.left + fx * r.width, cy = r.top + fy * r.height, hit = false;
    spans.forEach(function (sp) {
      if (sp.classList.contains("is-found")) return;
      var rs = sp.getClientRects();
      for (var k = 0; k < Math.min(rs.length, 1); k++) {
        var b = rs[k], dx = Math.max(b.left - cx, 0, cx - b.right), dy = Math.max(b.top - cy, 0, cy - b.bottom);
        if (dx * dx + dy * dy < rad * rad) { sp.classList.add("is-found"); seen[sp.dataset.line] = 1; hit = true; break; }
      }
    });
    if (!hit) return;
    var n = Object.keys(seen).length;
    if (count && !woke) count.textContent = n < lines.length ? "Lines found · " + n + " of " + lines.length : "";
    if (n >= lines.length && !woke) {
      woke = true;
      hero.classList.add("is-awake");
      if (count) count.textContent = "You have read every wall. Now walk on: this is where they led.";
    }
  }
  var lastScan = 0;
  setTimeout(function () { flare(0.5, 0.42, Math.hypot(hero.offsetWidth, hero.offsetHeight) * 0.6, 2600); }, 350);
  if (reduce) { set(); return; }
  (function tick(now) {
    if (!user) { var s = (now - t0) / 1000; tx = 0.5 + 0.32 * Math.sin(s * 0.23); ty = 0.48 + 0.26 * Math.sin(s * 0.37 + 1.2); }
    x += (tx - x) * 0.08; y += (ty - y) * 0.08; set();
    if (user && now - lastScan > 140) { lastScan = now; found(x, y, Math.min(Math.max(hero.offsetWidth, hero.offsetHeight) * 0.3, 440) * 0.22); }
    requestAnimationFrame(tick);
  })(t0);
})();

/* ---------- Host profiles: portrait behind a porcelain mask, their part lit,
   the eight-build track, reading times, and the six hosts as a ring ---------- */
(function hostProfile() {
  var head = document.querySelector(".host-profile");
  if (!head) return;
  var m = location.pathname.match(/\/(tiham|erica|elijah|amogh|augustus|grace)\//);
  if (!m) return;
  var id = m[1];
  var order = ["tiham", "erica", "elijah", "amogh", "augustus", "grace"];
  var H = {
    tiham: ["Tiham", "brain", "The brain"], erica: ["Erica", "eyes", "The eyes"],
    elijah: ["Elijah", "ears", "The ears"], amogh: ["Amogh", "imp", "The imp at the ear"],
    augustus: ["Augustus", "nose", "The nose"], grace: ["Grace", "mouth", "The mouth"]
  };
  var photo = { tiham: 1, erica: 1, grace: 1, elijah: 1 };
  var me = H[id], wrap = head.querySelector(".wrap");

  function face(part) {
    return '<svg class="hp-mask" viewBox="0 0 220 270" aria-hidden="true" data-part="' + part + '">' +
      '<defs><radialGradient id="hpPorc" cx="40%" cy="32%" r="75%"><stop offset="0" stop-color="#fbfaf7"/><stop offset=".65" stop-color="#d9dbe0"/><stop offset="1" stop-color="#8e96a5"/></radialGradient></defs>' +
      '<g class="p-ears"><path d="M35 112 C14 104 10 150 33 162 C27 148 25 128 35 112Z"/><path d="M185 112 C206 104 210 150 187 162 C193 148 195 128 185 112Z"/></g>' +
      '<path class="p-face" d="M110 30 C166 30 190 76 190 130 C190 190 156 236 110 240 C64 236 30 190 30 130 C30 76 54 30 110 30Z"/>' +
      '<path class="p-brain" d="M110 30 C166 30 190 76 190 100 L30 100 C30 76 54 30 110 30Z"/>' +
      '<g class="p-eyes"><path d="M62 122 Q80 106 98 122 Q80 134 62 122Z"/><path d="M122 122 Q140 106 158 122 Q140 134 122 122Z"/></g>' +
      '<path class="p-nose" d="M110 126 L100 172 L116 172"/>' +
      '<path class="p-mouth" d="M86 195 Q110 207 134 195 Q110 212 86 195Z"/>' +
      '<g class="p-imp"><circle cx="203" cy="80" r="7"/><path d="M198 75 L196 66 L201 73 M208 75 L210 66 L205 73"/><path d="M203 87 L203 100"/></g>' +
      "</svg>";
  }

  /* portrait card */
  var fig = document.createElement("figure");
  fig.className = "hp-portrait" + (photo[id] ? " has-photo" : "");
  fig.innerHTML =
    '<button type="button" class="hp-card" aria-pressed="false" aria-label="Take ' + me[0] + '’s mask off">' +
    '<span class="hp-under">' + (photo[id]
      ? '<img src="../images/headshots/' + id + '.jpg?v=2" alt="' + me[0] + '" loading="eager">'
      : '<span class="hp-void">' + me[0].charAt(0) + '<small>No face behind this one yet</small></span>') + "</span>" +
    face(me[1]) + '<span class="hp-sheen"></span></button>' +
    '<figcaption><span class="label">' + me[2] + '</span><span class="hp-hint">Tap the mask</span></figcaption>';
  var text = document.createElement("div");
  text.className = "hp-text";
  while (wrap.firstChild) text.appendChild(wrap.firstChild);
  wrap.classList.add("hp-grid");
  wrap.appendChild(text); wrap.appendChild(fig);

  var card = fig.querySelector(".hp-card");
  card.addEventListener("click", function () {
    var on = !card.classList.contains("is-off");
    card.classList.toggle("is-off", on);
    card.setAttribute("aria-pressed", on ? "true" : "false");
    fig.querySelector(".hp-hint").textContent = on ? "Put it back on" : "Tap the mask";
  });
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty("--rx", (-y * 14).toFixed(2) + "deg");
      card.style.setProperty("--ry", (x * 16).toFixed(2) + "deg");
      card.style.setProperty("--sx", (50 + x * 80).toFixed(1) + "%");
      card.style.setProperty("--sy", (50 + y * 80).toFixed(1) + "%");
    });
    card.addEventListener("pointerleave", function () { card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg"); });
  }

  /* eight-build track + reading time */
  var words = 0, posted = 0, dots = "";
  for (var n = 1; n <= 8; n++) {
    var e = document.getElementById("build-" + n), st = "ahead", w = 0;
    if (e) {
      var pr = e.querySelector(".essay .prose");
      if (pr) { w = (pr.textContent.match(/\S+/g) || []).length; st = "read"; posted++; words += w;
        var sm = e.querySelector(".essay summary");
        if (sm && !sm.querySelector(".hp-min")) sm.insertAdjacentHTML("beforeend", ' <span class="hp-min">' + Math.max(1, Math.round(w / 230)) + " min</span>");
      } else if (e.querySelector('a[href*="builds/"]')) { st = "team"; posted++; }
    }
    var tip = st === "read" ? w + " words" : st === "team" ? "Team build" : "Still being built";
    dots += '<li data-state="' + st + '"><a href="' + (e ? "#build-" + n : "#builds") + '" title="Build ' + n + " · " + tip + '"><span>' + ["I","II","III","IV","V","VI","VII","VIII"][n - 1] + "</span></a></li>";
  }
  var track = document.createElement("div");
  track.className = "hp-track";
  track.innerHTML = '<p class="label">Eight builds</p><ol>' + dots + "</ol>" +
    '<p class="hp-stats"><span><b data-count="' + posted + '">0</b> of 8 built</span><span><b data-count="' + words + '">0</b> words written</span><span><b data-count="' + Math.round(words / 230) + '">0</b> min to read</span></p>';
  text.appendChild(track);
  var started = false;
  function count() {
    if (started) return; started = true;
    track.querySelectorAll("b[data-count]").forEach(function (b) {
      var to = +b.getAttribute("data-count"), t0 = performance.now();
      (function step(now) {
        var k = Math.min(1, (now - t0) / 1200); k = 1 - Math.pow(1 - k, 3);
        b.textContent = Math.round(to * k).toLocaleString();
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    });
  }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { count(); o.disconnect(); } }).observe(track);
  else count();

  /* the six hosts, one ring */
  var ring = document.createElement("section");
  ring.className = "hp-ring wrap";
  ring.setAttribute("aria-label", "The other hosts");
  ring.innerHTML = '<p class="label">Six plates, one face</p><ul>' + order.map(function (k) {
    var h = H[k];
    return '<li' + (k === id ? ' class="is-me"' : "") + '><a href="../' + k + '/"' + (k === id ? ' aria-current="page"' : "") + ">" +
      '<span class="hp-dot">' + (photo[k] ? '<img src="../images/headshots/' + k + '.jpg?v=2" alt="" loading="lazy">' : "<i>" + h[0].charAt(0) + "</i>") + "</span>" +
      "<b>" + h[0] + "</b><small>" + h[2] + "</small></a></li>";
  }).join("") + "</ul>";
  var nextNav = document.querySelector("main .next-page");
  if (nextNav) nextNav.parentNode.insertBefore(ring, nextNav); else document.querySelector("main").appendChild(ring);
})();

/* ---------- Analysis mode: freeze the park and read a host back to the visitor.
   A small diamond (or the A key) stops all motion, greys the page and opens a
   diagnostic panel. Reveries are sentences quoted word for word from the builds. ---------- */
(function analysisMode() {
  var header = document.querySelector(".site-header");
  var mark = document.querySelector(".wordmark");
  if (!header || !mark) return;
  var root = new URL(".", mark.href).href;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var HOSTS = {
    tiham: ["Tiham", "The brain"], erica: ["Erica", "The eyes"], elijah: ["Elijah", "The ears"],
    amogh: ["Amogh", "The imp at the ear"], augustus: ["Augustus", "The nose"], grace: ["Grace", "The mouth"]
  };
  var ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
  var STAGES = ["Reflection", "The Hosts", "The Builds", "Memories", "The Centre"];
  var m = location.pathname.match(/\/(tiham|erica|elijah|amogh|augustus|grace)\//);
  var me = m ? m[1] : "";

  var trig = document.createElement("button");
  trig.type = "button";
  trig.className = "an-trigger";
  trig.setAttribute("aria-label", "Analysis mode");
  trig.title = "Analysis mode (A)";
  trig.innerHTML = '<span aria-hidden="true"></span>';
  document.body.appendChild(trig);

  var ov = document.createElement("div");
  ov.className = "an";
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-modal", "true");
  ov.setAttribute("aria-label", "Analysis mode");
  ov.hidden = true;
  ov.innerHTML =
    '<div class="an-grid" aria-hidden="true"></div><div class="an-sweep" aria-hidden="true"></div>' +
    '<p class="an-freeze" aria-hidden="true">All motion stopped</p>' +
    '<aside class="an-panel">' +
    '<p class="an-k">Analysis</p><h2 class="an-title"></h2>' +
    '<dl class="an-list"></dl>' +
    '<figure class="an-rev"><figcaption>Reverie</figcaption><blockquote></blockquote><a class="an-src"></a></figure>' +
    '<div class="an-actions"><button type="button" class="an-again">Another reverie</button><button type="button" class="an-resume">Resume</button></div>' +
    "</aside>";
  document.body.appendChild(ov);
  var title = ov.querySelector(".an-title"), list = ov.querySelector(".an-list");
  var quote = ov.querySelector(".an-rev blockquote"), src = ov.querySelector(".an-src");

  function sentences(doc) {
    var out = [];
    for (var n = 1; n <= 8; n++) {
      var pr = doc.querySelector("#build-" + n + " .essay .prose");
      if (!pr) continue;
      pr.querySelectorAll("p").forEach(function (p) {
        if (p.closest(".passage")) return;
        (p.textContent.match(/[^.!?]+[.!?]+[”’"]?/g) || []).forEach(function (s) {
          s = s.trim();
          if (s.length > 70 && s.length < 230 && /^[A-Z“]/.test(s)) out.push({ s: s, n: n });
        });
      });
    }
    return out;
  }
  function words(doc) {
    var w = 0, b = 0;
    for (var n = 1; n <= 8; n++) {
      var pr = doc.querySelector("#build-" + n + " .essay .prose");
      if (pr) { b++; w += (pr.textContent.match(/\S+/g) || []).length; }
    }
    return [b, w];
  }

  var pool = [], cache = null;
  function park() {
    if (cache) return cache;
    cache = Promise.all(Object.keys(HOSTS).map(function (k) {
      if (k === me) return Promise.resolve([k, document]);
      return fetch(root + k + "/").then(function (r) { return r.text(); })
        .then(function (t) { return [k, new DOMParser().parseFromString(t, "text/html")]; })
        .catch(function () { return [k, null]; });
    }));
    return cache;
  }

  var typing = 0;
  function reverie() {
    clearInterval(typing);
    if (!pool.length) { quote.textContent = "No reveries recorded yet."; src.textContent = ""; src.removeAttribute("href"); return; }
    var r = pool[Math.floor(Math.random() * pool.length)];
    src.textContent = "— " + HOSTS[r.k][0] + ", Build " + r.n;
    src.href = root + r.k + "/#build-" + r.n;
    if (reduce) { quote.textContent = r.s; return; }
    var i = 0; quote.textContent = "";
    typing = setInterval(function () {
      i += 2; quote.textContent = r.s.slice(0, i);
      if (i >= r.s.length) clearInterval(typing);
    }, 22);
  }
  function rows(pairs) {
    list.innerHTML = pairs.map(function (p, i) {
      return '<div style="--i:' + i + '"><dt>' + p[0] + "</dt><dd>" + p[1] + "</dd></div>";
    }).join("");
  }

  var last = null;
  function open() {
    if (!ov.hidden || document.querySelector(".boot")) return;
    last = document.activeElement;
    document.body.classList.add("is-analysis");
    ov.hidden = false;
    requestAnimationFrame(function () { ov.classList.add("is-on"); });
    var stage = +(document.body.getAttribute("data-stage") || 1);
    if (me) {
      var meta = {};
      document.querySelectorAll(".member-meta div").forEach(function (d) {
        var t = d.querySelector("dt"), v = d.querySelector("dd");
        if (t && v) meta[t.textContent.trim()] = v.textContent.trim();
      });
      var bw = words(document);
      title.textContent = "Host · " + HOSTS[me][0];
      rows([["Mask part", HOSTS[me][1]], ["Team role", meta["Team role"] || "—"], ["Major", meta["Major"] || "—"],
        ["Favorite host", meta["Favorite host"] || "—"], ["Builds recorded", bw[0] + " of 8"], ["Words", bw[1].toLocaleString()]]);
      pool = sentences(document).map(function (x) { x.k = me; return x; });
      reverie();
    } else {
      var seen = [];
      try { seen = JSON.parse(localStorage.getItem("ford-path") || "[]"); } catch (e) {}
      title.textContent = "Team Ford";
      rows([["Location", "Depth " + ROMAN[stage - 1] + " of V · " + STAGES[stage - 1]], ["Hosts", "Six, one face"],
        ["Builds recorded", "reading…"], ["Words", "reading…"], ["Your path", Math.max(seen.length, 1) + " of 5 depths walked"]]);
      quote.textContent = "Listening…"; src.textContent = "";
      park().then(function (docs) {
        var b = 0, w = 0; pool = [];
        docs.forEach(function (d) {
          if (!d[1]) return;
          var bw = words(d[1]); b += bw[0]; w += bw[1];
          sentences(d[1]).forEach(function (x) { x.k = d[0]; pool.push(x); });
        });
        var dds = list.querySelectorAll("dd");
        dds[2].textContent = b + " individual builds";
        dds[3].textContent = w.toLocaleString();
        if (!ov.hidden) reverie();
      });
    }
    ov.querySelector(".an-resume").focus({ preventScroll: true });
  }
  function close() {
    if (ov.hidden) return;
    clearInterval(typing);
    ov.classList.remove("is-on");
    document.body.classList.remove("is-analysis");
    setTimeout(function () { ov.hidden = true; }, reduce ? 0 : 450);
    if (last && last.focus) last.focus({ preventScroll: true });
  }
  trig.addEventListener("click", open);
  ov.querySelector(".an-resume").addEventListener("click", close);
  ov.querySelector(".an-again").addEventListener("click", reverie);
  ov.addEventListener("click", function (e) { if (e.target === ov || e.target.classList.contains("an-grid")) close(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") return close();
    var t = e.target;
    if (e.metaKey || e.ctrlKey || e.altKey || (t && (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName)))) return;
    if (e.key === "a" || e.key === "A") { ov.hidden ? open() : close(); }
  });
})();

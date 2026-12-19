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
    // TEAM FORD sits on the centre of the maze, with the buttons below it
    (function centreName() {
      var g = boot.querySelector(".boot-gate"), n = g.querySelector(".boot-name");
      function fit() {
        g.style.top = "";
        var gb = g.getBoundingClientRect(), nb = n.getBoundingClientRect();
        g.style.top = "calc(50% + " + Math.round((gb.top + gb.height / 2) - (nb.top + nb.height / 2)) + "px)";
      }
      fit();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
      addEventListener("resize", fit);
    })();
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
    document.body.appendChild(btn); // lives in the bottom-right corner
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
      if (nextTime < ctx.currentTime - 0.05) sync(); // the tab slept: rejoin the clock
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
        last = step;
        step++;
      }
    }

    // The score runs on one clock for the whole visit. Turning it off only
    // mutes it; turning it on (or opening another page) joins the music at
    // the beat it has reached, so the rhythm never restarts or stumbles.
    var EP = "ford-score-epoch", HALF = BEAT / 2, last = -1;
    function epoch(make) {
      var e = 0;
      try { e = +sessionStorage.getItem(EP) || 0; } catch (x) {}
      if (!e && make) { e = Date.now(); try { sessionStorage.setItem(EP, String(e)); } catch (x) {} }
      return e;
    }
    function sync() {
      var e = epoch(true), now = Date.now() / 1000, t0 = e / 1000;
      var s = Math.max(Math.ceil((now - t0 + 0.08) / HALF), last + 1);
      step = s;
      nextTime = ctx.currentTime + (t0 + s * HALF - now);
    }

    function start(fade) {
      if (!ctx) {
        setup();
        ctx.addEventListener("statechange", function () { if (ctx.state === "running" && playing) sync(); });
      }
      ctx.resume();
      if (playing) return;
      playing = true;
      sync();
      // joining mid-bar: bring in the chord that is already sounding
      var sub = step % 8;
      if (sub) {
        var ch = CHORDS[Math.floor(step / 8) % 8], rem = (8 - sub) * HALF + BEAT * 0.2;
        organ(ch[0] - 12, nextTime, rem, 0.05, 0.6);
        ch.forEach(function (m) { organ(m, nextTime, rem, 0.035, 0.7); });
      }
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
      if (playing) { stop(); save(false); } else { start(epoch() ? 1.5 : 4); save(true); }
    });

    // On every page the score picks up the same clock, already in step.
    if (pref()) {
      start(epoch() ? 0.8 : 4);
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
  // the maze symbol now lives inside The Centre link itself
  var label = stage === 5 ? "at the centre" : stage ? "depth " + roman[stage] + " of V" : "off the path";
  var ring = document.createElement("span");
  ring.className = "nav-ring";
  ring.setAttribute("aria-hidden", "true");
  ring.innerHTML = '<svg viewBox="0 0 56 56">' + rings + "</svg>";
  centreLink.insertBefore(ring, centreLink.firstChild);
  centreLink.classList.add("has-ring");
  centreLink.title = "You are " + label + " · " + seen.length + " of 5 stages walked";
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
  var photo = { tiham: 1, erica: 1, grace: 1, elijah: 1, amogh: 1, augustus: 1 };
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
      ? '<img src="../images/headshots/' + id + '.jpg?v=3" alt="' + me[0] + '" loading="eager">'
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
  /* the mask follows the cursor: see masksLook() */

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
      '<span class="hp-dot">' + (photo[k] ? '<img src="../images/headshots/' + k + '.jpg?v=3" alt="" loading="lazy">' : "<i>" + h[0].charAt(0) + "</i>") + "</span>" +
      "<b>" + h[0] + "</b><small>" + h[2] + "</small></a></li>";
  }).join("") + "</ul>";
  var nextNav = document.querySelector("main .next-page");
  if (nextNav) nextNav.parentNode.insertBefore(ring, nextNav); else document.querySelector("main").appendChild(ring);
})();

/* ---------- Below the park: the interrogation room.
   The diamond (or the A key) drops the visitor out of the site into a dark room
   where the six hosts hang as wire masks. Question one; every answer is a
   sentence quoted word for word from that host's own builds. ---------- */
(function belowThePark() {
  var mark = document.querySelector(".wordmark");
  if (!mark) return;
  var root = new URL(".", mark.href).href;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ORDER = ["tiham", "erica", "elijah", "amogh", "augustus", "grace"];
  var H = {
    tiham: ["Tiham", "The brain", "Recorder"], erica: ["Erica", "The eyes", "Designer"],
    elijah: ["Elijah", "The ears", "Moderator"], amogh: ["Amogh", "The imp at the ear", "Devil’s advocate"],
    augustus: ["Augustus", "The nose", "Checker"], grace: ["Grace", "The mouth", "Spokesperson"]
  };
  var QS = ["What do you believe?", "Where did that come from?", "What were you reading?"];

  // Below the park sits at the end of the main menu, with its diamond
  var trig = document.createElement("button");
  trig.type = "button";
  trig.title = "Below the park (A)";
  var navList = document.querySelector(".site-nav ul");
  if (navList) {
    trig.className = "nav-below";
    trig.innerHTML = '<span class="an-dia" aria-hidden="true"></span><span class="nav-below-text">Below the park</span>';
    var li = document.createElement("li"); li.className = "nav-below-li"; li.appendChild(trig); navList.appendChild(li);

  } else {
    trig.className = "an-trigger";
    trig.setAttribute("aria-label", "Go below the park");
    trig.innerHTML = '<span class="an-dia" aria-hidden="true"></span><span class="an-label" aria-hidden="true">Below the park<kbd>A</kbd></span>';
  }
  // once per visit, a whisper that something is down there
  try {
    if (!sessionStorage.getItem("ford-below-hint")) setTimeout(function () {
      if (document.querySelector(".boot") || document.body.classList.contains("is-below")) return;
      sessionStorage.setItem("ford-below-hint", "1");
      trig.classList.add("is-whisper"); trig2 && trig2.classList.add("is-whisper");
      setTimeout(function () { trig.classList.remove("is-whisper"); trig2 && trig2.classList.remove("is-whisper"); }, 5200);
    }, 14000);
  } catch (e) {}
  if (!navList) document.body.appendChild(trig);
  // on wider screens it stands apart at the far right of the header, after the Score
  var hdrWrap = document.querySelector(".site-header .wrap"), trig2 = null;
  if (navList && hdrWrap) {
    trig2 = document.createElement("button");
    trig2.type = "button"; trig2.className = "hdr-below"; trig2.title = "Below the park (A)";
    trig2.innerHTML = '<span class="hdr-below-mark" aria-hidden="true"></span><span class="hdr-below-text">Below the park</span>';
    hdrWrap.appendChild(trig2);
  }

  var room = document.createElement("div");
  room.className = "ir";
  room.setAttribute("role", "dialog");
  room.setAttribute("aria-modal", "true");
  room.setAttribute("aria-label", "Below the park");
  room.hidden = true;
  room.innerHTML =
    '<div class="ir-stage"></div>' +
    '<header class="ir-top"><p class="ir-k">Below the park</p><p class="ir-title">Six hosts. Ask one.</p><p class="ir-sub">Each host answers only in words from their own builds.</p>' +
    '<button type="button" class="ir-back">Return to the park</button></header>' +
    '<div class="ir-tags"></div>' +
    '<section class="ir-talk" aria-live="polite">' +
    '<p class="ir-hint">Choose a host to question.</p>' +
    '<div class="ir-conv" hidden><p class="ir-who"><b></b><span></span></p>' +
    '<p class="ir-q"></p><p class="ir-ctx"></p><div class="ir-a"></div><a class="ir-src"></a>' +
    '<div class="ir-qs">' + QS.map(function (q, i) { return '<button type="button" data-q="' + i + '">' + q + "</button>"; }).join("") +
    '<button type="button" data-q="new">Another build</button></div></div>' +
    '<form class="ir-ask" autocomplete="off"><label class="ir-ask-l" for="ir-ask-in">Or ask in your own words</label>' +
    '<div class="ir-ask-row"><input id="ir-ask-in" type="text" maxlength="160" placeholder="Is there a true self under the mask?">' +
    '<button type="submit">Ask</button></div></form>' +
    "</section>";
  document.body.appendChild(room);
  var stageEl = room.querySelector(".ir-stage"), tagsEl = room.querySelector(".ir-tags");
  var conv = room.querySelector(".ir-conv"), hint = room.querySelector(".ir-hint");
  var whoB = room.querySelector(".ir-who b"), whoS = room.querySelector(".ir-who span");
  var qEl = room.querySelector(".ir-q"), aEl = room.querySelector(".ir-a"), srcEl = room.querySelector(".ir-src"), ctxEl = room.querySelector(".ir-ctx");
  var qBtns = room.querySelectorAll(".ir-qs button");

  tagsEl.innerHTML = ORDER.map(function (k, i) {
    return '<button type="button" data-k="' + k + '" style="--i:' + i + '"><b>' + H[k][0] + "</b><small>" + H[k][1] + "</small></button>";
  }).join("");
  var tags = tagsEl.querySelectorAll("button");

  /* ---- the words ---- */
  var data = null;
  function split(t) {
    return t.split(/(?<=[.!?][”’"]?\)?)\s+(?=[A-Z“"])/).map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length > 55 && s.length < 280 && /^[A-Z“"]/.test(s); });
  }
  function read(doc) {
    var out = [];
    for (var n = 1; n <= 8; n++) {
      var e = doc.querySelector("#build-" + n), pr = e && e.querySelector(".essay .prose");
      if (!pr) continue;
      var paras = [];
      pr.querySelectorAll("p").forEach(function (p) { if (!p.closest(".passage") && !/^\s*AI (was|is|tools?) used\b/i.test(p.textContent)) { var s = split(p.textContent); if (s.length) paras.push(s); } });
      var t = e.querySelector(".entry-title"), ps = pr.querySelector(".passage");
      if (paras.length) out.push({ n: n, title: t ? t.textContent.trim().replace(/^Build\s*\d+\s*[-–—:]\s*/i, "") : "", paras: paras, authors: authors(pr), passage: ps ? passage(ps) : null });
    }
    return out;
  }
  // who a build is reading: names in its citations, e.g. "(Elias 42)", or "Milton shows…"
  var NOT = /^(He|She|They|This|It|Both|The|That|These|Each|One|In|Satan|Yet|Here|Such|When|While)$/;
  function authors(pr) {
    var t = pr.textContent, c = {}, m;
    var a = /\(([A-Z][a-z]+)(?:\s+and\s+[A-Z][a-z]+)?\s+[IVX\d]/g, b = /\b([A-Z][a-z]{2,})\s+(?:writes|argues|explains|describes|suggests|presents|shows|claims|notes|uses|focuses|reveals|demonstrates|examines|locates|cedes|echoes)\b/g;
    while ((m = a.exec(t))) if (!NOT.test(m[1])) c[m[1]] = (c[m[1]] || 0) + 2;
    while ((m = b.exec(t))) if (!NOT.test(m[1])) c[m[1]] = (c[m[1]] || 0) + 1;
    return Object.keys(c).sort(function (x, y) { return c[y] - c[x]; }).slice(0, 2);
  }
  function passage(ps) {
    var lab = ps.querySelector(".label"), body = [];
    ps.querySelectorAll("p").forEach(function (p) { if (p !== lab) body.push(p.textContent.trim()); });
    var txt = body.join(" "), cut = txt.split(/(?<=[.!?][”’"]?)\s+(?=[A-Z“"])/).slice(0, 2).join(" ");
    return { label: lab ? lab.textContent.trim() : "Chosen passage", text: cut.length < txt.length ? cut + " …" : cut };
  }
  function on(b) { return b.authors.length ? "on " + b.authors.join(" and ") : ""; }
  function load() {
    if (data) return data;
    var here = location.pathname.match(/\/(tiham|erica|elijah|amogh|augustus|grace)\//);
    data = Promise.all(ORDER.map(function (k) {
      if (here && here[1] === k) return Promise.resolve(read(document));
      return fetch(root + k + "/").then(function (r) { return r.text(); })
        .then(function (t) { return read(new DOMParser().parseFromString(t, "text/html")); })
        .catch(function () { return []; });
    })).then(function (all) { var o = {}; ORDER.forEach(function (k, i) { o[k] = all[i]; }); return o; });
    return data;
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ---- the conversation ---- */
  var host = "", build = null, typing = 0, words = {};
  // parts: [{label, text}] typed one after another
  function say(parts, source, href, ctx) {
    clearInterval(typing);
    if (typeof parts === "string") parts = [{ text: parts }];
    ctxEl.textContent = ctx || "";
    srcEl.textContent = ""; srcEl.removeAttribute("href");
    aEl.innerHTML = parts.map(function (p) {
      return '<p class="ir-part">' + (p.label ? '<span class="ir-step">' + p.label + "</span>" : "") + '<span class="ir-line"></span></p>';
    }).join("");
    var lines = aEl.querySelectorAll(".ir-line"), steps = aEl.querySelectorAll(".ir-part");
    function done() { if (source) { srcEl.textContent = source; if (href) srcEl.href = href; } }
    if (reduce) { parts.forEach(function (p, k) { lines[k].textContent = p.text; steps[k].classList.add("is-in"); }); done(); return; }
    var k = 0, i = 0; steps[0].classList.add("is-in");
    typing = setInterval(function () {
      i += 2; lines[k].textContent = parts[k].text.slice(0, i);
      if (i >= parts[k].text.length) {
        k++; i = 0;
        if (k >= parts.length) { clearInterval(typing); done(); } else steps[k].classList.add("is-in");
      }
    }, 18);
  }
  function setQs() {
    var has = (words[host] || []).length > 0;
    room.querySelector(".ir-qs").hidden = !has;
    qBtns.forEach(function (b) {
      var q = b.getAttribute("data-q");
      b.disabled = !has || (q !== "0" && !build);
      b.hidden = q === "new" && !build;
    });
  }
  function choose(k) {
    host = k; build = null;
    tags.forEach(function (t) { t.classList.toggle("is-on", t.getAttribute("data-k") === k); });
    hint.hidden = true; conv.hidden = false;
    whoB.textContent = H[k][0];
    whoS.textContent = H[k][1] + " · " + H[k][2];
    qEl.textContent = "";
    var list = words[k] || [], n = list.length, read = {};
    list.forEach(function (b) { b.authors.forEach(function (a) { read[a] = 1; }); });
    var names = Object.keys(read).slice(0, 3);
    var ctx = n ? n + " build" + (n > 1 ? "s" : "") + " on record" + (names.length ? " · reading " + names.join(", ").replace(/, ([^,]*)$/, " and $1") : "") : "No builds on record yet";
    say(n ? "Ask me." : "I have nothing to tell you yet.", "", "", ctx);
    setQs();
    gl && gl.select(ORDER.indexOf(k));
  }
  function ask(q) {
    var list = words[host] || [];
    if (!list.length) return;
    var href = function (b) { return root + host + "/#build-" + b.n; };
    var src = function (b) { return "— " + H[host][0] + ", Build " + b.n + " · read it in full"; };
    var ctx = function (b) { return ["Build " + b.n, b.title, on(b)].filter(Boolean).join(" · "); };
    if (q === "new" || q === "0") {
      if (q === "new" || !build) {
        var others = list.length > 1 && build ? list.filter(function (b) { return b !== build; }) : list;
        build = pick(others);
      }
      qEl.textContent = q === "new" ? "Another build. " + QS[0] : QS[0];
      var last = build.paras[build.paras.length - 1];
      say([{ label: "The question I started with", text: build.paras[0][0] },
           { label: "Where I ended up", text: last[last.length - 1] === build.paras[0][0] ? last[0] : pick(last) }],
          src(build), href(build), ctx(build));
    } else if (q === "1") {
      qEl.textContent = QS[1];
      var all = [].concat.apply([], build.paras);
      var cited = all.filter(function (s) { return /\(\s*[A-Z]?[a-z]*\s*[IVX\d]/.test(s) || /“[^”]{12,}”/.test(s); });
      say([{ label: "The evidence", text: pick(cited.length ? cited : all) }], src(build), href(build), ctx(build));
    } else {
      qEl.textContent = QS[2];
      if (build.passage) say([{ label: build.passage.label, text: build.passage.text }], src(build), href(build), ctx(build));
      else say([{ label: build.authors.length ? "Reading " + build.authors.join(" and ") : "What I was working from", text: (build.paras[0].length > 1 ? build.paras[0].slice(1, 3) : (build.paras[1] || build.paras[0]).slice(0, 2)).join(" ") }], src(build), href(build), ctx(build));
    }
    setQs();
  }
  tags.forEach(function (t) { t.addEventListener("click", function () { choose(t.getAttribute("data-k")); }); });
  qBtns.forEach(function (b) { b.addEventListener("click", function () { ask(b.getAttribute("data-q")); }); });

  /* ---- questions in the visitor's own words ----
     No AI writes anything here. The room looks for the sentences in the
     hosts' own builds that come closest to the question and lets them
     answer with those, each with a link to the build it came from. */
  var STOP = ("a an and are as at be been but by can could did do does for from had has have how i if in into is it its me my "
    + "no not of on or our so than that the their them then there these they this to too was we were what when where which "
    + "who whom why will with would you your about just more most some such any all only own same other into over also "
    + "really think tell say said one ones us very much many way ever").split(" ");
  var SYN = { real: "authent", true: "authent", genuine: "authent", authentic: "authent", authenticity: "authent",
    masks: "mask", masked: "mask", masking: "mask", face: "mask", faces: "mask",
    free: "free", freedom: "free", liberty: "free", choice: "choos", choose: "choos", chose: "choos", choices: "choos",
    self: "self", selves: "self", identity: "self", identities: "self", who: "self",
    conscious: "consc", consciousness: "consc", aware: "consc", awareness: "consc", mind: "consc",
    memory: "memor", memories: "memor", remember: "memor", past: "memor",
    court: "court", courtier: "court", courtiers: "court", host: "host", hosts: "host", westworld: "host", android: "host" };
  function terms(t) {
    var out = [];
    (t.toLowerCase().replace(/[’']s\b/g, "").match(/[a-z]+/g) || []).forEach(function (w) {
      if (STOP.indexOf(w) > -1 || w.length < 3 && !SYN[w]) return;
      var k = SYN[w] || (w.length > 6 ? w.slice(0, 6) : w.replace(/(es|s)$/, ""));
      if (out.indexOf(k) < 0) out.push(k);
    });
    return out;
  }
  var bank = null;
  function makeBank() {
    var rows = [], df = {};
    ORDER.forEach(function (k) {
      (words[k] || []).forEach(function (b) {
        b.paras.forEach(function (ps, pi) {
          ps.forEach(function (t, si) {
            var tm = terms(t);
            tm.forEach(function (x) { df[x] = (df[x] || 0) + 1; });
            rows.push({ k: k, b: b, pi: pi, si: si, t: t, tm: tm });
          });
        });
      });
    });
    return { rows: rows, df: df, n: rows.length || 1 };
  }
  function best(q, only) {
    if (!bank) bank = makeBank();
    var qt = terms(q), top = {};
    if (!qt.length) return [];
    bank.rows.forEach(function (r) {
      if (only && r.k !== only) return;
      var sc = 0, hit = 0;
      qt.forEach(function (x) { if (r.tm.indexOf(x) > -1) { sc += Math.log(1 + bank.n / bank.df[x]); hit++; } });
      if (!hit) return;
      sc *= 1 + 0.5 * (hit - 1);
      if (/[“"]/.test(r.t)) sc *= 1.05;
      if (!top[r.k] || top[r.k].sc < sc) top[r.k] = { sc: sc, r: r };
    });
    return Object.keys(top).map(function (k) { return top[k]; }).sort(function (a, b) { return b.sc - a.sc; });
  }
  var askForm = room.querySelector(".ir-ask"), askIn = room.querySelector(".ir-ask input");
  askForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = askIn.value.trim();
    if (!q) { askIn.focus(); return; }
    hint.hidden = true; conv.hidden = false;
    qEl.textContent = "“" + q + "”";
    var only = host && (words[host] || []).length ? host : "";
    var hits = best(q, only);
    if (!hits.length) {
      if (!only) { whoB.textContent = "The room"; whoS.textContent = "Six hosts listening"; }
      say((only ? "I never wrote about that." : "None of us wrote about that.") + " Try the mask, the self, freedom, memory or the court.", "", "",
        "Only the hosts’ own words can answer here");
      return;
    }
    var link = function (h) { return root + h.r.k + "/#build-" + h.r.b.n; };
    if (only) {
      var h = hits[0], nx = h.r.b.paras[h.r.pi][h.r.si + 1];
      build = h.r.b;
      say([{ label: "Closest to your question", text: h.r.t }].concat(nx ? [{ label: "And then", text: nx }] : []),
        "— " + H[host][0] + ", Build " + h.r.b.n + " · read it in full", link(h),
        ["Build " + h.r.b.n, h.r.b.title, on(h.r.b)].filter(Boolean).join(" · "));
      setQs();
    } else {
      // no host chosen: the masks that wrote closest to it answer, one after another
      var few = hits.slice(0, 3);
      whoB.textContent = "The room";
      whoS.textContent = few.length > 1 ? few.length + " hosts answer" : H[few[0].r.k][0] + " answers";
      say(few.map(function (h) { return { label: H[h.r.k][0] + " · Build " + h.r.b.n, text: h.r.t }; }),
        "— Closest answer: " + H[few[0].r.k][0] + ", Build " + few[0].r.b.n + " · read it in full", link(few[0]),
        "Found in the hosts’ own builds, closest first");
      room.querySelector(".ir-qs").hidden = true;
      if (host) { host = ""; tags.forEach(function (t) { t.classList.remove("is-on"); }); }
      gl && gl.select(ORDER.indexOf(few[0].r.k));
    }
  });

  /* ---- the room (three.js, loaded only when someone goes below) ---- */
  var gl = null, glP = null;
  function face(PI, phi, theta) {
    var x = -Math.cos(phi) * Math.sin(theta), y = Math.cos(theta), z = Math.sin(phi) * Math.sin(theta);
    x *= 0.8; y *= 1.08; z *= 0.62;
    if (y < 0) { var t = Math.pow(-y / 1.08, 1.6); x *= 1 - 0.42 * t; z *= 1 - 0.12 * t; }
    var f = Math.max(z, 0), g = function (d, s) { return Math.exp(-(d * d) / (2 * s * s)); };
    z += 0.06 * g(y - 0.2, 0.07) * f * 2.2;
    [-0.3, 0.3].forEach(function (ex) { z -= 0.11 * g(Math.hypot(x - ex, (y - 0.1) * 1.3), 0.12) * f * 2; });
    [-0.36, 0.36].forEach(function (cx) { z += 0.05 * g(Math.hypot(x - cx, y + 0.12), 0.12) * f * 2; });
    z += 0.04 * g(y + 0.5 - 1.1 * x * x, 0.05) * g(x, 0.16) * f * 2;
    return [x, y, z];
  }
  function hole(u, v) {
    var e = function (cx, cy) { var a = (u - cx) / 0.058, b = (v - cy) / 0.024; return a * a + b * b < 1; };
    var mv = 0.66 - 2.2 * (u - 0.5) * (u - 0.5);
    return e(0.385, 0.465) || e(0.615, 0.465) || (Math.abs(u - 0.5) < 0.066 && Math.abs(v - mv) < 0.0075);
  }
  function buildRoom(THREE) {
    var PI = Math.PI;
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    stageEl.appendChild(renderer.domElement);
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60);

    // one wire face, shared by all six
    var pos = [], NU = 16, NV = 30, A = [0.05 * PI, 0.95 * PI], B = [0.1 * PI, 0.93 * PI];
    function seg(u0, v0, u1, v1) {
      if (hole((u0 + u1) / 2 / PI, (v0 + v1) / 2 / PI)) return;
      var p = face(PI, u0, v0), q = face(PI, u1, v1); pos.push(p[0], p[1], p[2], q[0], q[1], q[2]);
    }
    for (var j = 0; j <= NV; j++) for (var i = 0; i < NU * 3; i++) {
      var th = B[0] + (B[1] - B[0]) * j / NV, s = (A[1] - A[0]) / (NU * 3);
      seg(A[0] + s * i, th, A[0] + s * (i + 1), th);
    }
    for (var i2 = 0; i2 <= NU; i2++) for (var j2 = 0; j2 < NV * 3; j2++) {
      var ph = A[0] + (A[1] - A[0]) * i2 / NU, t = (B[1] - B[0]) / (NV * 3);
      seg(ph, B[0] + t * j2, ph, B[0] + t * (j2 + 1));
    }
    // bright outlines: two almond eyes and a soft smile, traced twice for weight
    function loop(fn, n) { for (var k = 0; k < n; k++) { var a = fn(k / n), b = fn((k + 1) / n); var p = face(PI, a[0] * PI, a[1] * PI), q = face(PI, b[0] * PI, b[1] * PI); for (var w = 0; w < 2; w++) pos.push(p[0], p[1], p[2] + 0.004 * w, q[0], q[1], q[2] + 0.004 * w); } }
    [0.385, 0.615].forEach(function (cx) {
      loop(function (t) { var a = t * 2 * PI; return [cx + 0.058 * Math.cos(a), 0.465 + 0.024 * Math.sin(a) * (1 - 0.25 * Math.cos(a))]; }, 40);
    });
    loop(function (t) { var u = 0.434 + 0.132 * t; return [u, 0.66 - 2.2 * (u - 0.5) * (u - 0.5)]; }, 24);
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    var total = pos.length / 3;

    /* each host's own part, traced in brighter wire on top of the face */
    function P(u, v, dz) { var p = face(PI, u * PI, v * PI); return [p[0], p[1], p[2] + (dz || 0)]; }
    function poly(pts, out) { for (var k = 0; k < pts.length - 1; k++) out.push(pts[k][0], pts[k][1], pts[k][2], pts[k + 1][0], pts[k + 1][1], pts[k + 1][2]); }
    function curve(n, fn, out) { var pts = []; for (var k = 0; k <= n; k++) pts.push(fn(k / n)); poly(pts, out); }
    function zc(y) { return face(PI, PI / 2, Math.acos(Math.max(-1, Math.min(1, y / 1.08))))[2]; }
    var FEAT = {
      tiham: function (o) { // the brain: folds across the forehead and a centre fissure
        for (var k = 0; k < 5; k++) curve(48, function (t) { return P(0.27 + 0.46 * t, 0.15 + k * 0.034 + 0.011 * Math.sin(t * 38 + k * 1.7), 0.012); }, o);
        curve(20, function (t) { return P(0.5 + 0.004 * Math.sin(t * 20), 0.11 + 0.21 * t, 0.016); }, o);
      },
      erica: function (o) { // the eyes: rings widening out from each eye
        [0.385, 0.615].forEach(function (cx) { [1.4, 1.85, 2.35].forEach(function (sc) {
          curve(44, function (t) { var a = t * 2 * PI; return P(cx + 0.058 * sc * Math.cos(a), 0.465 + 0.024 * sc * Math.sin(a) * (1 - 0.25 * Math.cos(a)), 0.012); }, o);
        }); });
      },
      elijah: function (o) { // the ears: a rim and an inner fold on each side
        [-1, 1].forEach(function (s) {
          curve(30, function (t) { var a = -PI / 2 + PI * t; return [s * (0.79 + 0.15 * Math.cos(a)), -0.03 + 0.26 * Math.sin(a) * (Math.sin(a) > 0 ? 1.1 : 1), -0.03 - 0.05 * Math.cos(a)]; }, o);
          curve(20, function (t) { var a = -PI / 2 + PI * t; return [s * (0.8 + 0.08 * Math.cos(a)), -0.02 + 0.15 * Math.sin(a), -0.02]; }, o);
          curve(8, function (t) { return [s * (0.8 + 0.05 * t), -0.29 - 0.03 * Math.sin(t * PI), -0.03]; }, o);
        });
      },
      amogh: function (o) { // the imp: two small horns and mischievous brows
        [-1, 1].forEach(function (s) {
          var tip = [s * 0.42, 1.27, 0.1];
          [[s * 0.12, 1.0, 0.22, s * 0.2, 1.22, 0.18], [s * 0.3, 0.93, 0.16, s * 0.38, 1.08, 0.14]].forEach(function (c) {
            curve(16, function (t) { var a = 1 - t; return [a * a * c[0] + 2 * a * t * c[3] + t * t * tip[0], a * a * c[1] + 2 * a * t * c[4] + t * t * tip[1], a * a * c[2] + 2 * a * t * c[5] + t * t * tip[2]]; }, o);
          });
        });
        poly([P(0.32, 0.41, 0.02), P(0.445, 0.44, 0.02)], o); poly([P(0.68, 0.41, 0.02), P(0.555, 0.44, 0.02)], o);
      },
      augustus: function (o) { // the nose: bridge, ridge and base standing out from the face
        function N(x, y, lift) { return [x, y, zc(y) + lift]; }
        var L = function (y) { return 0.15 * Math.max(0, Math.min(1, (0.12 - y) / 0.36)); };
        [-1, 1].forEach(function (s) { curve(14, function (t) { var y = 0.1 - 0.33 * t; return N(s * (0.03 + 0.06 * t), y, L(y) * 0.8); }, o); });
        curve(14, function (t) { var y = 0.12 - 0.36 * t; return N(0, y, L(y)); }, o);
        poly([N(-0.09, -0.23, 0.1), N(-0.04, -0.27, 0.12), N(0, -0.25, 0.15), N(0.04, -0.27, 0.12), N(0.09, -0.23, 0.1)], o);
      },
      grace: function (o) { // the mouth: full lips with a cupid's bow
        curve(36, function (t) { var u = 0.42 + 0.16 * t, d = u - 0.5; return P(u, 0.651 - 2.2 * d * d + 0.006 * Math.exp(-(d / 0.022) * (d / 0.022)), 0.014); }, o);
        curve(36, function (t) { var u = 0.42 + 0.16 * t, d = u - 0.5; return P(u, 0.668 + 0.016 * (1 - (d / 0.08) * (d / 0.08)) - 2.2 * d * d, 0.014); }, o);
      }
    };
    var SHAPE = { tiham: [1, 1.04], erica: [1.03, 1], elijah: [0.97, 1.02], amogh: [0.93, 1.05], augustus: [1.05, 0.98], grace: [1, 1] };

    var masks = ORDER.map(function (k, i) {
      var g = new THREE.Group(), inner = new THREE.Group();
      inner.scale.set(SHAPE[k][0], SHAPE[k][1], 1);
      var mat = new THREE.LineBasicMaterial({ color: 0xcfdcf2, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
      var lines = new THREE.LineSegments(geo.clone(), mat);
      lines.geometry.setDrawRange(0, 0);
      var fp = []; FEAT[k](fp);
      var fgeo = new THREE.BufferGeometry(); fgeo.setAttribute("position", new THREE.Float32BufferAttribute(fp, 3));
      var fmat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      var feat = new THREE.LineSegments(fgeo, fmat); feat.geometry.setDrawRange(0, 0);
      var hit = new THREE.Mesh(new THREE.CircleGeometry(0.85, 24), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      hit.scale.set(0.95, 1.3, 1); hit.position.z = 0.3; hit.userData.i = i;
      inner.add(lines, feat, hit); g.add(inner);
      scene.add(g);
      return { g: g, mat: mat, lines: lines, feat: feat, fmat: fmat, ftotal: fp.length / 3, hit: hit, born: 0.25 * i, turn: 0, lift: 0 };
    });
    var floor = new THREE.GridHelper(40, 60, 0x1b2a44, 0x111826);
    floor.position.y = -2.2; floor.material.transparent = true; floor.material.opacity = 0.5;
    scene.add(floor);

    var sel = -1, hov = -1, layout = [], mobile = false;
    function place() {
      var w = stageEl.clientWidth, h = stageEl.clientHeight;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = w + "px"; renderer.domElement.style.height = h + "px";
      camera.aspect = w / h;
      mobile = camera.aspect < 0.9;
      camera.position.set(0, mobile ? 0.2 : 0.35, mobile ? 10.5 : 7.4);
      camera.lookAt(0, mobile ? 1.1 : 0.15, 0);
      camera.updateProjectionMatrix();
      layout = ORDER.map(function (k, i) {
        if (mobile) return { x: (i % 3 - 1) * 1.12, y: i < 3 ? 3.05 : 1.4, z: 0, s: 0.46, r: -((i % 3) - 1) * 0.25 };
        var o = i - 2.5, visW = 2 * 7.4 * Math.tan(17.5 * Math.PI / 180) * camera.aspect;
        var sp = Math.min(1.75, (visW * 0.94 - 1.3) / 5), k = sp / 1.75;
        return { x: o * sp, y: 0.9, z: -Math.abs(o) * 0.45 * k, s: Math.min(0.8, sp * 0.5), r: -o * 0.16 };
      });
    }
    new ResizeObserver(place).observe(stageEl); place();

    var ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    function at(e) {
      var r = renderer.domElement.getBoundingClientRect();
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, camera);
      var h = ray.intersectObjects(masks.map(function (m) { return m.hit; }))[0];
      return h ? h.object.userData.i : -1;
    }
    renderer.domElement.addEventListener("pointermove", function (e) { hov = at(e); renderer.domElement.style.cursor = hov >= 0 ? "pointer" : "default"; });
    renderer.domElement.addEventListener("click", function (e) { var i = at(e); if (i >= 0) choose(ORDER[i]); });

    var clock = new THREE.Clock(), raf = 0, running = false, v = new THREE.Vector3();
    function tick() {
      raf = 0; if (!running) return;
      var dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
      masks.forEach(function (m, i) {
        var L = layout[i], on = sel === i, near = on || hov === i;
        var drawn = reduce ? 1 : Math.max(0, Math.min(1, (t - m.born) / 1.6));
        m.lines.geometry.setDrawRange(0, Math.floor(total * drawn / 2) * 2);
        var fd = reduce ? 1 : Math.max(0, Math.min(1, (t - m.born - 1.3) / 0.9));
        m.feat.geometry.setDrawRange(0, Math.floor(m.ftotal * fd / 2) * 2);
        m.lift += ((on ? 1 : 0) - m.lift) * Math.min(1, dt * 5);
        var target = sel < 0 ? (near ? 0.95 : 0.55) : on ? 1 : near ? 0.5 : 0.16;
        m.mat.opacity += (target - m.mat.opacity) * Math.min(1, dt * 6);
        var pulse = reduce ? 0 : 0.12 * Math.sin(t * 2.2 + i);
        m.fmat.opacity = Math.min(1, m.mat.opacity * 1.5 + 0.1 + pulse);
        var sway = reduce ? 0 : Math.sin(t * 0.7 + i * 1.3) * 0.05;
        m.g.position.set(L.x, L.y + m.lift * 0.12 + (reduce ? 0 : Math.sin(t * 0.9 + i) * 0.03), L.z + m.lift * (mobile ? 0.3 : 0.9));
        // look toward the cursor, from where this mask sits on screen
        var lx = 0, ly = 0;
        if (!reduce && FordLook.on && m.sx != null) {
          var sr = stageEl.getBoundingClientRect();
          lx = Math.max(-1, Math.min(1, (FordLook.x - sr.left - m.sx) / (sr.width * 0.5)));
          ly = Math.max(-1, Math.min(1, (FordLook.y - sr.top - m.sy) / (sr.height * 0.5)));
        }
        m.lx = (m.lx || 0) + (lx * 0.55 - (m.lx || 0)) * Math.min(1, dt * 4);
        m.ly = (m.ly || 0) + (ly * 0.35 - (m.ly || 0)) * Math.min(1, dt * 4);
        m.g.rotation.set(m.ly, L.r * (1 - m.lift) + sway * (1 - m.lift) + m.lx, 0);
        m.g.scale.setScalar(L.s * (1 + m.lift * (mobile ? 0.06 : 0.18)));
      });
      renderer.render(scene, camera);
      // labels under each mask
      masks.forEach(function (m, i) {
        v.set(0, 0, 0).applyMatrix4(m.g.matrixWorld).project(camera);
        m.sx = (v.x + 1) / 2 * stageEl.clientWidth; m.sy = (1 - v.y) / 2 * stageEl.clientHeight;
        v.set(0, -1.25, 0).applyMatrix4(m.g.matrixWorld).project(camera);
        tags[i].style.transform = "translate(-50%, 0) translate(" + ((v.x + 1) / 2 * stageEl.clientWidth).toFixed(1) + "px," + ((1 - v.y) / 2 * stageEl.clientHeight).toFixed(1) + "px)";
      });
      raf = requestAnimationFrame(tick);
    }
    return {
      start: function () { running = true; clock = new THREE.Clock(); masks.forEach(function (m) { m.lines.geometry.setDrawRange(0, 0); }); tagsEl.classList.add("is-gl"); if (!raf) raf = requestAnimationFrame(tick); },
      stop: function () { running = false; },
      select: function (i) { sel = i; }
    };
  }

  /* ---- going below, coming back ---- */
  var last = null;
  function open() {
    if (!room.hidden || document.querySelector(".boot")) return;
    last = document.activeElement;
    document.body.classList.add("is-below");
    room.hidden = false;
    host = ""; build = null; conv.hidden = true; hint.hidden = false;
    tags.forEach(function (t) { t.classList.remove("is-on"); });
    setTimeout(function () { room.classList.add("is-on"); }, reduce ? 0 : 500);
    load().then(function (w) { words = w; bank = null; if (host) choose(host); });
    if (!glP) glP = import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js")
      .then(function (THREE) { var c = document.createElement("canvas"); if (!(c.getContext("webgl2") || c.getContext("webgl"))) throw 0; gl = buildRoom(THREE); return gl; })
      .catch(function () { return null; });
    glP.then(function (g) { if (g && !room.hidden) { g.select(-1); g.start(); } });
    room.querySelector(".ir-back").focus({ preventScroll: true });
  }
  function close() {
    if (room.hidden) return;
    clearInterval(typing);
    room.classList.remove("is-on");
    setTimeout(function () { room.hidden = true; gl && gl.stop(); document.body.classList.remove("is-below"); }, reduce ? 0 : 500);
    if (last && last.focus) last.focus({ preventScroll: true });
  }
  // let the home page's Ask box and the gallery walk use the room
  window.FordRoom = {
    open: open, close: close,
    isOpen: function () { return !room.hidden; },
    ready: function () { return load().then(function (w) { words = w; bank = null; return w; }); },
    choose: function (k) { choose(k); },
    // follow-ups ("Where did that come from?") need a first answer to follow
    preset: function (i) { i = String(i); ask(i !== "0" && i !== "new" && !build ? "0" : i); },
    // the closest sentence from each host's own builds, best first (for the home page)
    search: function (q, n) {
      return best(q, "").slice(0, n || 3).map(function (h) {
        return { k: h.r.k, name: H[h.r.k][0], part: H[h.r.k][1], role: H[h.r.k][2], n: h.r.b.n,
          title: h.r.b.title || "", text: h.r.t, href: root + h.r.k + "/#build-" + h.r.b.n };
      });
    },
    ask: function (q) {
      askIn.value = q;
      if (askForm.requestSubmit) askForm.requestSubmit(); else askForm.dispatchEvent(new Event("submit", { cancelable: true }));
    }
  };
  trig.addEventListener("click", open);
  trig2 && trig2.addEventListener("click", open);
  room.querySelector(".ir-back").addEventListener("click", close);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") return close();
    var t = e.target;
    if (e.metaKey || e.ctrlKey || e.altKey || (t && (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName)))) return;
    if ((e.key === "a" || e.key === "A") && room.hidden) open();
  });
})();

/* ===== Masks that watch you (Dec 7, Augustus's idea): every mask turns slightly toward the cursor,
   wherever it is on the page. FordLook holds the last pointer position for the 3D room too. ===== */
var FordLook = { x: 0, y: 0, on: false };
(function masksLook() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var queued = false;
  function apply() {
    queued = false;
    var els = document.querySelectorAll(".hp-card, .mask-fig");
    for (var i = 0; i < els.length; i++) {
      var el = els[i], r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      var x = 0, y = 0;
      if (FordLook.on) {
        x = Math.max(-1, Math.min(1, (FordLook.x - (r.left + r.width / 2)) / (innerWidth * 0.5)));
        y = Math.max(-1, Math.min(1, (FordLook.y - (r.top + r.height / 2)) / (innerHeight * 0.5)));
      }
      var big = el.classList.contains("mask-fig");
      el.style.setProperty("--rx", (-y * (big ? 9 : 14)).toFixed(2) + "deg");
      el.style.setProperty("--ry", (x * (big ? 12 : 18)).toFixed(2) + "deg");
      el.style.setProperty("--sx", (50 + x * 40).toFixed(1) + "%");
      el.style.setProperty("--sy", (50 + y * 40).toFixed(1) + "%");
    }
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(apply); } }
  addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    FordLook.x = e.clientX; FordLook.y = e.clientY; FordLook.on = true; queue();
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", function () { FordLook.on = false; queue(); });
  addEventListener("scroll", queue, { passive: true });
})();

/* ===== Ask the hosts from the home page (Dec 7): the question opens the room below the park,
   already asked. Answers come only from sentences in the hosts' own builds. ===== */
(function homeAsk() {
  var form = document.querySelector(".home-ask");
  if (!form || !window.FordRoom) return;
  var input = form.querySelector("input");
  var out = document.createElement("div");
  out.className = "home-ask-out"; out.setAttribute("aria-live", "polite");
  form.parentNode.insertBefore(out, form.nextSibling);
  var esc = function (t) { var d = document.createElement("div"); d.textContent = t; return d.innerHTML; };
  var asked = "";
  function deeper() {
    FordRoom.open();
    FordRoom.ready().then(function () { setTimeout(function () { FordRoom.ask(asked); }, 350); });
  }
  // Each host wakes in turn and says their line word by word, with one soft note in A minor.
  // A click on the answers (or Esc) lets everyone finish at once.
  var run = 0, actx = null, NOTES = [57, 60, 64, 69, 72, 76];
  function chime(i) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = actx || new AC();
      if (actx.state === "suspended") actx.resume();
      var t = actx.currentTime, f = 440 * Math.pow(2, (NOTES[i % NOTES.length] - 69) / 12);
      [1, 2.01].forEach(function (m, j) {
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = "sine"; o.frequency.value = f * m;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(j ? .012 : .05, t + .02);
        g.gain.exponentialRampToValueAtTime(.0001, t + (j ? .9 : 2.2));
        o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 2.3);
      });
    } catch (e) {}
  }
  function finish(card) {
    var said = card.querySelector(".ha-said");
    said.textContent = said.getAttribute("data-text");
    card.classList.remove("is-asleep", "is-speaking"); card.classList.add("is-done");
  }
  function speak(cards) {
    var me = ++run, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    cards = Array.prototype.slice.call(cards);
    if (still) { cards.forEach(finish); return; }
    function all() { if (me !== run) return; run++; cards.forEach(finish); }
    out.addEventListener("click", function (e) { if (!e.target.closest("a,button")) all(); }, { once: true });
    (function next(i) {
      if (me !== run || i >= cards.length) return;
      var card = cards[i], said = card.querySelector(".ha-said");
      var words = said.getAttribute("data-text").split(/\s+/), w = 0;
      card.classList.remove("is-asleep"); card.classList.add("is-speaking");
      chime(i);
      setTimeout(function tick() {
        if (me !== run) return;
        if (w < words.length) {
          var s = document.createElement("span");
          s.className = "ha-w"; s.textContent = (w ? " " : "") + words[w++];
          said.appendChild(s);
          setTimeout(tick, /[.,;:!?]$/.test(words[w - 1]) ? 230 : 70);
        } else { finish(card); setTimeout(function () { next(i + 1); }, 450); }
      }, 650);
    })(0);
  }
  // answers appear here, in the hosts' own sentences; the room below the park is one step further
  function go(q) {
    q = (q || "").trim();
    if (!q) { input.focus(); return; }
    asked = q;
    out.innerHTML = '<p class="ha-wait">The hosts are listening…</p>';
    FordRoom.ready().then(function () {
      var hits = FordRoom.search(q, 3);
      if (!hits.length) {
        out.innerHTML = '<p class="ha-none">None of us wrote about that. Try the mask, the self, freedom, memory or the court.</p>';
        return;
      }
      out.innerHTML = '<p class="ha-q">“' + esc(q) + '”</p><ol class="ha-list">' + hits.map(function (h, i) {
        return '<li class="ha-card is-asleep" style="--i:' + i + '">' +
          '<span class="ha-face"><img src="images/headshots/' + h.k + '.jpg?v=3" alt="" loading="lazy"></span>' +
          '<div><p class="ha-who"><b>' + esc(h.name) + '</b> <span>' + esc(h.part) + ' · ' + esc(h.role) + '</span></p>' +
          '<blockquote><span class="sr-only">' + esc(h.text) + '</span><span class="ha-said" aria-hidden="true" data-text="' + esc(h.text).replace(/"/g, "&quot;") + '"></span></blockquote>' +
          '<a class="ha-src" href="' + h.href + '">Build ' + h.n + (h.title ? ' · ' + esc(h.title) : '') + ' · read it in full →</a></div></li>';
      }).join("") + '</ol>' +
        '<p class="ha-more"><button type="button" class="ha-deeper">Keep questioning them below the park →</button></p>';
      speak(out.querySelectorAll(".ha-card"));
      out.querySelector(".ha-deeper").addEventListener("click", deeper);
    });
  }
  var toAsk = document.querySelector(".cta-ask");
  if (toAsk) toAsk.addEventListener("click", function () { setTimeout(function () { input.focus({ preventScroll: true }); }, 700); });
  form.addEventListener("submit", function (e) { e.preventDefault(); go(input.value); });
  form.querySelectorAll("[data-ask]").forEach(function (b) {
    b.addEventListener("click", function () { input.value = b.getAttribute("data-ask"); go(input.value); });
  });
})();

/* ===== Gallery walk mode (Dec 7, for the Dec 9 vote). Opt-in: open the site with ?walk
   (and ?walk=off to stop). After 25 s with nobody touching the laptop, the site gives itself
   a tour: on the home page Dolores's reflection turns into the maze, then the room below the
   park opens and each host answers a question in words from their own builds, while the masks
   follow an imaginary visitor. Any real touch, click, key or mouse move hands it back. ===== */
(function galleryWalk() {
  try {
    var qp = new URLSearchParams(location.search).get("walk");
    if (qp === "off" || qp === "0") sessionStorage.removeItem("ford-walk");
    else if (qp !== null) sessionStorage.setItem("ford-walk", "1");
    if (sessionStorage.getItem("ford-walk") !== "1") return;
  } catch (e) { return; }
  var IDLE = 15000, ORDER = ["tiham", "erica", "elijah", "amogh", "augustus", "grace"];
  var ASKS = ["0", "Is the self real or built?", "1", "Can a mask become your face?", "2", "Are we ever free?"];
  var idleT = 0, steps = [], touring = false, openedRoom = false, raf = 0, t0 = 0, round = 0;
  var home = !!document.querySelector(".hero");

  var pill = document.createElement("p");
  pill.className = "walk-pill"; pill.setAttribute("aria-hidden", "true");
  document.body.appendChild(pill);
  // the notice is always there in walk mode, so you can tell it is on
  var due = 0, tickT = 0;
  function label() {
    if (touring) { pill.innerHTML = "<span>Gallery walk</span> Touch anything to explore on your own"; return; }
    var left = Math.max(0, Math.ceil((due - Date.now()) / 1000));
    pill.innerHTML = "<span>Gallery walk on</span> Tour starts in " + left + " s if nobody touches the laptop";
  }
  document.body.classList.add("is-walk-mode");

  function later(fn, ms) { steps.push(setTimeout(function () { if (touring) fn(); }, ms)); }
  function scrollTo(y, ms) {
    var from = scrollY, start = performance.now();
    (function step(now) {
      if (!touring) return;
      var k = Math.min(1, (now - start) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      window.scrollTo(0, from + (y - from) * e);
      if (k < 1) requestAnimationFrame(step);
    })(start);
  }
  // an imaginary visitor's gaze, drifting slowly over the screen
  function gaze(now) {
    if (!touring) return;
    var t = (now - t0) / 1000;
    if (window.FordLook) { FordLook.on = true; FordLook.x = innerWidth * (.5 + .38 * Math.sin(t * .45)); FordLook.y = innerHeight * (.42 + .25 * Math.sin(t * .31 + 1)); }
    raf = requestAnimationFrame(gaze);
  }
  function roomTour(done) {
    if (!window.FordRoom || document.querySelector(".boot")) return done();
    if (!FordRoom.isOpen()) { FordRoom.open(); openedRoom = true; }
    FordRoom.ready().then(function () {
      var at = 1800;
      ORDER.forEach(function (k, i) {
        later(function () { FordRoom.choose(k); }, at);
        var q = ASKS[(i + round) % ASKS.length];
        later(function () { if (/^\d$/.test(q)) FordRoom.preset(q); else FordRoom.ask(q); }, at + 1600);
        at += 11000;
      });
      later(function () { round++; FordRoom.close(); openedRoom = false; }, at);
      later(done, at + 1500);
    });
  }
  function loop() {
    if (!touring) return;
    if (home) {
      scrollTo(0, 1200);
      later(function () { scrollTo(Math.max(0, document.querySelector(".hero").offsetHeight - innerHeight), 9000); }, 2500);
      later(function () { scrollTo(0, 3500); }, 13500);
      later(function () { roomTour(loop); }, 17500);
    } else roomTour(function () { later(loop, 4000); });
  }
  function start() {
    if (touring) return;
    var boot = document.querySelector(".boot");
    if (boot) { var sk = boot.querySelector(".boot-skip"); if (sk) sk.click(); setTimeout(start, 1600); return; }
    touring = true; document.body.classList.add("is-walking"); label();
    t0 = performance.now(); raf = requestAnimationFrame(gaze);
    loop();
  }
  function stop() {
    if (!touring) return;
    touring = false; document.body.classList.remove("is-walking"); label();
    steps.forEach(clearTimeout); steps = []; cancelAnimationFrame(raf);
    if (window.FordLook) FordLook.on = false;
    if (openedRoom && window.FordRoom) FordRoom.close();
    openedRoom = false;
  }
  function arm() {
    clearTimeout(idleT); idleT = setTimeout(start, IDLE); due = Date.now() + IDLE; label();
    clearInterval(tickT); tickT = setInterval(function () { if (touring) return clearInterval(tickT); label(); }, 1000);
  }
  var lx = -1, ly = -1;
  function human(e) {
    if (e.type === "pointermove") {
      if (Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly) < 3) return;
      lx = e.clientX; ly = e.clientY;
    }
    stop(); arm();
  }
  ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"].forEach(function (t) {
    addEventListener(t, human, { capture: true, passive: true });
  });
  arm();
})();

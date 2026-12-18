/* PilotGuide+ showcase — scroll-scrubbed stage. Native scrolling only; rAF lerp smoothing. */
(function(){
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var top = document.getElementById('top');
  function onTop(){ top.classList.toggle('scrolled', window.scrollY > 12); }
  window.addEventListener('scroll', onTop, {passive:true}); onTop();

  // reveal on scroll
  var rvs = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target);} }); }, {threshold:.15});
    rvs.forEach(function(el){ io.observe(el); });
  } else { rvs.forEach(function(el){ el.classList.add('in'); }); }

  var track = document.getElementById('story');
  var phone = document.getElementById('phone');
  var ground = document.getElementById('ground');
  var glare = document.getElementById('glare');
  var shots = Array.prototype.slice.call(document.querySelectorAll('#screen img'));
  var chaps = Array.prototype.slice.call(document.querySelectorAll('.chap'));
  var mchaps = Array.prototype.slice.call(document.querySelectorAll('.m-chap'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('.cards'));
  var railBtns = Array.prototype.slice.call(document.querySelectorAll('#rail button'));
  var metaCh = document.getElementById('metaCh');
  var metaBar = document.getElementById('metaBar');
  var N = 5;

  // ---- compass ticks ----
  var ticks = document.getElementById('compassTicks');
  var labels = document.getElementById('compassLabels');
  var ns = 'http://www.w3.org/2000/svg';
  for (var d = 0; d < 360; d += 5) {
    var major = d % 30 === 0, mid = d % 10 === 0;
    var len = major ? 22 : (mid ? 13 : 7);
    var l = document.createElementNS(ns, 'line');
    var a = (d - 90) * Math.PI / 180;
    l.setAttribute('x1', Math.cos(a) * 372); l.setAttribute('y1', Math.sin(a) * 372);
    l.setAttribute('x2', Math.cos(a) * (372 - len)); l.setAttribute('y2', Math.sin(a) * (372 - len));
    l.setAttribute('stroke-width', major ? 1.4 : 1);
    ticks.appendChild(l);
    if (major) {
      var t = document.createElementNS(ns, 'text');
      var names = {0:'N',90:'E',180:'S',270:'W'};
      t.textContent = names[d] || String(d / 10).padStart(2, '0');
      t.setAttribute('x', Math.cos(a) * 336); t.setAttribute('y', Math.sin(a) * 336 + 4);
      t.setAttribute('data-a', d);
      labels.appendChild(t);
    }
  }
  var compass = document.getElementById('compass');
  var labelEls = Array.prototype.slice.call(labels.children);

  // ---- route + waypoints ----
  var route = document.getElementById('routeDraw');
  var prof = document.getElementById('profileDraw');
  var routeLen = route.getTotalLength();
  var profLen = prof.getTotalLength();
  route.style.strokeDasharray = routeLen; route.style.strokeDashoffset = routeLen;
  prof.style.strokeDasharray = profLen; prof.style.strokeDashoffset = profLen;
  var wptsG = document.getElementById('wpts');
  var wpts = [];
  var names = ['DEP', 'WPT 1', 'WPT 2', 'WPT 3', 'ARR'];
  for (var i = 0; i < N; i++) {
    var f = 0.08 + (i / (N - 1)) * 0.84;
    var pt = route.getPointAtLength(routeLen * f);
    var g = document.createElementNS(ns, 'g');
    g.setAttribute('transform', 'translate(' + pt.x + ' ' + pt.y + ')');
    var halo = document.createElementNS(ns, 'circle'); halo.setAttribute('r', 14); halo.setAttribute('class', 'wp-halo'); halo.setAttribute('fill-opacity', '.08');
    var c = document.createElementNS(ns, 'circle'); c.setAttribute('r', 4.5); c.setAttribute('class', 'wp-dot'); c.setAttribute('stroke-width', '1.4');
    var tx = document.createElementNS(ns, 'text'); tx.setAttribute('y', -16); tx.setAttribute('text-anchor', 'middle'); tx.setAttribute('font-size', '10.5'); tx.setAttribute('class', 'wp-lbl'); tx.setAttribute('fill-opacity', '.75');
    tx.textContent = '0' + (i + 1) + ' · ' + names[i];
    g.appendChild(halo); g.appendChild(c); g.appendChild(tx); wptsG.appendChild(g);
    wpts.push({g: g, f: f, halo: halo});
  }
  var plane = document.getElementById('plane');
  var tmHdg = document.getElementById('hudHdg');
  var tmLeg = document.getElementById('hudLeg');
  var mpills = Array.prototype.slice.call(document.querySelectorAll('.m-pill'));
  var glowPath = document.getElementById('routeGlowPath');
  var rootStyle = document.documentElement.style;

  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function smooth(t){ t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function lerp(a, b, t){ return a + (b - a) * t; }
  function isMobile(){ return window.innerWidth <= 860; }

  // chapter weight: plateau around each chapter center
  // chapter weight: fully faded out before the neighbouring chapter fades in
  function weight(p, i){
    var c = (i + 0.5) / N;
    var dist = Math.abs(p - c);
    var inner = 0.05, outer = 0.096;
    if (i === 0 && p < c) return 1;
    if (i === N - 1 && p > c) return 1;
    return 1 - smooth((dist - inner) / (outer - inner));
  }
  // screen crossfade: continuous blend centred between chapters
  function screenOpacity(p, i){
    var x = p * N - 0.5; // chapter coordinate
    var d = x - i;
    if (d <= -1 || d >= 1) return 0;
    if (i === 0 && d < 0) return 1;
    if (i === N - 1 && d > 0) return 1;
    // blend across the middle 50% of the gap between chapters
    var t = clamp((Math.abs(d) - 0.25) / 0.5, 0, 1);
    return 1 - smooth(t);
  }

  function progress(){
    var r = track.getBoundingClientRect();
    var total = r.height - window.innerHeight;
    return total > 0 ? clamp(-r.top / total, 0, 1) : 0;
  }

  // keyframes for phone pose across progress
  var poses = [
    {p:0.00, ry:-14, rx:6,  rz:-1.5, s:0.96},
    {p:0.10, ry:-20, rx:5,  rz:-2.5, s:1.00},
    {p:0.30, ry: 20, rx:4,  rz: 2.5, s:1.02},
    {p:0.50, ry:-18, rx:7,  rz:-2.0, s:1.00},
    {p:0.70, ry: 18, rx:3,  rz: 2.0, s:1.03},
    {p:0.90, ry:-12, rx:5,  rz:-1.0, s:1.00},
    {p:1.00, ry:  4, rx:2,  rz: 0.0, s:0.98}
  ];
  function pose(p){
    for (var k = 0; k < poses.length - 1; k++) {
      var a = poses[k], b = poses[k + 1];
      if (p >= a.p && p <= b.p) {
        var t = smooth((p - a.p) / (b.p - a.p));
        return {ry: lerp(a.ry, b.ry, t), rx: lerp(a.rx, b.rx, t), rz: lerp(a.rz, b.rz, t), s: lerp(a.s, b.s, t)};
      }
    }
    return poses[poses.length - 1];
  }


  // ---- day-to-night cockpit theme ----
  // daylight for hero + 01-02, night through 03-04, back to daylight for 05 + closing
  var DAY = {
    bg:[246,244,239], ink:[17,19,24], ink2:[58,61,69], muted:[98,95,88], cobalt:[39,72,201],
    line:[17,19,24,.12], line2:[17,19,24,.22], num:[17,19,24,.30],
    card:[255,255,255,.86], cardLine:[17,19,24,.09], chip:[255,255,255,1], chipLine:[17,19,24,.12], chipInk:[58,61,69],
    ok:[29,122,69], hdr:[246,244,239,.80], pillBg:[17,19,24], pillInk:[246,244,239], glow:[255,255,255,.75],
    rail:[17,19,24,.32], routeMid:[39,72,201]
  };
  var NIGHT = {
    bg:[11,17,28], ink:[244,242,236], ink2:[214,212,205], muted:[170,176,190], cobalt:[125,170,255],
    line:[244,242,236,.14], line2:[244,242,236,.28], num:[244,242,236,.42],
    card:[20,28,44,.72], cardLine:[190,210,255,.16], chip:[255,255,255,.06], chipLine:[244,242,236,.18], chipInk:[214,212,205],
    ok:[88,214,141], hdr:[11,17,28,.74], pillBg:[244,242,236], pillInk:[11,17,28], glow:[70,110,200,.16],
    rail:[244,242,236,.36], routeMid:[140,200,255]
  };
  // blue-hour midpoint instead of flat gray, so ink keeps stronger contrast
  var DUSK_BG = [84,104,152];
  function mixA(a, b, t){ return a.map(function(v, i){ return v + (b[i] - v) * t; }); }
  function rgba(c){ var a = c.length > 3 ? c[3] : 1; return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + a.toFixed(3) + ')'; }
  function rgb(c){ return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')'; }
  function lum(c){ function f(v){ v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); } return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); }
  function nightAmount(p){
    var up = smooth((p - 0.345) / 0.105);      // 0.345 -> 0.45
    var down = smooth((p - 0.755) / 0.075);    // 0.755 -> 0.83
    return clamp(up - down, 0, 1);
  }
  function applyTheme(p){
    var n = reduce.matches ? 0 : nightAmount(p);
    var bg = n < 0.5 ? mixA(DAY.bg, DUSK_BG, smooth(n / 0.5)) : mixA(DUSK_BG, NIGHT.bg, smooth((n - 0.5) / 0.5));
    // foreground snaps (never blends through gray): pick whichever ink contrasts better on this background
    var Lb = lum(bg);
    var cDark = (Lb + 0.05) / (lum(DAY.ink) + 0.05), cLight = (lum(NIGHT.ink) + 0.05) / (Lb + 0.05);
    var t = cLight > cDark ? 1 : 0;
    var th = t ? NIGHT : DAY;
    // how close the background is to the flip point (0 = far, 1 = at the crossover)
    var mid = 1 - clamp(Math.abs(Math.log((cLight + 0.001) / (cDark + 0.001))) / 0.9, 0, 1);
    rootStyle.setProperty('--n', n.toFixed(3));
    var bgc = rgb(bg);
    rootStyle.setProperty('--bg', bgc);
    document.body.style.backgroundColor = bgc;
    rootStyle.setProperty('--panel-rgb', Math.round(bg[0]) + ',' + Math.round(bg[1]) + ',' + Math.round(bg[2]));
    rootStyle.setProperty('--ink', rgb(th.ink));
    var sec2 = mixA(th.ink2, th.ink, mid), secm = mixA(th.muted, th.ink, mid), secc = mixA(th.cobalt, th.ink, mid * 0.85);
    rootStyle.setProperty('--ink-2', rgb(sec2));
    rootStyle.setProperty('--muted', rgb(secm));
    rootStyle.setProperty('--faint', rgb(secm));
    rootStyle.setProperty('--cobalt', rgb(secc));
    rootStyle.setProperty('--brand-plus', rgb(secc));
    rootStyle.setProperty('--chip-ink', rgb(mixA(th.chipInk, th.ink, mid)));
    rootStyle.setProperty('--cobalt-soft', rgba(th.cobalt.concat([0.18])));
    rootStyle.setProperty('--line', rgba(th.line));
    rootStyle.setProperty('--line-2', rgba(th.line2));
    rootStyle.setProperty('--num-stroke', rgba(th.num));
    rootStyle.setProperty('--card-bg', rgba(th.card));
    rootStyle.setProperty('--card-line', rgba(th.cardLine));
    rootStyle.setProperty('--card-shadow', '0 24px 50px -26px rgba(0,0,0,' + (0.35 + 0.3 * n).toFixed(2) + '),0 2px 6px rgba(0,0,0,.04)');
    rootStyle.setProperty('--chip-bg', rgba(th.chip));
    rootStyle.setProperty('--chip-line', rgba(th.chipLine));
        rootStyle.setProperty('--ok', rgb(th.ok));
    rootStyle.setProperty('--ok-line', rgba(th.ok.concat([0.35])));
    rootStyle.setProperty('--ok-bg', rgba(th.ok.concat([0.08])));
    rootStyle.setProperty('--hdr-bg', rgba(th.hdr));
    rootStyle.setProperty('--hdr-line', rgba(th.line));
    rootStyle.setProperty('--pill-bg', rgb(th.pillBg));
    rootStyle.setProperty('--pill-bg-h', rgb(mixA(th.pillBg, t ? [255,255,255] : [0,0,0], 0.25)));
    rootStyle.setProperty('--pill-ink', rgb(th.pillInk));
    rootStyle.setProperty('--glow', rgba(th.glow));
    rootStyle.setProperty('--rail', rgba(th.rail));
    rootStyle.setProperty('--rail-on', rgb(th.ink));
    rootStyle.setProperty('--route-mid', rgb(th.routeMid));
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', bgc);
  }


  // place mobile pills in the gap between the phone and the chapter text (never over the screen)
  function placePills(){
    var sr = document.getElementById('stage').getBoundingClientRect();
    var pr = phone.getBoundingClientRect();
    var mcs = document.querySelectorAll('.m-chap .num');
    var textTop = sr.bottom;
    mcs.forEach(function(n){ var r = n.getBoundingClientRect(); var ch = n.closest('.m-chap'); if (r.height && ch && +getComputedStyle(ch).opacity > 0.05) textTop = Math.min(textTop, r.top); });
    if (textTop >= sr.bottom) textTop = sr.bottom - window.innerHeight * 0.30;
    mpills.forEach(function(el){
      var h = el.offsetHeight || 30;
      var gapTop = pr.bottom + 12, gapBot = textTop - 14;
      var y = (gapTop + gapBot) / 2;
      if (gapBot - gapTop < h) y = gapBot - h / 2; // tight screens: keep clear of the text
      el.style.top = (y - h / 2 - sr.top).toFixed(1) + 'px';
    });
  }

  function render(p){
    var mob = isMobile();
    var ps = pose(p);
    var amp = mob ? 0.55 : 1;
    var ry = ps.ry * amp, rx = ps.rx * amp;
    // intro: phone rises slightly as stage pins
    var intro = smooth(p / 0.06);
    var yOff = (1 - intro) * 40;
    phone.style.transform = 'translate3d(0,' + yOff.toFixed(2) + 'px,0) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) rotateZ(' + (ps.rz * amp).toFixed(2) + 'deg) scale(' + ps.s.toFixed(3) + ')';
    ground.style.transform = 'translate3d(' + (-ry * 1.6).toFixed(1) + 'px,0,0) scale(' + (1 + Math.abs(ry) / 60).toFixed(3) + ',1)';
    ground.style.opacity = (0.9 - Math.abs(ry) / 120).toFixed(3);
    glare.style.backgroundPosition = (50 + ry * 2.6).toFixed(1) + '% 0';

    // screens crossfade
    for (var i = 0; i < N; i++) {
      var w = weight(p, i);
      shots[i].style.opacity = screenOpacity(p, i).toFixed(3);
    }
    // chapters & cards
    var active = clamp(Math.floor(p * N), 0, N - 1);
    chaps.forEach(function(el){
      var idx = +el.dataset.ch, w = weight(p, idx);
      var c = (idx + 0.5) / N;
      var dir = p < c ? 1 : -1;
      var drift = (1 - w) * 46 * dir;
      el.style.opacity = w.toFixed(3);
      el.style.transform = 'translate3d(0, calc(-50% + ' + drift.toFixed(1) + 'px), 0)';
      el.style.visibility = w < 0.01 ? 'hidden' : 'visible';
    });
    mchaps.forEach(function(el){
      var idx = +el.dataset.ch, w = weight(p, idx);
      var c = (idx + 0.5) / N;
      var dir = p < c ? 1 : -1;
      el.style.opacity = w.toFixed(3);
      el.style.transform = 'translate3d(0,' + ((1 - w) * 26 * dir).toFixed(1) + 'px,0)';
    });
    cards.forEach(function(group){
      var idx = +group.dataset.ch, w = weight(p, idx);
      var c = (idx + 0.5) / N;
      var rel = (p - c) * N; // -0.5..0.5 within chapter
      Array.prototype.forEach.call(group.children, function(card, j){
        var depth = parseFloat(card.dataset.depth || '1');
        var dy = -rel * 90 * depth + (1 - w) * 30;
        var rot = (j % 2 === 0 ? -2.5 : 2.5) + rel * 3;
        card.style.opacity = w.toFixed(3);
        card.style.transform = 'translate3d(0,' + dy.toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg) scale(' + (0.96 + 0.04 * w).toFixed(3) + ')';
      });
    });

    // backdrop
    var rot = -30 + p * 120;
    compass.setAttribute('transform', 'translate(720 450) rotate(' + rot.toFixed(2) + ')');
    labelEls.forEach(function(t){ t.setAttribute('transform', 'rotate(' + (-rot).toFixed(2) + ' ' + t.getAttribute('x') + ' ' + (parseFloat(t.getAttribute('y')) - 4) + ')'); });
    var rp = smooth((p - 0.02) / 0.94);
    route.style.strokeDashoffset = (routeLen * (1 - rp)).toFixed(1);
    prof.style.strokeDashoffset = (profLen * (1 - smooth(p))).toFixed(1);
    glowPath.style.strokeDasharray = routeLen; glowPath.style.strokeDashoffset = (routeLen * (1 - rp)).toFixed(1);
    wpts.forEach(function(w){
      var on = rp >= w.f - 0.01;
      w.g.style.opacity = on ? 1 : 0.18;
      w.halo.setAttribute('fill-opacity', on ? '.12' : '0');
    });
    var pf = 0.08 + rp * 0.84;
    var pt = route.getPointAtLength(routeLen * pf);
    var pt2 = route.getPointAtLength(Math.min(routeLen, routeLen * pf + 4));
    var ang = Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 180 / Math.PI + 90;
    plane.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
    plane.setAttribute('opacity', p > 0.01 && p < 0.99 ? '1' : '0');
    var hdg = Math.round(((rot + 30) * 3) % 360);
    tmHdg.textContent = 'HDG ' + String(hdg).padStart(3, '0') + '°';
    tmLeg.textContent = 'LEG 0' + (active + 1) + ' / 05';

    // mobile telemetry pills
    mpills.forEach(function(el){
      var idx = +el.dataset.ch, w = weight(p, idx);
      var c = (idx + 0.5) / N;
      var rel = (p - c) * N;
      var side = el.classList.contains('side-r') ? 1 : -1;
      el.style.opacity = w.toFixed(3);
      el.style.transform = 'translate3d(0,' + (-rel * 34 + (1 - w) * 14).toFixed(1) + 'px,0) rotate(' + (side * 2 - rel * 2).toFixed(2) + 'deg)';
    });

    applyTheme(p);
    if (isMobile()) placePills();

    railBtns.forEach(function(b, k){ b.classList.toggle('on', k === active); });
    metaCh.textContent = '0' + (active + 1) + ' / 05';
    metaBar.style.width = (p * 100).toFixed(2) + '%';
  }

  var cur = progress(), target = cur, running = false, last = 0;
  function frame(ts){
    var dt = last ? Math.min(64, ts - last) : 16; last = ts;
    target = progress();
    var k = 1 - Math.pow(1 - 0.14, dt / 16.67);
    cur += (target - cur) * k;
    if (Math.abs(target - cur) < 0.00015) cur = target;
    render(cur);
    if (cur !== target) { requestAnimationFrame(frame); } else { running = false; last = 0; }
  }
  function kick(){ if (!running && !reduce.matches) { running = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', kick, {passive:true});
  window.addEventListener('resize', function(){ cur = target = progress(); render(cur); kick(); });
  render(cur); kick();

  // rail jumps
  railBtns.forEach(function(b){
    b.addEventListener('click', function(){
      var idx = +b.dataset.ch;
      var rect = track.getBoundingClientRect();
      var topY = rect.top + window.scrollY;
      var total = rect.height - window.innerHeight;
      var p = (idx + 0.5) / N;
      window.scrollTo({top: topY + p * total, behavior: reduce.matches ? 'auto' : 'smooth'});
    });
  });
})();

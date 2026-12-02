// Démarrage en fleurs (version 12, son idée, d'après une vidéo TikTok de fleurs lumineuses sur du noir).
// Dessiné par l'app (rien d'une vidéo) : des tiges de lumière montent du bas, des feuilles apparaissent,
// une fleur s'ouvre au bout de chaque tige, la croix du carnet se dessine, puis « Mon carnet santé ».
// 3,2 s, un toucher passe. Musique de la vidéo (media/demarrage.m4a) si le téléphone le permet,
// coupable dans les Réglages (localStorage « carnet-sante.musique » = '0').
// Script classique, chargé avant l'app : seulement quand le carnet démarre de zéro.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var NS = 'http://www.w3.org/2000/svg';
  var NUIT = '#0B1819', MENTHE = '#8FE3D3', TEAL = '#2E8E89', CREME = '#F6F1E8', OR = '#FFE3A3';
  var LONG = 3200;
  var meta = document.querySelector('meta[name=theme-color]'), couleur = meta && meta.content;

  function el(tag, a, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in a) e.setAttribute(k, a[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function f(n) { return n.toFixed(1); }
  // Trace un chemin petit à petit (halo large et pâle + trait fin).
  function trace(g, d, o) {
    var halo = el('path', { d: d, fill: 'none', stroke: o.stroke, 'stroke-width': o.w * 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .14 }, g);
    var ligne = el('path', { d: d, fill: 'none', stroke: o.stroke, 'stroke-width': o.w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    var L = ligne.getTotalLength();
    [halo, ligne].forEach(function (p) {
      p.style.strokeDasharray = L + ' ' + (L + 2);
      p.style.strokeDashoffset = L;
      p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: o.dur, delay: o.delay, easing: o.ease || 'cubic-bezier(.45,.05,.3,1)', fill: 'both' });
    });
    return ligne;
  }
  // Feuille en amande, pointe vers « ang ».
  function feuille(x, y, ang, len) {
    var w = len * .36, tx = x + Math.cos(ang) * len, ty = y + Math.sin(ang) * len;
    var nx = Math.cos(ang + Math.PI / 2) * w, ny = Math.sin(ang + Math.PI / 2) * w, mx = (x + tx) / 2, my = (y + ty) / 2;
    return 'M' + f(x) + ' ' + f(y) + ' Q' + f(mx + nx) + ' ' + f(my + ny) + ' ' + f(tx) + ' ' + f(ty) + ' Q' + f(mx - nx) + ' ' + f(my - ny) + ' ' + f(x) + ' ' + f(y) + 'Z';
  }
  // Pétale arrondi, du centre (0,0) vers le haut, longueur r.
  function petale(r, larg) {
    var w = r * larg;
    return 'M0 0 C' + f(-w) + ' ' + f(-r * .25) + ' ' + f(-w * .95) + ' ' + f(-r * .9) + ' 0 ' + f(-r) + ' C' + f(w * .95) + ' ' + f(-r * .9) + ' ' + f(w) + ' ' + f(-r * .25) + ' 0 0Z';
  }

  var box = document.createElement('div');
  box.id = 'intro'; box.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(box, document.body.firstChild);
  if (meta) meta.content = NUIT;

  // Musique.
  var son = true;
  try { son = localStorage.getItem('carnet-sante.musique') !== '0'; } catch (e) { /* rien */ }
  var audio = null;
  if (son) {
    audio = new Audio('media/demarrage.m4a');
    audio.volume = .8;
    try { var p = audio.play(); if (p && p.catch) p.catch(function () { audio = null; }); } catch (e) { audio = null; }
  }

  var fini = false, raf = 0, timer = 0;
  function finir(vite) {
    if (fini) return; fini = true;
    clearTimeout(timer);
    if (vite) box.classList.add('vite');
    box.classList.add('sort');
    if (meta) meta.content = couleur;
    // À la fin normale, la musique finit seule (fondu et écho dans le fichier) ; si on passe, elle baisse vite.
    if (vite && audio && !audio.paused) {
      var a = audio, i = setInterval(function () { if (a.volume > .07) a.volume -= .07; else { clearInterval(i); a.pause(); } }, 45);
    }
    setTimeout(function () { cancelAnimationFrame(raf); box.remove(); }, vite ? 260 : 520);
  }
  box.addEventListener('pointerdown', function (e) { e.preventDefault(); finir(true); });
  box.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); });
  timer = setTimeout(function () { finir(false); }, LONG);
  setTimeout(function () { if (box.isConnected) box.remove(); if (meta) meta.content = couleur; }, LONG + 2500);

  try {
    var W = innerWidth, H = innerHeight;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none' }, box);
    var defs = el('defs', {}, svg);
    var gt = el('linearGradient', { id: 'itg', gradientUnits: 'userSpaceOnUse', x1: 0, y1: H, x2: 0, y2: H * .25 }, defs);
    el('stop', { offset: '0', 'stop-color': TEAL, 'stop-opacity': '.25' }, gt);
    el('stop', { offset: '.6', 'stop-color': '#4FB9AC' }, gt);
    el('stop', { offset: '1', 'stop-color': MENTHE }, gt);
    function halo(id, c) {
      var g = el('radialGradient', { id: id, cx: .5, cy: .5, r: .5 }, defs);
      el('stop', { offset: '0', 'stop-color': c, 'stop-opacity': '.55' }, g);
      el('stop', { offset: '1', 'stop-color': c, 'stop-opacity': '0' }, g);
    }

    var cx = W / 2, cy = H * .40, R = Math.min(W * .12, 50);
    var tiges = el('g', {}, svg);
    var fleurs = el('g', {}, svg);
    halo('ihc', '#CFF5EC');
    var lueur = el('circle', { cx: cx, cy: cy, r: R * 3, fill: 'url(#ihc)', opacity: 0 }, svg);

    // Quatre tiges : deux grandes qui montent de chaque côté de la croix, deux petites plus bas.
    var fr = Math.min(W * .085, 36);
    var T = [
      { x0: W * .34, bout: [W * .2, H * .25], dur: 1150, r: fr, c: ['#FF7EA8', '#FFD1E0'], n: 6 },
      { x0: W * .66, bout: [W * .8, H * .23], dur: 1200, r: fr * 1.05, c: ['#A88BFF', '#E3D8FF'], n: 5 },
      { x0: W * .04, bout: [W * .15, H * .64], dur: 850, r: fr * .8, c: ['#FFFFFF', '#FFF1D6'], n: 8 },
      { x0: W * .97, bout: [W * .86, H * .6], dur: 900, r: fr * .85, c: ['#FFA07A', '#FFE1CC'], n: 5 },
    ];
    var poussiere = [];
    T.forEach(function (t, j) {
      var s = t.bout[0] < cx ? -1 : 1, y0 = H + 10;
      var d = 'M' + f(t.x0) + ' ' + f(y0)
        + ' C' + f(t.x0) + ' ' + f(H * .8) + ', ' + f(t.bout[0] + (t.x0 - t.bout[0]) * .15) + ' ' + f(t.bout[1] + (y0 - t.bout[1]) * .4)
        + ', ' + f(t.bout[0]) + ' ' + f(t.bout[1] + t.r * .9);
      var ligne = trace(tiges, d, { stroke: 'url(#itg)', w: 2.2, dur: t.dur, delay: j * 70 });
      var L = ligne.getTotalLength();
      // Feuilles qui poussent quand la tige passe.
      [.3, .48, .64, .8].forEach(function (k, i) {
        var a = ligne.getPointAtLength(L * k), b = ligne.getPointAtLength(L * k + 2);
        var tan = Math.atan2(b.y - a.y, b.x - a.x), cote = i % 2 ? 1 : -1;
        var lf = el('path', { d: feuille(a.x, a.y, tan + cote * .95, 10 + (1 - k) * 12), fill: k > .6 ? MENTHE : '#3FA597', opacity: 0 }, tiges);
        lf.style.transformOrigin = a.x + 'px ' + a.y + 'px';
        lf.animate([{ opacity: 0, transform: 'scale(0)' }, { opacity: .85, transform: 'scale(1)' }], { duration: 380, delay: j * 70 + t.dur * Math.pow(k, .8) + 60, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'both' });
        for (var q = 0; q < 3; q++) poussiere.push({ x: a.x, y: a.y, vx: (Math.random() - .5) * 14, vy: -12 - Math.random() * 22, ne: j * 70 + t.dur * Math.pow(k, .8), vie: 900 + Math.random() * 700, r: .6 + Math.random() * 1.1, c: MENTHE });
      });
      // La fleur s'ouvre au bout de la tige, pétale par pétale.
      var t0 = j * 70 + t.dur - 80, x = t.bout[0], y = t.bout[1];
      halo('ih' + j, t.c[0]);
      var h = el('circle', { cx: x, cy: y, r: t.r * 2.6, fill: 'url(#ih' + j + ')', opacity: 0 }, fleurs);
      h.animate([{ opacity: 0 }, { opacity: 1, offset: .35 }, { opacity: .7 }], { duration: 1400, delay: t0, fill: 'both' });
      var gp = el('radialGradient', { id: 'ip' + j, gradientUnits: 'userSpaceOnUse', cx: 0, cy: 0, r: t.r }, defs);
      el('stop', { offset: '0', 'stop-color': t.c[1] }, gp);
      el('stop', { offset: '1', 'stop-color': t.c[0] }, gp);
      var fl = el('g', { transform: 'translate(' + f(x) + ' ' + f(y) + ')' }, fleurs);
      var larg = t.n > 6 ? .26 : .42, tour = Math.random() * 60;
      for (var i = 0; i < t.n; i++) {
        var ang = tour + i * 360 / t.n;
        var pg = el('g', { transform: 'rotate(' + f(ang) + ')' }, fl);
        var pe = el('path', { d: petale(t.r, larg), fill: 'url(#ip' + j + ')', stroke: t.c[1], 'stroke-width': .6, 'stroke-opacity': .7 }, pg);
        pe.animate([{ transform: 'scale(0) rotate(-25deg)', opacity: 0 }, { transform: 'scale(1.08) rotate(3deg)', opacity: 1, offset: .7 }, { transform: 'scale(1) rotate(0deg)', opacity: 1 }],
          { duration: 560, delay: t0 + i * 45, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' });
      }
      // Second rang de pétales, plus petits et plus clairs, entre les premiers.
      for (i = 0; i < t.n; i++) {
        var pg2 = el('g', { transform: 'rotate(' + f(tour + (i + .5) * 360 / t.n) + ')' }, fl);
        var pe2 = el('path', { d: petale(t.r * .62, larg * 1.1), fill: t.c[1], opacity: .9 }, pg2);
        pe2.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: .9 }], { duration: 480, delay: t0 + 140 + i * 40, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' });
      }
      var coeur = el('circle', { cx: 0, cy: 0, r: t.r * .2, fill: OR }, fl);
      coeur.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 380, delay: t0 + 260, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'both' });
      for (q = 0; q < 22; q++) {
        var aa = Math.random() * Math.PI * 2, v = 25 + Math.random() * 70;
        poussiere.push({ x: x, y: y, vx: Math.cos(aa) * v, vy: Math.sin(aa) * v - 25, ne: t0 + 200 + Math.random() * 300, vie: 1000 + Math.random() * 900, r: .6 + Math.random() * 1.3, c: Math.random() < .5 ? OR : t.c[1], frein: 1.8 });
      }
    });

    // La croix du carnet se dessine au trait, puis se remplit.
    var croix = el('g', {}, svg), b = R * .3, a2 = R * .9;
    var dc = 'M' + f(cx - b) + ' ' + f(cy - a2) + ' H' + f(cx + b) + ' V' + f(cy - b) + ' H' + f(cx + a2) + ' V' + f(cy + b) + ' H' + f(cx + b) + ' V' + f(cy + a2)
      + ' H' + f(cx - b) + ' V' + f(cy + b) + ' H' + f(cx - a2) + ' V' + f(cy - b) + ' H' + f(cx - b) + 'Z';
    trace(croix, dc, { stroke: CREME, w: 2.6, dur: 700, delay: 950, ease: 'cubic-bezier(.5,0,.3,1)' });
    var plein = el('path', { d: dc, fill: CREME, stroke: CREME, 'stroke-width': R * .2, opacity: 0, 'stroke-linejoin': 'round' }, croix);
    plein.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 1600, fill: 'both' });
    croix.style.transformOrigin = cx + 'px ' + cy + 'px';
    croix.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 460, delay: 1620, easing: 'ease-out' });
    lueur.animate([{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: .55 }], { duration: 1400, delay: 1580, fill: 'both' });
    tiges.animate([{ opacity: 1 }, { opacity: .55 }], { duration: 700, delay: 2100, fill: 'both' });

    var titre = document.createElement('div');
    titre.className = 'ititre'; titre.textContent = 'Mon carnet santé';
    titre.style.top = (cy + R + 26) + 'px';
    box.appendChild(titre);
    titre.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 650, delay: 1800, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });

    // Pollen lumineux.
    var cv = document.createElement('canvas'), dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr;
    box.appendChild(cv);
    var ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    var d0 = performance.now();
    var image = function (now) {
      var t = now - d0;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < poussiere.length; i++) {
        var p = poussiere[i], age = t - p.ne;
        if (age < 0 || age > p.vie) continue;
        var s = age / 1000, k = p.frein ? (1 - Math.exp(-p.frein * s)) / p.frein : s;
        var x = p.x + p.vx * k, y = p.y + p.vy * k - (p.frein ? 10 * s * s : 0);
        var vie = age / p.vie, al = vie < .15 ? vie / .15 : 1 - (vie - .15) / .85;
        var sc = .65 + .35 * Math.sin(age / 60 + p.r * 9);
        ctx.globalAlpha = Math.max(0, al * sc); ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(x, y, p.r, 0, 7); ctx.fill();
        ctx.globalAlpha = Math.max(0, al * sc * .18);
        ctx.beginPath(); ctx.arc(x, y, p.r * 4, 0, 7); ctx.fill();
      }
      if (t < LONG + 600 && box.isConnected) raf = requestAnimationFrame(image);
    };
    raf = requestAnimationFrame(image);

    var passer = document.createElement('div');
    passer.className = 'ipasser'; passer.textContent = 'Touchez pour passer';
    box.appendChild(passer);
    setTimeout(function () { passer.style.opacity = 1; }, 700);
  } catch (e) {
    console.error('intro', e);
    finir(true);
  }
})();

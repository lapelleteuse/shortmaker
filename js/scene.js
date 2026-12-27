/* ShortMaker — scène de démonstration dessinée en direct (canvas).
   Une conversation filmée en 16:9 (deux personnes, ou une seule), avec ce que dit chacun, mot par mot.
   Le même rendu sert partout : écran 16:9, Shorts recadrés en 9:16, écran partagé, avant / après.
   C'est une illustration animée : aucune vidéo réelle n'est utilisée. */
(function () {
  'use strict';
  const SM = window.SM = window.SM || {};
  const BOUCLE = 24;                      // la conversation dure 24 s puis recommence
  // [debut, fin, qui, texte] — qui : "A", "B" ou "AB"
  const REPLIQUES_FR = [
    [0.2, 2.4, 'A', 'Le plus important dans une vidéo,'],
    [2.4, 4.6, 'A', "c'est les 3 premières secondes."],
    [4.9, 6.2, 'B', 'Ah ouais ? Pourquoi ?'],
    [6.5, 8.8, 'A', "Parce que c'est là que les gens"],
    [8.8, 10.6, 'A', 'décident de rester ou de partir.'],
    [10.9, 13.0, 'B', 'Donc il faut une vraie accroche.'],
    [13.2, 14.0, 'AB', '(rires)'],
    [14.0, 15.0, 'A', 'Exactement !'],
    [15.4, 17.4, 'B', 'Et tout le reste, on le coupe ?'],
    [17.6, 20.4, 'A', "Non : on garde le meilleur, dans l'ordre."],
  ];
  const PAR_LANGUE = {
    en: [['The most important part of a video', 'is the first 3 seconds.', 'Oh yeah? Why?', "Because that's when people", 'decide to stay or to leave.', 'So you need a real hook.', '(laughs)', 'Exactly!', 'And the rest, we cut it?', 'No: we keep the best, in order.'], 'IMPORTANT 3 HOOK BEST EXACTLY DECIDE'],
    es: [['Lo más importante en un vídeo', 'son los 3 primeros segundos.', '¿Ah, sí? ¿Por qué?', 'Porque ahí es cuando la gente', 'decide quedarse o irse.', 'Entonces hace falta un buen gancho.', '(risas)', '¡Exacto!', '¿Y todo lo demás, lo cortamos?', 'No: guardamos lo mejor, en orden.'], 'IMPORTANTE 3 GANCHO MEJOR EXACTO DECIDE'],
    de: [['Das Wichtigste an einem Video', 'sind die ersten 3 Sekunden.', 'Ach ja? Warum?', 'Weil die Leute genau dann', 'entscheiden, ob sie bleiben.', 'Also braucht es einen echten Aufhänger.', '(Lachen)', 'Genau!', 'Und den Rest schneiden wir weg?', 'Nein: Wir behalten das Beste, der Reihe nach.'], 'WICHTIGSTE 3 AUFHÄNGER BESTE GENAU ENTSCHEIDEN'],
    it: [['La cosa più importante in un video', 'sono i primi 3 secondi.', 'Ah sì? Perché?', 'Perché è lì che la gente', 'decide se restare o andarsene.', 'Quindi serve un vero gancio.', '(risate)', 'Esatto!', 'E tutto il resto lo tagliamo?', 'No: teniamo il meglio, in ordine.'], 'IMPORTANTE 3 GANCIO MEGLIO ESATTO DECIDE'],
    pt: [['O mais importante num vídeo', 'são os 3 primeiros segundos.', 'Ah é? Por quê?', 'Porque é aí que as pessoas', 'decidem ficar ou sair.', 'Então precisa de um bom gancho.', '(risos)', 'Exatamente!', 'E o resto, a gente corta?', 'Não: guardamos o melhor, em ordem.'], 'IMPORTANTE 3 GANCHO MELHOR EXATAMENTE DECIDEM'],
  };
  const LG = PAR_LANGUE[(document.documentElement.lang || 'fr').slice(0, 2)];
  const REPLIQUES = LG ? REPLIQUES_FR.map((r, i) => [r[0], r[1], r[2], LG[0][i]]) : REPLIQUES_FR;
  const FORTS_FR = ['IMPORTANT', '3', 'ACCROCHE', 'MEILLEUR', 'EXACTEMENT', 'DÉCIDENT'];
  const FORTS = new Set(LG ? LG[1].split(' ') : FORTS_FR);
  const MOTS = [];
  REPLIQUES.forEach(([a, b, qui, txt], k) => {
    const ms = txt.split(' '), d = (b - a) / ms.length;
    ms.forEach((m, i) => MOTS.push({ s: a + i * d, e: a + (i + 1) * d, t: m, k, qui }));
  });
  // les mêmes phrases, aux mêmes instants, dans une autre langue (réglage « Langue des sous-titres » de la démonstration)
  const AUTRES = {};
  function langueDemo(l) {
    if (!l || (l !== 'fr' && !PAR_LANGUE[l])) return { mots: MOTS, forts: FORTS };
    if (!AUTRES[l]) {
      const p = PAR_LANGUE[l], mots = [];
      REPLIQUES_FR.forEach(([a, b, qui, fr], k) => { const ms = (p ? p[0][k] : fr).split(' '), d = (b - a) / ms.length; ms.forEach((m, i) => mots.push({ s: a + i * d, e: a + (i + 1) * d, t: m, k, qui })); });
      AUTRES[l] = { mots, forts: new Set(p ? p[1].split(' ') : FORTS_FR) };
    }
    return AUTRES[l];
  }
  const SILENCES = [[0, 0.2], [4.6, 4.9], [6.2, 6.5], [10.6, 10.9], [15.0, 15.4], [17.4, 17.6], [20.4, 24]];
  // personnes : position dans l'image 16:9 (0..1), couleurs
  const GENS = {
    A: { x: 0.31, y: 0.47, peau: '#e0a983', ombre: '#b9805c', cheveux: '#2a1a14', haut: '#e85d3f', haut2: '#b83f27', casque: '#1d2233' },
    B: { x: 0.69, y: 0.48, peau: '#8d5a3b', ombre: '#6a3f27', cheveux: '#120c0a', haut: '#3466e0', haut2: '#2347a8', casque: '#e8ecf5' },
  };
  const mod = (t) => ((t % BOUCLE) + BOUCLE) % BOUCLE;
  // les personnes bougent un peu (elles se penchent, se décalent) : c'est ce que le cadreur virtuel doit suivre
  const PHASE = { A: 0, B: 2.1 };
  // amp : 0 = personnes immobiles (partout par défaut) ; 1 = elles bougent (démonstration du mode Souple seulement)
  function pos(q, t, solo, amp) {
    const g = solo ? Object.assign({}, GENS.A, { x: 0.5 }) : GENS[q] || GENS.A, ph = PHASE[q] || 0, k = amp || 0;
    const dx = k * (0.055 * Math.sin(t * 0.42 + ph) + 0.02 * Math.sin(t * 1.13 + ph * 2));
    const dy = k * 0.012 * Math.sin(t * 0.37 + ph + 1);
    return { x: g.x + dx, y: g.y + dy };
  }

  function parle(t) {
    t = mod(t);
    const r = { A: 0, B: 0 };
    for (const [a, b, qui] of REPLIQUES) {
      if (t >= a - 0.05 && t <= b + 0.05) {
        const f = Math.min(1, (t - a + 0.05) / 0.15, (b + 0.05 - t) / 0.15);
        for (const q of qui) r[q] = Math.max(r[q], f);
      }
    }
    return r;
  }
  function quiParle(t) { const p = parle(t); return p.A > p.B ? (p.A > 0.3 ? 'A' : null) : (p.B > 0.3 ? 'B' : null); }
  function enSilence(t) { t = mod(t); return SILENCES.some(([a, b]) => t >= a && t < b); }

  // sous-titre affiché à l'instant t : groupe de 2 à 4 mots de la même réplique, mot actif
  function sousTitre(t, parGroupe, l) {
    t = mod(t); parGroupe = parGroupe || 3;
    const MOTS = langueDemo(l).mots, i = MOTS.findIndex((m) => t >= m.s && t < m.e + 0.25);
    if (i < 0) return null;
    const k = MOTS[i].k, rep = MOTS.filter((m) => m.k === k), j = rep.indexOf(MOTS[i]);
    const g0 = Math.floor(j / parGroupe) * parGroupe;
    const groupe = rep.slice(g0, g0 + parGroupe);
    return { mots: groupe.map((m) => m.t), actif: Math.min(j - g0, groupe.length - 1), qui: MOTS[i].qui };
  }
  const propre = (m) => m.toUpperCase().replace(/[^\p{L}\p{N}]/gu, '');
  const estFort = (m, l) => langueDemo(l).forts.has(propre(m));

  // ---------------------------------------------------------------- dessin
  const rnd = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const BOKEH = Array.from({ length: 16 }, (_, i) => ({ x: rnd(i + 1), y: rnd(i + 31) * 0.55, r: 0.012 + rnd(i + 61) * 0.035, c: i % 3 }));

  function fond(c, W, H, t) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#141a3a'); g.addColorStop(0.62, '#1b1438'); g.addColorStop(1, '#0a0b18');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // panneaux muraux
    c.fillStyle = 'rgba(255,255,255,0.025)';
    for (let i = 0; i < 7; i++) c.fillRect(W * (0.03 + i * 0.14), H * 0.06, W * 0.12, H * 0.5);
    // néon
    const ng = c.createLinearGradient(W * 0.08, 0, W * 0.92, 0);
    ng.addColorStop(0, 'rgba(34,211,238,0)'); ng.addColorStop(0.3, 'rgba(34,211,238,0.9)'); ng.addColorStop(0.7, 'rgba(139,92,246,0.9)'); ng.addColorStop(1, 'rgba(139,92,246,0)');
    c.save(); c.shadowColor = 'rgba(80,160,255,0.9)'; c.shadowBlur = H * 0.04; c.fillStyle = ng; c.fillRect(W * 0.08, H * 0.13, W * 0.84, Math.max(2, H * 0.006)); c.restore();
    // bokeh
    for (const b of BOKEH) {
      const a = 0.18 + 0.12 * Math.sin(t * 0.6 + b.x * 9);
      c.fillStyle = b.c === 0 ? `rgba(34,211,238,${a})` : b.c === 1 ? `rgba(139,92,246,${a})` : `rgba(255,190,120,${a * 0.8})`;
      c.beginPath(); c.arc(b.x * W, H * (0.2 + b.y), b.r * W, 0, 7); c.fill();
    }
    // étagère + objets
    c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(W * 0.40, H * 0.30, W * 0.2, H * 0.012);
    c.fillStyle = 'rgba(34,211,238,0.35)'; c.fillRect(W * 0.42, H * 0.245, W * 0.018, H * 0.055);
    c.fillStyle = 'rgba(244,114,182,0.35)'; c.fillRect(W * 0.445, H * 0.26, W * 0.03, H * 0.04);
    c.fillStyle = 'rgba(255,214,10,0.3)'; c.beginPath(); c.arc(W * 0.56, H * 0.275, H * 0.025, 0, 7); c.fill();
  }

  function personne(c, W, H, p, t, ouv) {
    const x = p.x * W, y = p.y * H, s = H / 540;
    const resp = Math.sin(t * 1.7 + p.x * 10) * 1.2 * s + ouv * Math.sin(t * 9) * 1.4 * s;
    c.save(); c.translate(x, y + resp);
    // lueur de la personne qui parle
    if (ouv > 0.05) { const lg = c.createRadialGradient(0, -30 * s, 10 * s, 0, -30 * s, 170 * s); lg.addColorStop(0, `rgba(255,214,10,${0.12 * ouv})`); lg.addColorStop(1, 'rgba(255,214,10,0)'); c.fillStyle = lg; c.beginPath(); c.arc(0, -30 * s, 170 * s, 0, 7); c.fill(); }
    // buste
    const hg = c.createLinearGradient(0, 40 * s, 0, 300 * s); hg.addColorStop(0, p.haut); hg.addColorStop(1, p.haut2);
    c.fillStyle = hg; c.beginPath();
    c.moveTo(-150 * s, 300 * s); c.bezierCurveTo(-150 * s, 120 * s, -120 * s, 70 * s, -55 * s, 58 * s);
    c.lineTo(55 * s, 58 * s); c.bezierCurveTo(120 * s, 70 * s, 150 * s, 120 * s, 150 * s, 300 * s); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(-18 * s, 70 * s); c.lineTo(-24 * s, 150 * s); c.moveTo(18 * s, 70 * s); c.lineTo(24 * s, 150 * s); c.stroke();
    // cou
    c.fillStyle = p.ombre; c.fillRect(-20 * s, 20 * s, 40 * s, 45 * s);
    // tête
    c.fillStyle = p.peau; c.beginPath(); c.ellipse(0, -18 * s, 50 * s, 60 * s, 0, 0, 7); c.fill();
    c.fillStyle = p.ombre; c.beginPath(); c.ellipse(-49 * s, -12 * s, 9 * s, 15 * s, 0, 0, 7); c.ellipse(49 * s, -12 * s, 9 * s, 15 * s, 0, 0, 7); c.fill();
    // cheveux
    c.fillStyle = p.cheveux; c.beginPath(); c.ellipse(0, -52 * s, 53 * s, 34 * s, 0, Math.PI, 0); c.lineTo(52 * s, -38 * s); c.quadraticCurveTo(0, -62 * s, -52 * s, -38 * s); c.fill();
    // casque audio
    c.strokeStyle = p.casque; c.lineWidth = 8 * s; c.beginPath(); c.arc(0, -22 * s, 60 * s, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    c.fillStyle = p.casque; c.beginPath(); c.roundRect(-66 * s, -34 * s, 18 * s, 38 * s, 7 * s); c.roundRect(48 * s, -34 * s, 18 * s, 38 * s, 7 * s); c.fill();
    // yeux (clignement)
    const cl = (mod(t + p.x * 7) % 4.1) < 0.12 ? 0.15 : 1;
    c.fillStyle = '#1a1414'; c.beginPath(); c.ellipse(-18 * s, -20 * s, 5 * s, 6 * s * cl, 0, 0, 7); c.ellipse(18 * s, -20 * s, 5 * s, 6 * s * cl, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(-26 * s, -33 * s); c.lineTo(-11 * s, -35 * s); c.moveTo(11 * s, -35 * s); c.lineTo(26 * s, -33 * s); c.stroke();
    // bouche
    const ob = ouv * (0.35 + 0.65 * Math.abs(Math.sin(t * 13 + p.x * 5)));
    c.fillStyle = '#5a2320'; c.beginPath(); c.ellipse(0, 14 * s, 13 * s, (2.5 + 9 * ob) * s, 0, 0, 7); c.fill();
    c.restore();
  }

  function table(c, W, H, cast) {
    const g = c.createLinearGradient(0, H * 0.8, 0, H); g.addColorStop(0, '#2a2140'); g.addColorStop(1, '#120e20');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, H * 0.84); c.lineTo(W, H * 0.84); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(0, H * 0.84, W, Math.max(1, H * 0.004));
    for (const q of cast) {           // micros
      const p = GENS[q], x = p.x * W + (q === 'A' ? 0.075 : -0.075) * W, s = H / 540;
      c.strokeStyle = '#3a3f55'; c.lineWidth = 5 * s; c.beginPath(); c.moveTo(x, H * 0.84); c.lineTo(x, H * 0.7); c.lineTo(p.x * W + (q === 'A' ? 0.04 : -0.04) * W, H * 0.6); c.stroke();
      c.fillStyle = '#1b1e2c'; c.beginPath(); c.roundRect(p.x * W + (q === 'A' ? 0.025 : -0.055) * W, H * 0.54, 0.03 * W, H * 0.09, 8 * s); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(p.x * W + (q === 'A' ? 0.03 : -0.05) * W, H * 0.555, 0.02 * W, 2 * s);
    }
  }

  function dessiner(c, W, H, t, opt) {
    opt = opt || {};
    const cast = opt.cast === 'solo' ? ['A'] : ['A', 'B'];
    const pa = parle(t);
    fond(c, W, H, t);
    const gens = cast.map((q) => Object.assign({}, GENS[q], pos(q, t, cast.length === 1, opt.amp)));
    gens.forEach((p, i) => personne(c, W, H, p, t, cast.length === 1 ? Math.max(pa.A, pa.B) : pa[cast[i]]));
    table(c, W, H, cast.length === 1 ? [] : cast);
    // vignettage
    const v = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  }

  // image 16:9 partagée (rendue une seule fois par image d'animation)
  const BUF = {};
  function image(t, cast, amp) {
    cast = cast || 'duo'; amp = amp || 0;
    const cle = cast + (amp ? '~' : '');                                  // image à part quand les personnes bougent
    let b = BUF[cle];
    if (!b) { b = BUF[cle] = { cv: document.createElement('canvas'), t: -1, a: -1 }; b.cv.width = 960; b.cv.height = 540; }
    if (b.t !== t || b.a !== amp) { dessiner(b.cv.getContext('2d'), 960, 540, t, { cast, amp }); b.t = t; b.a = amp; }
    return b.cv;
  }

  // ------------------------------------------------------ sous-titres style ShortMaker
  function dessinerSousTitre(c, W, H, st, style) {
    if (!st) return;
    style = Object.assign({ couleur: '#E8202A', texte: '#FFFFFF', police: '"Segoe UI Black", "Arial Black", "Helvetica Neue", Arial, sans-serif', poids: 900, taille: 0.075, position: 0.74, forts: true }, style || {});
    const taille = Math.round(W * style.taille), mots = st.mots.map((m) => m.toUpperCase());
    c.save(); c.font = `${style.poids} ${taille}px ${style.police}`; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.miterLimit = 2;
    const esp = taille * 0.28, larg = mots.map((m) => c.measureText(m).width);
    // une ou deux lignes
    let lignes = [mots.map((_, i) => i)];
    const tot = larg.reduce((a, b) => a + b, 0) + esp * (mots.length - 1);
    if (tot > W * 0.86 && mots.length > 1) { const k = Math.ceil(mots.length / 2); lignes = [[...Array(k).keys()], [...Array(mots.length - k).keys()].map((i) => i + k)]; }
    const pas = taille * 1.18, y0 = H * style.position - (lignes.length - 1) * pas / 2;
    lignes.forEach((l, n) => {
      const lw = l.reduce((a, i) => a + larg[i], 0) + esp * (l.length - 1);
      let x = (W - lw) / 2; const y = y0 + n * pas + taille * 0.35;
      for (const i of l) {
        const actif = i === st.actif;
        if (actif) { c.fillStyle = style.couleur; c.beginPath(); c.roundRect(x - taille * 0.14, y - taille * 0.86, larg[i] + taille * 0.28, taille * 1.08, taille * 0.18); c.fill(); }
        c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = taille * 0.18; c.shadowOffsetY = taille * 0.05;
        c.lineWidth = Math.max(2, taille * 0.11); c.strokeStyle = '#000'; c.strokeText(mots[i], x, y);
        c.shadowColor = 'transparent';
        c.fillStyle = !actif && style.forts && estFort(mots[i], style.langue) ? '#FFD60A' : style.texte; c.fillText(mots[i], x, y);
        x += larg[i] + esp;
      }
    });
    c.restore();
  }

  // Short 9:16 : recadrage centré sur cx (0..1) de l'image 16:9, ou écran partagé
  function recadrer(c, W, H, t, o) {
    o = o || {};
    const src = image(t, o.cast, o.amp), sw = 540 * 9 / 16;
    c.fillStyle = '#05070f'; c.fillRect(0, 0, W, H);
    if (o.mode === 'split') {
      const hh = H / 2, swh = sw * 2 * (hh / H) * (H / W) * (W / H);   // demi-écrans : chaque personne cadrée en 9:8
      const bw = 540 * (W / hh) > 960 ? 960 : 540 * (W / hh), bh = bw * hh / W;
      [['A', 0], ['B', hh]].forEach(([q, y]) => {
        const p = pos(q, t, false, o.amp), cx = p.x * 960, cy = p.y * 540 - 10;
        const zw = bw * 0.62, zh = zw * hh / W;
        c.drawImage(src, Math.max(0, Math.min(960 - zw, cx - zw / 2)), Math.max(0, Math.min(540 - zh, cy - zh / 2)), zw, zh, 0, y, W, hh);
      });
      c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect(0, hh - 1, W, 2);
      void swh;
    } else {
      const z = o.zoom || 1, w = sw / z, h = 540 / z;
      const cxn = typeof o.cx === 'string' ? pos(o.cx, t, o.cast === 'solo', o.amp).x : (o.cx == null ? 0.5 : o.cx);   // 'A' / 'B' : suit la personne
      const cx = Math.max(w / 2, Math.min(960 - w / 2, cxn * 960));
      const cy = Math.max(h / 2, Math.min(540 - h / 2, 270 + (o.dy || 0) * 540));
      c.drawImage(src, cx - w / 2, cy - h / 2, w, h, 0, 0, W, H);
    }
    if (o.sousTitres !== false) dessinerSousTitre(c, W, H, sousTitre(t, o.parGroupe, o.style && o.style.langue), o.style);
  }

  // forme d'onde de la conversation (pour les frises)
  function niveau(t) { const p = parle(t); const v = Math.max(p.A, p.B); return v * (0.45 + 0.55 * Math.abs(Math.sin(t * 23) * Math.sin(t * 7.3 + 1))); }

  // canvas net sur écrans haute densité
  function ajuster(cv) {
    const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return { w, h, d };
  }

  // boucle d'animation partagée : chaque dessinateur n'est appelé que s'il est visible
  const ACTEURS = new Set();
  let enCours = false, t0 = performance.now();
  const visible = new WeakMap();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => visible.set(e.target, e.isIntersecting)), { rootMargin: '120px' }) : null;
  function animer(el, f) {
    const a = { el, f }; ACTEURS.add(a); if (io) io.observe(el); else visible.set(el, true);
    if (!enCours) { enCours = true; requestAnimationFrame(boucle); }
    return () => ACTEURS.delete(a);
  }
  const lent = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function boucle(now) {
    const t = lent ? 3.0 : (now - t0) / 1000;
    if (!document.hidden) for (const a of ACTEURS) if (visible.get(a.el)) { try { a.f(t); } catch (e) { console.error(e); ACTEURS.delete(a); } }
    requestAnimationFrame(boucle);
  }

  SM.Scene = { BOUCLE, REPLIQUES, MOTS, GENS, SILENCES, pos, parle, quiParle, enSilence, sousTitre, estFort, dessiner, image, recadrer, dessinerSousTitre, niveau, ajuster, animer, mod };
})();

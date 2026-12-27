/* ShortMaker — page d'accueil : mise en scène pilotée par le défilement et démonstrations interactives. */
(function () {
  'use strict';
  const SM = window.SM, S = SM.Scene, $ = SM.$, $$ = SM.$$;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);            // progression locale d'une étape
  const lisse = (x) => x * x * (3 - 2 * x);
  const mix = (a, b, f) => a + (b - a) * f;
  // progression (0..1) d'une section épinglée
  const progression = (el) => { const r = el.getBoundingClientRect(), h = el.offsetHeight - innerHeight; return h > 0 ? clamp(-r.top / h, 0, 1) : (r.top < innerHeight * 0.5 ? 1 : 0); };

  // ====================================================================== HÉROS
  const hero = $('#hero');
  if (hero) {
    const scene = $('#scene3d'), ecran = $('#ecran'), texte = $('#hero-texte'), fin = $('#hero-fin'), indice = $('#indice'), legende = $('#legende');
    const cv = $('#hero-canvas'), ctx = cv.getContext('2d');
    const onde = $('#hero-onde canvas'), octx = onde.getContext('2d');
    const bv = { A: $('#bv-a'), B: $('#bv-b') };
    const cadres = [0, 1, 2].map((i) => $('#cf-' + i));
    const tels = [0, 1, 2].map((i) => $('#tel-' + i));
    const telCtx = tels.map((t) => t.querySelector('canvas').getContext('2d'));
    // les trois Shorts : personne 1, écran partagé, personne 2
    const PLANS = [{ cx: S.GENS.A.x, suit: 'A', decal: 0 }, { mode: 'split', cx: 0.5, decal: 10.9 }, { cx: S.GENS.B.x, suit: 'B', decal: 4.9 }];
    let souris = { x: 0, y: 0 }, sourisL = { x: 0, y: 0 }, p = 0;
    if (!SM.tactile) addEventListener('pointermove', (e) => { souris.x = e.clientX / innerWidth - 0.5; souris.y = e.clientY / innerHeight - 0.5; }, { passive: true });

    // positions des cadres 9:16 et boîtes de visage (en % de l'écran 16:9)
    const largCadre = (9 / 16) * (9 / 16) * 100;                    // largeur d'un cadre 9:16 en % de la largeur 16:9
    const ETIQ = ['Short 1 · personne 1', 'Short 2 · écran partagé', 'Short 3 · personne 2'];
    cadres.forEach((f, i) => { f.innerHTML = `<b>${ETIQ[i]}</b>`; f.classList.toggle('partage', i === 1); });
    PLANS.forEach((pl, i) => { cadres[i].style.left = clamp(pl.cx * 100 - largCadre / 2, 0, 100 - largCadre) + '%'; });
    const boite = (q, t) => { const g = S.pos(q, t || 0); bv[q].style.left = (g.x * 100 - 6.4) + '%'; bv[q].style.top = (g.y * 100 - 19) + '%'; bv[q].style.width = '12.8%'; bv[q].style.height = '25%'; };
    boite('A'); boite('B');
    const etapes = $$('span', legende);

    function majHero(t) {
      p = progression(hero);
      sourisL.x += (souris.x - sourisL.x) * 0.06; sourisL.y += (souris.y - sourisL.y) * 0.06;
      const a = lisse(seg(p, 0, 0.14)), b = seg(p, 0.14, 0.34), c = lisse(seg(p, 0.34, 0.5)), d = lisse(seg(p, 0.52, 0.8)), e = lisse(seg(p, 0.82, 0.95));
      const W = scene.offsetWidth, H = scene.offsetHeight;
      // 1. l'écran se redresse et monte au centre ; le texte d'introduction s'efface
      const rx = mix(26, 0, a) + sourisL.y * -6, ry = sourisL.x * 8;
      const ty = mix(innerWidth < 700 ? 100 : 52, 4, a), sc = mix(0.78, 1, a) * mix(1, 0.78, d), tz = mix(0, -380, d);
      scene.style.transform = `translate(-50%,-50%) translate3d(0,${ty}%,${tz}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${sc})`;
      ecran.style.opacity = String(mix(1, 0.28, d));
      texte.style.opacity = String(1 - seg(p, 0.015, 0.07));
      texte.style.transform = `translateY(${-a * 60}px)`;
      texte.style.visibility = p > 0.12 ? 'hidden' : 'visible';
      indice.style.opacity = String(1 - seg(p, 0, 0.04));
      // 2. analyse : visages, qui parle, forme d'onde
      const ana = b > 0 && d < 1;
      const pa = S.parle(t);
      if (ana) { boite('A', t); boite('B', t); }
      for (const q of ['A', 'B']) { bv[q].style.opacity = ana ? String(Math.min(1, b * 3) * (1 - c)) : '0'; bv[q].classList.toggle('parle', pa[q] > 0.3); bv[q].querySelector('b').textContent = (q === 'A' ? 'Personne 1' : 'Personne 2') + (pa[q] > 0.3 ? ' · parle' : ''); }
      $('#hero-onde').style.opacity = String(Math.min(1, b * 3) * (1 - d));
      // 3. trois cadres 9:16 apparaissent, l'extérieur s'assombrit
      cadres.forEach((f, i) => { const ordre = [0, 2, 1][i]; const v = clamp(c * 3 - ordre * 0.8, 0, 1) * (1 - seg(p, 0.52, 0.6)); f.style.opacity = String(v); f.style.transform = `scale(${mix(1.08, 1, v)})`; });
      // 4. les cadres deviennent des téléphones qui s'avancent
      const ecranR = ecran.getBoundingClientRect(), sceneR = $('#hero-scene').getBoundingClientRect();
      const cxE = ecranR.left + ecranR.width / 2 - (sceneR.left + sceneR.width / 2), cyE = ecranR.top + ecranR.height / 2 - (sceneR.top + sceneR.height / 2);
      const telW = tels[0].offsetWidth;
      tels.forEach((tel, i) => {
        const pl = PLANS[i], dl = lisse(clamp(d * 1.25 - i * 0.12, 0, 1));
        const x0 = cxE + (clamp(pl.cx, largCadre / 200, 1 - largCadre / 200) - 0.5) * ecranR.width, s0 = ecranR.height / (telW * 16 / 9);
        const ecart = Math.min(innerWidth * 0.31, telW * 1.12);
        const fs = Math.min(1, innerHeight * 0.5 / (telW * 16 / 9)), x1 = (i - 1) * ecart * fs * 1.12, y1 = -innerHeight * 0.1 - (i === 1 ? 8 : 0), s1 = fs * (i === 1 ? 1.06 : 0.92);
        const x = mix(x0, x1, dl), y = mix(cyE, y1, dl), s = mix(s0, s1, dl), rot = mix(0, (i - 1) * -10, dl) + sourisL.x * 10, z = mix(0, i === 1 ? 30 : 0, dl);
        tel.style.opacity = String(d > 0 ? Math.min(1, d * 6) : 0);
        tel.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y}px,${z}px) rotateY(${rot}deg) rotateX(${sourisL.y * -6}deg) scale(${s})`;
        tel.style.setProperty('--po', String(e));
        tel.style.setProperty('--lueur', i === 0 ? 'rgba(232,93,63,.55)' : i === 1 ? 'rgba(139,92,246,.6)' : 'rgba(52,102,224,.6)');
      });
      // 5. conclusion
      fin.style.opacity = String(e); fin.style.transform = `translateY(${(1 - e) * 30}px)`; fin.classList.toggle('actif', e > 0.5);
      legende.style.opacity = String(seg(p, 0.12, 0.16) * (1 - e));
      const k = p < 0.34 ? 0 : p < 0.52 ? 1 : 2; etapes.forEach((s, i) => s.classList.toggle('on', i === k));
      $('#ecran-tc').textContent = d > 0.05 ? 'SHORTS 9:16 · CRÉÉS' : c > 0.05 ? 'RECADRAGE 9:16' : b > 0.05 ? 'ANALYSE · VISAGES · VOIX' : 'VIDÉO SOURCE · 16:9';
      return { t, b, d };
    }

    function dessinerHero(t) {
      const etat = majHero(t);
      ctx.drawImage(S.image(t), 0, 0, cv.width, cv.height);
      if (etat.b > 0 && etat.d < 1) {                                   // forme d'onde défilante, silences en gris
        const w = onde.width, h = onde.height; octx.clearRect(0, 0, w, h);
        for (let i = 0; i < 90; i++) {
          const tt = t - 4.5 + i * 0.1, v = S.niveau(tt), sil = S.enSilence(tt), x = i * (w / 90), hh = Math.max(2, v * h * 0.9);
          octx.fillStyle = sil ? 'rgba(255,255,255,0.18)' : i === 45 ? '#ffd60a' : `rgba(34,211,238,${0.55 + v * 0.45})`;
          octx.fillRect(x, (h - hh) / 2, w / 90 - 2, hh);
        }
      }
      if (etat.d > 0) tels.forEach((tel, i) => { const pl = PLANS[i]; const c = telCtx[i]; S.recadrer(c, c.canvas.width, c.canvas.height, t + pl.decal, { cx: pl.suit || pl.cx, mode: pl.mode, style: { taille: 0.085 } }); });
    }
    // canvas nets
    const ajusterTout = () => { S.ajuster(cv); tels.forEach((t) => S.ajuster(t.querySelector('canvas'))); };
    ajusterTout(); addEventListener('resize', ajusterTout);
    S.animer($('#hero-scene'), dessinerHero);
  }

  // ====================================================================== 1. COMPRENDRE
  const lignes = $('#lignes');
  if (lignes) {
    // une ligne par réplique + les silences, dans l'ordre
    const items = [];
    S.REPLIQUES.forEach(([a, b, qui, txt], k) => {
      const gap = S.SILENCES.find(([x]) => Math.abs(x - (k ? S.REPLIQUES[k - 1][1] : 0)) < 0.05 && x > 0);
      if (gap) items.push({ silence: true, a: gap[0], b: gap[1] });
      items.push({ a, b, qui, txt, fort: [0, 1, 5, 9].includes(k) });
    });
    const mmss = (s) => '0:' + String(Math.floor(s)).padStart(2, '0');
    lignes.innerHTML = items.map((it) => it.silence
      ? `<li class="silence"><span class="t">${mmss(it.a)}</span><span></span><span>silence · ${(it.b - it.a).toFixed(1).replace('.', (document.documentElement.lang || 'fr') === 'en' ? '.' : ',')} s</span><span class="s">coupé</span></li>`
      : `<li${it.fort ? ' data-fort' : ''}><span class="t">${mmss(it.a)}</span><span class="v" style="background:${it.qui === 'B' ? '#5b8cff' : it.qui === 'AB' ? '#c4b5fd' : '#ff8a6b'}">${it.qui === 'AB' ? '★' : it.qui === 'A' ? '1' : '2'}</span><span>${it.txt}</span><span class="s">${it.fort ? 'fort' : 'ok'}</span></li>`).join('');
    const lis = $$('li', lignes), sec = $('#comprendre'), sujets = $$('#sujets span');
    let dernier = -1;
    const maj = () => {
      const p = progression(sec);
      const n = Math.round(p * 1.15 * lis.length);
      if (n === dernier) return; dernier = n;
      let rep = 0, sil = 0, fort = 0;
      lis.forEach((li, i) => {
        const lu = i < n; li.classList.toggle('lu', lu);
        li.classList.toggle('fort', lu && li.hasAttribute('data-fort'));
        li.classList.toggle('coupe', lu && li.classList.contains('silence'));
        if (lu) { if (li.classList.contains('silence')) sil++; else rep++; if (li.hasAttribute('data-fort')) fort++; }
      });
      const h = lis[0] ? lis[0].offsetHeight : 40;
      lignes.style.transform = `translateY(${-Math.max(0, n - 4) * h}px)`;
      lignes.style.transition = 'transform .5s cubic-bezier(.2,.7,.1,1)';
      $('#j-rep').textContent = rep; $('#j-sil').textContent = sil; $('#j-fort').textContent = fort;
      sujets.forEach((s, i) => s.classList.toggle('on', n > [2, 6, 11][i]));
    };
    addEventListener('scroll', maj, { passive: true }); maj();
  }

  // ====================================================================== 2. CRÉER
  const frise = $('#frise');
  if (frise) {
    const fc = frise.querySelector('canvas'), fx = fc.getContext('2d');
    // forme d'onde fixe d'une vidéo de 24 min
    const barres = Array.from({ length: 180 }, (_, i) => { const v = Math.abs(Math.sin(i * 0.37) * Math.sin(i * 0.11 + 1.3)) * 0.8 + 0.15; return (i % 17 === 0 || i % 29 === 3) ? 0.05 : v; });
    const dessinerFrise = () => {
      const { w, h } = S.ajuster(fc); fx.clearRect(0, 0, w, h);
      barres.forEach((v, i) => { const x = i * w / barres.length, bh = v * h * 0.7; fx.fillStyle = v < 0.1 ? 'rgba(255,255,255,0.12)' : 'rgba(163,174,203,0.45)'; fx.fillRect(x, (h - bh) / 2, Math.max(1, w / barres.length - 1.5), bh); });
    };
    dessinerFrise(); addEventListener('resize', dessinerFrise);
    const DUREES = { court: [24, 19, 27], moyen: [48, 41, 55], long: [74, 66, 82] };
    const DEBUTS = [0.12, 0.43, 0.74];                                 // les passages restent dans l'ordre de la vidéo
    const passages = DEBUTS.map((x, i) => { const el = document.createElement('div'); el.className = 'passage'; el.innerHTML = `<b>${i + 1}</b>`; frise.appendChild(el); return el; });
    const shorts = $$('#shorts .short'), sctx = shorts.map((s) => s.querySelector('canvas').getContext('2d'));
    let duree = 'court';
    const appliquer = () => {
      DUREES[duree].forEach((s, i) => { passages[i].style.left = (DEBUTS[i] * 100) + '%'; passages[i].style.width = Math.max(2.2, s / 1440 * 100 * 3.2) + '%'; shorts[i].querySelector('.duree').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); });
    };
    appliquer();
    $('#choix-duree').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; duree = b.dataset.d; $$('#choix-duree button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); appliquer(); });
    const sec = $('#creer');
    const PL = [{ cx: 'A', decal: 0 }, { cx: 'B', decal: 4.9 }, { mode: 'split', decal: 10.9 }];
    S.animer(sec, (t) => {
      const p = progression(sec);
      shorts.forEach((s, i) => {
        const v = lisse(clamp(p * 3.2 - 0.25 - i * 0.35, 0, 1));
        s.style.opacity = String(0.15 + v * 0.85);
        s.style.transform = SM.lent ? 'none' : `translateY(${(1 - v) * 60}px) rotateX(${(1 - v) * 25}deg) scale(${0.9 + v * 0.1})`;
        S.ajuster(s.querySelector('canvas'));
        S.recadrer(sctx[i], sctx[i].canvas.width, sctx[i].canvas.height, t + PL[i].decal, { cx: PL[i].cx, mode: PL[i].mode, style: { taille: 0.085 } });
      });
      passages.forEach((el, i) => { const v = clamp(p * 3.2 - i * 0.35, 0, 1); el.style.opacity = String(v); });
    });
  }

  // ====================================================================== 3. CADRER
  const cadrage = $('#cadrage');
  if (cadrage) {
    const cv = cadrage.querySelector('canvas'), c = cv.getContext('2d'), fen = $('#fenetre'), rendu = $('#cadrage-rendu'), rc = rendu.getContext('2d');
    const AIDE = {
      Fixe: 'Fixe : le plan ne bouge pas tant que la personne reste dans sa zone. Si elle en sort, le cadre la rattrape en douceur, comme un vrai cadreur.',
      Souple: 'Souple : ici les personnes bougent. Le cadre glisse en douceur pour accompagner chaque mouvement, sans à-coup.',
      Suivi: 'Suivi : le cadre colle à la personne en permanence, toujours en douceur.',
      Partage: "Écran partagé : quand les deux personnes se répondent, chacune garde sa moitié d'écran. ShortMaker le choisit tout seul au bon moment.",
    };
    // mêmes principes que le cadreur de l'application : zone morte (part de la largeur du cadre) et temps de lissage
    const REG = { Fixe: { zone: 0.12, lisse: 0.75 }, Souple: { zone: 0.04, lisse: 0.38 }, Suivi: { zone: 0, lisse: 0.22 } };
    const largF = (9 / 16) * (9 / 16);                                  // largeur d'un cadre 9:16 en part de l'image 16:9
    let mode = 'Fixe', cx = S.GENS.A.x, vit = 0, bouge = false, dernier = null, qui = 'A', amp = 0;
    $('#choix-cam').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.m; bouge = false; $$('#choix-cam button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); $('#cam-aide').textContent = AIDE[mode]; });
    const amortir = (cur, cible, v, st, dt) => {                         // ressort critique : accélère et freine sans dépasser
      const om = 2 / st, x = om * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), ch = cur - cible, tmp = (v + om * ch) * dt;
      return [cible + (ch + tmp) * e, (v - om * tmp) * e];
    };
    S.animer(cadrage, (t) => {
      const dt = dernier == null ? 1 / 60 : Math.min(0.1, Math.max(0.001, t - dernier)); dernier = t;
      amp += ((mode === 'Souple' ? 1 : 0) - amp) * Math.min(1, dt * 2.5);   // les personnes ne bougent qu'en mode Souple (arrivée et arrêt progressifs)
      if (amp < 0.002) amp = 0;
      S.ajuster(cv); c.drawImage(S.image(t, 'duo', amp), 0, 0, cv.width, cv.height);
      const q = S.quiParle(t), avant = qui; if (q) qui = q;
      const cible = S.pos(qui, t, false, amp).x, r = REG[mode] || REG.Suivi;
      if (qui !== avant || Math.abs(cible - cx) > largF * 0.9) { cx = cible; vit = 0; bouge = false; }   // l'autre personne parle : coupe franche
      else {
        if (!bouge && Math.abs(cible - cx) > r.zone * largF) bouge = true;
        if (bouge) { [cx, vit] = amortir(cx, cible, vit, r.lisse, dt); if (mode !== 'Suivi' && Math.abs(cible - cx) < 0.01 * largF && Math.abs(vit) < 0.01) bouge = false; }
      }
      const part = mode === 'Partage', cc = Math.min(1 - largF / 2, Math.max(largF / 2, cx));
      fen.classList.toggle('double', part);
      fen.style.left = (part ? 50 - largF * 50 : (cc - largF / 2) * 100) + '%';
      S.ajuster(rendu);
      S.recadrer(rc, rendu.width, rendu.height, t, { cx: cc, amp, mode: part ? 'split' : null, style: { taille: 0.09 } });
    });
  }

  // ====================================================================== 4. SOUS-TITRES
  const stc = $('#st-canvas');
  if (stc) {
    const ctx = stc.getContext('2d');
    const COULEURS = ['#E8202A', '#FFD60A', '#22C55E', '#3B82F6', '#EC4899', '#FB923C', '#8B5CF6'];   // palette de l'application
    const POLICES = {                                                   // [police, épaisseur] : jamais de gras simulé (illisible)
      grasse: ['"Segoe UI Black", "Arial Black", "Helvetica Neue", Arial, sans-serif', 900],
      ronde: ['"Arial Rounded MT Bold", "Segoe UI", "Trebuchet MS", Arial, sans-serif', 700],
      serif: ['Georgia, "Times New Roman", serif', 700],
    };
    const st = { couleur: COULEURS[0], police: POLICES.grasse[0], poids: POLICES.grasse[1], position: 0.76, forts: true, taille: 0.1 };
    let parGroupe = 3;
    $('#st-couleurs').innerHTML = COULEURS.map((c, i) => `<button type="button" style="--c:${c}" aria-label="Couleur ${c}" aria-pressed="${i === 0}" data-c="${c}"></button>`).join('');
    $('#st-couleurs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; st.couleur = b.dataset.c; $$('#st-couleurs button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); });
    $('#st-police').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; [st.police, st.poids] = POLICES[b.dataset.p]; $$('#st-police button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); });
    const LANGUES_ST = $$('#st-langue button'), choisirLangue = (l) => { st.langue = l; LANGUES_ST.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.l === l))); };
    const ici = (document.documentElement.lang || 'fr').slice(0, 2); choisirLangue(LANGUES_ST.some((x) => x.dataset.l === ici) ? ici : 'fr');
    $('#st-langue').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) choisirLangue(b.dataset.l); });
    $('#st-pos').addEventListener('input', (e) => { st.position = e.target.value / 100; });
    $('#st-mots').addEventListener('input', (e) => { parGroupe = +e.target.value; });
    $('#st-forts').addEventListener('change', (e) => { st.forts = e.target.checked; });
    S.animer(stc, (t) => { S.ajuster(stc); S.recadrer(ctx, stc.width, stc.height, t, { cx: S.quiParle(t) === 'B' ? 'B' : 'A', style: st, parGroupe }); });
  }

  // ====================================================================== 5. ÉDITEUR (repères sur une vraie capture)
  const edc = $('#ed-cadre');
  if (edc) {
    const REPERES = [
      { x: 48.7, y: 33, t: 'Aperçu vertical', d: "Le Short tel qu'il sera publié, avec ses sous-titres. Lecture, plein écran, zones des boutons des réseaux sociaux." },
      { x: 11.5, y: 34, t: 'Style des sous-titres', d: 'Police, taille, position, couleurs, contour : chaque réglage se voit tout de suite dans l\'aperçu.' },
      { x: 87, y: 30, t: 'Tous les textes', d: 'La liste des sous-titres, mot par mot : clique pour aller au bon moment, corrige une faute, ajoute un texte libre.' },
      { x: 8.5, y: 56, t: 'Outils de montage', d: 'Sélection, lame pour couper, zone de temps, annuler et rétablir, sons et effets à ajouter.' },
      { x: 46, y: 75.5, t: 'Timeline complète', d: 'Séquences, piste audio, bruitages, effets, sous-titres et textes : tout se déplace et s\'ajuste à la souris.' },
    ];
    const box = $('#ed-reperes'), liste = $('#ed-liste');
    let bulle = null;
    const fermer = () => { if (bulle) bulle.remove(); bulle = null; $$('.repere', box).forEach((r) => r.setAttribute('aria-expanded', 'false')); $$('button', liste).forEach((b) => b.setAttribute('aria-pressed', 'false')); };
    const ouvrir = (i) => {
      fermer(); const r = REPERES[i];
      bulle = document.createElement('div'); bulle.className = 'bulle'; bulle.setAttribute('role', 'status');
      bulle.innerHTML = `<b>${r.t}</b>${r.d}`; box.appendChild(bulle);
      const cw = edc.offsetWidth, ch = edc.offsetHeight, bw = bulle.offsetWidth, bh = bulle.offsetHeight;
      let x = r.x / 100 * cw + 22, y = r.y / 100 * ch - bh / 2;
      if (x + bw > cw - 8) x = r.x / 100 * cw - bw - 22;
      bulle.style.left = clamp(x, 8, cw - bw - 8) + 'px'; bulle.style.top = clamp(y, 8, ch - bh - 8) + 'px';
      $$('.repere', box)[i].setAttribute('aria-expanded', 'true'); $$('button', liste)[i].setAttribute('aria-pressed', 'true');
    };
    box.innerHTML = REPERES.map((r, i) => `<button type="button" class="repere" style="left:${r.x}%;top:${r.y}%" aria-expanded="false" aria-label="${r.t}" data-i="${i}">${i + 1}</button>`).join('');
    liste.innerHTML = REPERES.map((r, i) => `<button type="button" data-i="${i}" aria-pressed="false"><i>${i + 1}</i>${r.t}</button>`).join('');
    const clic = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i; if (b.getAttribute('aria-expanded') === 'true' || b.getAttribute('aria-pressed') === 'true') fermer(); else ouvrir(i); };
    box.addEventListener('click', clic); liste.addEventListener('click', clic);
    document.addEventListener('click', (e) => { if (bulle && !e.target.closest('#ed-reperes, #ed-liste')) fermer(); });
    // inclinaison 3D qui suit le curseur
    if (!SM.tactile && !SM.lent) {
      const zone = edc.parentElement;
      zone.addEventListener('pointermove', (e) => { const r = zone.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; edc.style.transform = `rotateY(${x * 7}deg) rotateX(${-y * 6}deg)`; });
      zone.addEventListener('pointerleave', () => { edc.style.transform = ''; });
    }
  }

  // ====================================================================== 6. AVANT / APRÈS
  const cmp = $('#comparateur');
  if (cmp) SM.comparateur(cmp, $('#ex-choix'));
})();

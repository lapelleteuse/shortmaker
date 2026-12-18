/* ShortMaker — comparateur avant / après (accueil et page Démonstrations). */
(function () {
  'use strict';
  const SM = window.SM, S = SM.Scene;
  const EXEMPLES = {
    duo: [{ cx: 'A', decal: 0 }, { mode: 'split', decal: 10.9 }, { cx: 'B', decal: 4.9 }],
    solo: [{ cx: 'A', decal: 0, cast: 'solo' }, { cx: 'A', decal: 6.5, cast: 'solo' }, { cx: 'A', decal: 14, cast: 'solo' }],
    split: [{ mode: 'split', decal: 4.9 }, { mode: 'split', decal: 10.9 }, { mode: 'split', decal: 15.4 }],
  };

  SM.comparateur = function (el, choix, depart) {
    const avant = el.querySelector('canvas'), actx = avant.getContext('2d');
    const apres = Array.from(el.querySelectorAll('.apres canvas')), pctx = apres.map((c) => c.getContext('2d'));
    const poignee = el.querySelector('.poignee button');
    let ex = depart || 'duo', cut = 50, glisse = false;
    const poser = (v) => { cut = Math.min(95, Math.max(5, v)); el.style.setProperty('--cut', cut + '%'); poignee.setAttribute('aria-valuenow', String(Math.round(cut))); };
    poser(50);
    const depuis = (e) => { const r = el.getBoundingClientRect(); poser((e.clientX - r.left) / r.width * 100); };
    el.addEventListener('pointerdown', (e) => { glisse = true; el.setPointerCapture(e.pointerId); depuis(e); });
    el.addEventListener('pointermove', (e) => { if (glisse) depuis(e); });
    el.addEventListener('pointerup', () => { glisse = false; });
    el.addEventListener('pointercancel', () => { glisse = false; });
    poignee.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { poser(cut - 5); e.preventDefault(); }
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { poser(cut + 5); e.preventDefault(); }
      if (e.key === 'Home') { poser(5); e.preventDefault(); }
      if (e.key === 'End') { poser(95); e.preventDefault(); }
    });
    if (choix) choix.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-e]'); if (!b) return; ex = b.dataset.e;
      choix.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    });
    // petite invitation : la poignée glisse une fois quand le comparateur apparaît
    let montre = false;
    S.animer(el, (t) => {
      if (!montre && !SM.lent) { montre = true; const t0 = performance.now(); const anim = (n) => { const k = Math.min(1, (n - t0) / 1800); if (!glisse) poser(50 + Math.sin(k * Math.PI * 2) * 18 * (1 - k)); if (k < 1) requestAnimationFrame(anim); }; requestAnimationFrame(anim); }
      const plans = EXEMPLES[ex];
      S.ajuster(avant);
      actx.drawImage(S.image(t, plans[0].cast || 'duo'), 0, 0, avant.width, avant.height);
      apres.forEach((c, i) => { S.ajuster(c); const pl = plans[i]; S.recadrer(pctx[i], c.width, c.height, t + pl.decal, { cx: pl.cx, mode: pl.mode, cast: pl.cast, style: { taille: 0.085 } }); });
    });
  };
})();

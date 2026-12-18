/* ShortMaker — pages intérieures : petites scènes animées (canvas[data-scene]), sommaire actif, recherche dans la FAQ. */
(function () {
  'use strict';
  const SM = window.SM, $ = SM.$, $$ = SM.$$;
  const S = SM.Scene;
  if (S) {
    $$('canvas[data-scene]').forEach((cv) => {
      const c = cv.getContext('2d'), type = cv.dataset.scene, decal = +(cv.dataset.decal || 0);
      S.animer(cv, (t) => {
        const { w, h } = S.ajuster(cv); t += decal;
        if (type === 'source') c.drawImage(S.image(t), 0, 0, w, h);
        else if (type === 'source-solo') c.drawImage(S.image(t, 'solo'), 0, 0, w, h);
        else if (type === 'a') S.recadrer(c, w, h, t, { cx: 'A', style: { taille: 0.085 } });
        else if (type === 'b') S.recadrer(c, w, h, t, { cx: 'B', style: { taille: 0.085 } });
        else if (type === 'split') S.recadrer(c, w, h, t, { mode: 'split', style: { taille: 0.085 } });
        else if (type === 'solo') S.recadrer(c, w, h, t, { cx: 'A', cast: 'solo', style: { taille: 0.085 } });
        else if (type === 'suivi') S.recadrer(c, w, h, t, { cx: S.quiParle(t) === 'B' ? 'B' : 'A', style: { taille: 0.085 } });
      });
    });
    $$('.comparateur').forEach((el) => SM.comparateur && SM.comparateur(el, el.previousElementSibling && el.previousElementSibling.querySelector('.choix'), el.dataset.ex));
  }

  // sommaire qui suit la section affichée
  const som = $('.sommaire');
  if (som && 'IntersectionObserver' in window) {
    const liens = $$('a', som), par = new Map(liens.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      liens.forEach((a) => a.classList.remove('on'));
      const a = par.get(e.target.id); if (a) { a.classList.add('on'); a.scrollIntoView({ block: 'nearest', inline: 'center' }); }
    }), { rootMargin: '-45% 0px -50% 0px' });
    par.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  // FAQ : recherche instantanée + ouverture depuis l'adresse (#question)
  const rech = $('#recherche-faq');
  if (rech) {
    const items = $$('.faq details'), vide = $('#faq-vide');
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    rech.addEventListener('input', () => {
      const q = norm(rech.value.trim()); let n = 0;
      items.forEach((d) => { const ok = !q || norm(d.textContent).includes(q); d.hidden = !ok; if (ok) n++; if (q && ok) d.open = true; });
      $$('.faq-groupe').forEach((g) => { const suite = g.nextElementSibling; g.hidden = suite && !$$('details', suite).some((d) => !d.hidden); });
      if (vide) vide.hidden = n > 0;
    });
  }
  if (location.hash) { const d = document.getElementById(location.hash.slice(1)); if (d && d.tagName === 'DETAILS') d.open = true; }
})();

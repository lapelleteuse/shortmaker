/* ShortMaker 1.0.1 : traduction de l'interface.
   Le texte de l'application est écrit en français ; un dictionnaire par langue donne la traduction de chaque texte
   (« exact ») et des modèles pour les textes qui contiennent des nombres ou des noms (« motifs », avec {1}, {2}…).
   Ce fichier sert à la fois à l'interface (navigateur) et à l'application de bureau (Node). */
(function (racine) {
  'use strict';
  function echapper(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function normaliser(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  function creer(dico) {
    dico = dico || {};
    const exact = new Map();
    const PREFIXE = /^((?:\p{Extended_Pictographic}|[\uFE0F\u200D]|[^\p{L}\p{N}«“„(])+)([\s\S]+)$/u;      // emoji ou symbole devant le texte (« 📚 Bibliothèque »)
    for (const k in (dico.exact || {})) exact.set(normaliser(k), dico.exact[k]);
    for (const k in (dico.exact || {})) {                      // la même clé sans son emoji (les emoji deviennent parfois des icônes)
      const a = normaliser(k).match(PREFIXE), b = String(dico.exact[k]).match(PREFIXE);
      if (a && b && !exact.has(a[2].trim())) exact.set(a[2].trim(), b[2].trim());
    }
    const motifs = [];
    for (const [fr, tr] of (dico.motifs || [])) {
      const parts = normaliser(fr).split('{}');
      if (parts.length < 2) continue;
      const fixe = parts.join('').length;
      if (fixe < 2) continue;
      motifs.push({ re: new RegExp('^' + parts.map(echapper).join('([\\s\\S]*?)') + '$'), tr, fixe });
    }
    motifs.sort((a, b) => b.fixe - a.fixe);
    function morceau(v) {
      if (v == null) return '';
      const n = normaliser(v);
      const x = exact.get(n);
      if (x != null) return x;
      return traduireCoeur(n, 1) ?? v;
    }
    // Un motif comme « {} vidéo{} » ne doit pas « traduire » une longue phrase qui contient juste le mot « vidéo » :
    // chaque morceau variable doit être court, un nombre, ou lui-même traduisible.
    function accepter(g, m, c, prof) {
      if (m.fixe >= 0.5 * c.length) return true;
      for (let i = 1; i < g.length; i++) {
        const v = normaliser(g[i] || '');
        if (!v || /^[\d\s.,:%/+\-–]+$/.test(v) || v.split(' ').length <= 3 || exact.has(v)) continue;
        if (prof < 3 && traduireCoeur(v, prof + 1) != null) continue;      // morceau long mais lui-même traduisible
        return false;
      }
      return true;
    }
    // Dernier recours : une phrase composée de plusieurs phrases connues est traduite phrase par phrase.
    function parPhrases(c) {
      const ph = c.split(/(?<=[.!?…])\s+(?=[A-ZÀ-ÖØ-Þ«“])/);
      if (ph.length < 2) return null;
      let ok = 0;
      const r = ph.map((p) => { const x = exact.get(p) ?? motif(p, 1); if (x != null) { ok++; return x; } return p; });
      return ok ? r.join(' ') : null;
    }
    function motif(c, prof) {
      for (const m of motifs) {
        const g = c.match(m.re);
        if (!g || !accepter(g, m, c, prof)) continue;
        return m.tr.replace(/\{(\d+)\}/g, (_, i) => {
          const v = g[+i];
          if (v == null) return '';
          if (prof >= 3) return v;
          const e = v.match(/^(\s*)([\s\S]*?)(\s*)$/), cc = normaliser(e[2]);
          let x = cc ? (exact.get(cc) ?? traduireCoeur(cc, prof + 1)) : null;
          if (x == null && cc.includes(', ')) {                          // liste « a, b et c » : chaque élément connu
            const el = cc.split(/, | et /), tr = el.map((z) => exact.get(z.trim()));
            if (tr.every((z) => z != null)) x = tr.join(', ');
          }
          return x == null ? v : e[1] + x + e[3];
        });
      }
      return null;
    }
    function traduireCoeur(c, prof) {
      const x = exact.get(c);
      if (x != null) return x;
      if (prof > 3) return null;
      const mm = motif(c, prof);
      if (mm != null) return mm;
      if (prof <= 1) { const pp = parPhrases(c); if (pp != null) return pp; }
      if (prof >= 1 && c.includes(', ')) {                             // liste « a, b et c » dont chaque élément est connu
        const tr = c.split(/, | et /).map((z) => exact.get(z.trim()));
        if (tr.every((z) => z != null)) return tr.join(', ');
      }
      return null;
    }
    function t(s) {
      if (typeof s !== 'string' || !s) return s;
      const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
      const coeur = m[2];
      if (!coeur || !/[A-Za-zÀ-ÿ]/.test(coeur)) return s;
      const n = normaliser(coeur);
      let r = traduireCoeur(n, 0);
      if (r == null) { const p = n.match(/^((?:\p{Extended_Pictographic}|[\uFE0F\u200D]|[^\p{L}\p{N}«“„(])+)([\s\S]+)$/u); if (p) { const x = traduireCoeur(p[2], 0); if (x != null) r = p[1] + x; } }
      return r == null ? s : m[1] + r + m[3];
    }
    return { t, morceau, taille: exact.size + motifs.length };
  }
  /* Interface : traduit la page au fur et à mesure qu'elle s'affiche (textes, infobulles, champs).
     Les zones marquées data-notr (sous-titres, noms de fichiers…) ne sont jamais touchées. */
  function brancherPage(trad, doc) {
    const ATTR = ['title', 'placeholder', 'aria-label', 'alt'];
    const exclu = (el) => !el || !!el.closest('[data-notr],script,style,textarea,[contenteditable="true"],code,pre');
    function noeudTexte(n) {
      if (exclu(n.parentElement)) return;
      const v = n.data, r = trad.t(v);
      if (r !== v) n.data = r;
    }
    function attributs(el) {
      if (el.closest && el.closest('[data-notr]')) return;
      for (const a of ATTR) { const v = el.getAttribute(a); if (v) { const r = trad.t(v); if (r !== v) el.setAttribute(a, r); } }
      if (el.tagName === 'INPUT' && /^(button|submit)$/i.test(el.type) && el.value) { const r = trad.t(el.value); if (r !== el.value) el.value = r; }
    }
    function arbre(racineEl) {
      if (racineEl.nodeType === 3) { noeudTexte(racineEl); return; }
      if (racineEl.nodeType !== 1) return;
      if (exclu(racineEl)) { if (/^(TEXTAREA|INPUT)$/.test(racineEl.tagName)) attributs(racineEl); return; }
      attributs(racineEl);
      const w = doc.createTreeWalker(racineEl, 5, { acceptNode: (n) => (n.nodeType === 1 && exclu(n)) ? 2 : 1 });
      let n;
      while ((n = w.nextNode())) { if (n.nodeType === 3) noeudTexte(n); else attributs(n); }
      racineEl.querySelectorAll('textarea[placeholder],textarea[title]').forEach(attributs);
    }
    const obs = new MutationObserver((recs) => {
      if (/\btranslated-(ltr|rtl)\b/.test(doc.documentElement.className)) { obs.disconnect(); return; }
      for (const r of recs) {
        if (r.type === 'characterData') noeudTexte(r.target);
        else if (r.type === 'attributes') { if (r.target.nodeType === 1) attributs(r.target); }
        else r.addedNodes.forEach(arbre);
      }
    });
    obs.observe(doc.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
    if (doc.body) arbre(doc.body);
    const titre = () => { const v = doc.title, r = trad.t(v); if (r !== v) doc.title = r; };
    titre();
    new MutationObserver(titre).observe(doc.querySelector('title') || doc.head, { childList: true, characterData: true, subtree: true });
    // Textes dessinés (frise de l'éditeur, décor) : même traduction, gardée en mémoire car dessinée à chaque image.
    try {
      const C = racine.CanvasRenderingContext2D && racine.CanvasRenderingContext2D.prototype;
      if (C && !C.__smTrad) {
        const memo = new Map(), orig = C.fillText;
        C.fillText = function (txt, ...rest) {
          if (typeof txt === 'string' && txt.length > 2) {
            let r = memo.get(txt);
            if (r === undefined) { r = trad.t(txt); if (memo.size < 5000) memo.set(txt, r); }
            txt = r;
          }
          return orig.call(this, txt, ...rest);
        };
        C.__smTrad = true;
      }
    } catch (e) { /* rien */ }
    for (const f of ['alert', 'confirm', 'prompt']) {
      const o = racine[f];
      if (typeof o === 'function') racine[f] = function (m, ...rest) { return o.call(racine, trad.t(String(m ?? '')), ...rest); };
    }
    return { arbre };
  }
  const api = { creer, brancherPage, normaliser };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.SMTraduction = api;
  if (racine.SM_DICO && racine.document) {
    try {
      racine.SM_T = creer(racine.SM_DICO);
      const go = () => brancherPage(racine.SM_T, racine.document);
      if (racine.document.documentElement) go(); else racine.document.addEventListener('DOMContentLoaded', go);
    } catch (e) { /* une erreur de traduction ne doit jamais empêcher l'application de marcher */ }
  } else racine.SM_T = { t: (s) => s, morceau: (s) => s, taille: 0 };
})(typeof window !== 'undefined' ? window : globalThis);

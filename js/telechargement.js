/* ShortMaker — page Téléchargement : les boutons pointent vers les VRAIS fichiers de la dernière version publiée sur GitHub
   (lus via l'API publique). Aucun lien fictif : sans version publiée, les boutons restent désactivés. */
(function () {
  'use strict';
  const SM = window.SM, $ = SM.$;
  const FICHIER = 'ShortMaker-Setup.exe';
  const estMac = /Mac/.test(navigator.platform || navigator.userAgent) && !/iPhone|iPad/.test(navigator.userAgent);
  const LANGUE = (document.documentElement.lang || 'fr').slice(0, 2);
  const LOC = { en: 'en-US', es: 'es-ES', de: 'de-DE' }[LANGUE] || 'fr-FR';            // 1.0.1 : site en plusieurs langues
  const mo = (n) => (n / 1048576).toLocaleString(LOC, { maximumFractionDigits: 0 }) + (LANGUE === 'fr' ? ' Mo' : ' MB');
  const dateFr = (d) => new Date(d).toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const texte = (lien, t) => { const s = lien.querySelector('span'); if (s) s.textContent = t; else lien.textContent = t; };
  function activer(lien, href, t, dl) { lien.href = href; texte(lien, t); lien.removeAttribute('aria-disabled'); if (dl !== false) lien.setAttribute('download', ''); else lien.removeAttribute('download'); }
  function desactiver(lien, t) { lien.removeAttribute('href'); texte(lien, t); lien.setAttribute('aria-disabled', 'true'); }
  function notesHtml(md) {
    const lignes = String(md || '').replace(/\r/g, '').split('\n');
    let html = '', liste = false;
    for (const l of lignes) {
      const t = esc(l.trim()).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
      if (/^[-*] /.test(l.trim())) { if (!liste) { html += '<ul>'; liste = true; } html += '<li>' + t.slice(2) + '</li>'; continue; }
      if (liste) { html += '</ul>'; liste = false; }
      if (/^#{1,6} /.test(l.trim())) html += '<h4>' + t.replace(/^#+ /, '') + '</h4>';
      else if (t) html += '<p>' + t + '</p>';
    }
    return html + (liste ? '</ul>' : '');
  }
  const win = $('#lien-win'), mac = $('#lien-mac');
  function pasEncore() {
    $('#dl-chapo').textContent = 'La première version publique arrive très bientôt.';
    desactiver(win, 'Bientôt disponible'); desactiver(mac, 'Bientôt disponible');
    $('#meta-win').textContent = ''; $('#meta-mac').textContent = '';
    $('#notes-contenu').textContent = 'Aucune version publiée pour le moment.';
  }
  if (!SM.depot) { pasEncore(); return; }
  const depot = SM.depot, page = `https://github.com/${depot}/releases/latest`;
  // bouton Windows branché tout de suite : il marche même si l'API de GitHub ne répond pas
  activer(win, SM.lienDirect, 'Télécharger pour Windows');
  $('#sha-liste').innerHTML = `Liste complète : <a href="https://github.com/${depot}/releases/latest/download/SHA256SUMS.txt">SHA256SUMS.txt</a>`;
  SM.derniereVersion().then((rel) => {
    if (!rel) { pasEncore(); return; }
    const v = String(rel.tag_name || rel.name || '').replace(/^v/, '');
    const actifs = rel.assets || [];
    const w = actifs.find((a) => a.name === FICHIER) || actifs.find((a) => /\.exe$/i.test(a.name));
    const macArm = actifs.find((a) => /arm64.*\.dmg$/i.test(a.name));
    const macX64 = actifs.find((a) => /(x64|x86_64).*\.dmg$/i.test(a.name)) || actifs.find((a) => /\.dmg$/i.test(a.name) && a !== macArm);
    const quand = rel.published_at ? ' · publiée le ' + dateFr(rel.published_at) : '';
    if (w) {
      activer(win, w.name === FICHIER ? SM.lienDirect : w.browser_download_url, 'Télécharger pour Windows');
      $('#meta-win').textContent = `Version ${v} · ${mo(w.size)}${quand}`;
      const sha = /^sha256:([0-9a-f]{64})$/i.exec(w.digest || '');
      if (sha) $('#sha-win').textContent = sha[1].toLowerCase();
      else $('#sha-win').innerHTML = `Voir <a href="https://github.com/${depot}/releases/latest/download/SHA256SUMS.txt">SHA256SUMS.txt</a>`;
    } else { desactiver(win, 'Bientôt disponible'); $('#meta-win').textContent = ''; }
    if (macArm || macX64) {
      const p = macArm || macX64;
      activer(mac, p.browser_download_url, macArm ? 'Télécharger (Apple Silicon)' : 'Télécharger pour Mac');
      const autre = macArm && macX64 ? ` · <a href="${esc(macX64.browser_download_url)}" download>version Intel (${mo(macX64.size)})</a>` : '';
      $('#meta-mac').innerHTML = `Version ${esc(v)} · ${mo(p.size)} · .dmg${autre}`;
    } else { desactiver(mac, 'Bientôt disponible'); $('#meta-mac').textContent = 'La version macOS sera publiée plus tard.'; }
    (estMac && (macArm || macX64) ? $('#dl-mac') : $('#dl-win')).classList.add('recommande');
    $('#notes-version').textContent = v;
    $('#notes-contenu').innerHTML = notesHtml(rel.body) || '<p>Pas de notes pour cette version.</p>';
    if (LANGUE !== 'fr') {                                                  // notes écrites en français sur GitHub : version traduite du site
      $('#notes-contenu').setAttribute('data-notr', '');
      fetch(`../js/i18n/notes_${LANGUE}.json`).then((r) => r.json()).then((n) => { if (n[v]) $('#notes-contenu').innerHTML = notesHtml(n[v]); }).catch(() => {});
    }
  }).catch(() => {
    // API indisponible (limite de requêtes, réseau) : le bouton Windows garde l'adresse directe ; rien n'est inventé
    activer(mac, page, 'Voir tous les téléchargements', false);
    $('#meta-win').textContent = 'Dernière version · Windows 10 et 11 (64 bits)';
    $('#notes-contenu').innerHTML = `<p>Les notes sont sur <a href="${page}">la page de la dernière version</a>.</p>`;
    $('#dl-win').classList.add('recommande');
  });
})();

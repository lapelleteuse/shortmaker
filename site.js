// Site officiel de ShortMaker : les boutons de téléchargement pointent vers les VRAIS fichiers de la dernière version
// publiée sur GitHub (lus via l'API publique). Aucun lien fictif : sans version publiée, les boutons restent désactivés.
(function () {
  'use strict';
  const cfg = window.SHORTMAKER_SITE || {};
  const $ = (id) => document.getElementById(id);
  const estMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const estMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);

  // menu mobile
  const burger = $('burger');
  burger.addEventListener('click', () => { const o = $('nav').classList.toggle('ouvert'); burger.setAttribute('aria-expanded', String(o)); });
  $('nav').addEventListener('click', (e) => { if (e.target.tagName === 'A') $('nav').classList.remove('ouvert'); });

  // agrandissement des captures
  const loupe = $('loupe');
  $('galerie').addEventListener('click', (e) => {
    const img = e.target.closest('figure') && e.target.closest('figure').querySelector('img');
    if (!img) return;
    loupe.querySelector('img').src = img.src; loupe.querySelector('img').alt = img.alt; loupe.hidden = false;
  });
  loupe.addEventListener('click', () => { loupe.hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') loupe.hidden = true; });

  const mo = (n) => (n / 1048576).toLocaleString('fr-FR', { maximumFractionDigits: 0 }) + ' Mo';
  const dateFr = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function activer(lien, href, texte) { lien.href = href; lien.textContent = texte; lien.removeAttribute('aria-disabled'); lien.setAttribute('download', ''); }
  function desactiver(lien, texte) { lien.removeAttribute('href'); lien.textContent = texte; lien.setAttribute('aria-disabled', 'true'); }

  // Notes de version (markdown simple : titres, listes, gras)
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

  function pasEncore() {
    $('dl-chapo').textContent = 'La première version publique arrive très bientôt.';
    desactiver($('lien-win'), 'Bientôt disponible');
    desactiver($('lien-mac'), 'Bientôt disponible');
    $('meta-win').textContent = ''; $('meta-mac').textContent = '';
    $('notes').textContent = 'Aucune version publiée pour le moment.';
    $('hero-dl').textContent = 'Bientôt disponible';
    $('hero-dl').href = '#telecharger'; $('hero-dl').removeAttribute('download'); $('hero-dl').removeAttribute('aria-disabled');
  }

  if (!cfg.depot) { pasEncore(); return; }
  const depot = cfg.depot;
  const pageVersions = `https://github.com/${depot}/releases/latest`;
  // URL directe et stable : pointe toujours vers l'installateur de la dernière version publiée.
  const FICHIER = 'ShortMaker-Setup.exe';
  const direct = `https://github.com/${depot}/releases/latest/download/${FICHIER}`;
  // Les boutons sont branchés tout de suite : le téléchargement marche même si l'API de GitHub ne répond pas.
  activer($('lien-win'), direct, 'Télécharger ShortMaker');
  if (!estMac && !estMobile) { activer($('hero-dl'), direct, 'Télécharger ShortMaker'); }
  $('sha-liste').innerHTML = `Liste complète : <a href="https://github.com/${depot}/releases/latest/download/SHA256SUMS.txt">SHA256SUMS.txt</a>`;
  $('lien-bug').href = `https://github.com/${depot}/issues/new?labels=bug&title=${encodeURIComponent('[Bug] ')}&body=${encodeURIComponent('**Ce qui s’est passé :**\n\n**Étapes pour le reproduire :**\n1. \n\n**Ce que tu attendais :**\n\n**Version de ShortMaker / système :**\n\n(Joins si possible le fichier moteur.log : menu Aide › Ouvrir le dossier des journaux. Aucune vidéo n’est nécessaire.)')}`;
  $('lien-bug').removeAttribute('aria-disabled');
  $('lien-bug').target = '_blank'; $('lien-bug').rel = 'noopener';

  fetch(`https://api.github.com/repos/${depot}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => { if (r.status === 404) return null; if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then((rel) => {
      if (!rel) { pasEncore(); return; }
      const v = String(rel.tag_name || rel.name || '').replace(/^v/, '');
      const actifs = rel.assets || [];
      const win = actifs.find((a) => a.name === FICHIER) || actifs.find((a) => /\.exe$/i.test(a.name));
      const macArm = actifs.find((a) => /arm64.*\.dmg$/i.test(a.name));
      const macX64 = actifs.find((a) => /(x64|x86_64).*\.dmg$/i.test(a.name)) || actifs.find((a) => /\.dmg$/i.test(a.name) && a !== macArm);
      const quand = rel.published_at ? ' · ' + dateFr(rel.published_at) : '';

      if (win) {
        activer($('lien-win'), win.name === FICHIER ? direct : win.browser_download_url, 'Télécharger ShortMaker');
        $('meta-win').textContent = `Version ${v} · ${mo(win.size)} · Windows 10 et 11 (64 bits)${quand}`;
        const sha = /^sha256:([0-9a-f]{64})$/i.exec(win.digest || '');       // empreinte fournie par GitHub
        if (sha) $('sha-win').textContent = sha[1].toLowerCase();
        else $('sha-win').innerHTML = `Voir <a href="https://github.com/${depot}/releases/latest/download/SHA256SUMS.txt">SHA256SUMS.txt</a>`;
      } else { desactiver($('lien-win'), 'Bientôt disponible'); $('meta-win').textContent = ''; }

      if (macArm || macX64) {
        const principal = macArm || macX64;
        activer($('lien-mac'), principal.browser_download_url, macArm ? 'Télécharger (Apple Silicon)' : 'Télécharger pour Mac');
        const autre = macArm && macX64 ? ` · <a href="${esc(macX64.browser_download_url)}" download>version Intel (${mo(macX64.size)})</a>` : '';
        $('meta-mac').innerHTML = `Version ${esc(v)} · ${mo(principal.size)} · .dmg${autre}`;
      } else { desactiver($('lien-mac'), 'Bientôt disponible'); $('meta-mac').textContent = 'La version macOS sera publiée prochainement.'; }

      const ici = estMac ? (macArm || macX64) : win;
      (estMac ? $('dl-mac') : $('dl-win')).classList.add('recommande');
      if (ici && !estMobile) activer($('hero-dl'), ici === win && win.name === FICHIER ? direct : ici.browser_download_url, 'Télécharger ShortMaker');
      else { $('hero-dl').href = '#telecharger'; $('hero-dl').removeAttribute('download'); $('hero-dl').textContent = 'Télécharger ShortMaker'; }
      $('hero-info').textContent = `Version ${v}${win ? ' · ' + mo(win.size) : ''} · Windows 10 et 11${macArm || macX64 ? ' · macOS' : ''} · gratuit · sans compte`;
      $('notes-version').textContent = v;
      $('notes').innerHTML = notesHtml(rel.body) || 'Pas de notes pour cette version.';
      $('pied-version').textContent = 'version ' + v;
    })
    .catch(() => {
      // API indisponible (limite de requêtes, réseau) : le bouton Windows garde l'URL directe ; rien n'est inventé.
      activer($('lien-mac'), pageVersions, 'Voir les téléchargements');
      $('lien-mac').removeAttribute('download');
      $('meta-win').textContent = 'Dernière version · Windows 10 et 11 (64 bits)';
      $('notes').innerHTML = `Les notes sont sur <a href="${pageVersions}">la page de la dernière version</a>.`;
    });
})();

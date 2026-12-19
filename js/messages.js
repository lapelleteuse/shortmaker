/* Page privée « Mes messages » : lecture des problèmes et idées rangés dans Firebase. Seul le compte de l'équipe
   (config.js : equipe) peut les lire : les règles de la base refusent tout autre compte, même si cette page est ouverte. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const cfg = window.SHORTMAKER_SITE || {}, etat = $('#msg-etat');
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dire = (t, sorte) => { etat.textContent = t || ''; etat.className = 'form-etat' + (sorte ? ' ' + sorte : ''); };
  if (!cfg.firebase || !window.SMCompte) { $('#msg-acces').hidden = false; $('#msg-acces-texte').textContent = 'Les comptes ne sont pas encore reliés.'; return; }
  const C = window.SMCompte; C.init(cfg.firebase);
  let tous = [], filtre = 'tous';
  const quand = (d) => d ? d.toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) : '';
  const lienSur = (u) => /^https:\/\//i.test(u || '') ? u : '';

  const rendre = () => {
    const liste = tous.filter((m) => filtre === 'tous' || (filtre === 'atraiter' ? !m.traite : m.type === filtre));
    $('#msg-compte').textContent = `${tous.filter((m) => !m.traite).length} à traiter · ${tous.length} au total`;
    $('#msg-liste').innerHTML = liste.length ? liste.map((m) => {
      const v = lienSur(m.video);
      return `<article class="carte msg${m.traite ? ' traite' : ''}" data-id="${esc(m.id)}">
        <div class="msg-tete"><span class="type ${m.type === 'idee' ? 'idee' : 'bug'}">${m.type === 'idee' ? '💡 Idée' : '🐞 Problème'}</span>
          <span>${esc(quand(m.date))}</span><span class="qui">${esc(m.nom || '')}${m.nom && m.email ? ' · ' : ''}${esc(m.email || '')}</span>
          ${m.systeme ? `<span>${esc(m.systeme)}${m.version ? ' · v' + esc(m.version) : ''}</span>` : ''}${m.traite ? '<span>✓ Traité</span>' : ''}</div>
        <h3>${esc(m.texte || m.resume || '')}</h3>
        ${m.details ? `<p class="det">${esc(m.details)}</p>` : ''}
        ${(m.images || []).length ? `<div class="msg-imgs">${m.images.filter((d) => /^data:image\/(jpeg|png|webp);base64,/.test(d)).map((d, i) => `<a href="#" data-voir="${i}" aria-label="Agrandir l'image ${i + 1}"><img src="${d}" alt="Capture ${i + 1}"></a>`).join('')}</div>` : ''}
        ${v ? `<p class="det">🎬 Vidéo : <a href="${esc(v)}" target="_blank" rel="noopener noreferrer">${esc(v)}</a></p>` : ''}
        <div class="msg-bas"><span>${esc((m.navigateur || '').slice(0, 90))}</span><span class="sp"></span>
          ${m.email ? `<button type="button" data-repondre="${esc(m.email)}">Copier l'e-mail</button>` : ''}
          <button type="button" data-traiter>${m.traite ? 'Remettre à traiter' : 'Marquer comme traité'}</button>
          <button type="button" class="danger" data-effacer>Supprimer</button></div>
      </article>`;
    }).join('') : `<div class="carte msg-vide">${tous.length ? 'Aucun message dans ce filtre.' : 'Aucun message pour le moment.'}</div>`;
  };
  const charger = async () => {
    dire('Chargement…');
    try { tous = await C.lister(200); dire(''); rendre(); }
    catch (e) { dire(e && e.code === 'permission-denied' ? 'La base refuse la lecture : vérifie que les nouvelles règles de sécurité sont publiées dans Firebase.' : 'Impossible de charger les messages. Réessaie dans un instant.', 'ko'); }
  };

  $$('[data-filtre]').forEach((b) => b.addEventListener('click', () => { filtre = b.dataset.filtre; $$('[data-filtre]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); rendre(); }));
  $('#msg-recharger').addEventListener('click', charger);
  $('#msg-google').addEventListener('click', async () => { try { await C.google(); } catch (e) { dire(C.traduire(e), 'ko'); } });
  $('#msg-sortie').addEventListener('click', () => C.deconnecter());
  $('#msg-liste').addEventListener('click', async (e) => {
    const carte = e.target.closest('.msg'); if (!carte) return;
    const m = tous.find((x) => x.id === carte.dataset.id); if (!m) return;
    const voir = e.target.closest('[data-voir]');
    if (voir) { e.preventDefault(); const v = document.createElement('div'); v.className = 'visionneuse'; v.innerHTML = `<img src="${m.images[+voir.dataset.voir]}" alt="">`; v.addEventListener('click', () => v.remove()); document.body.appendChild(v); return; }
    if (e.target.closest('[data-repondre]')) { try { await navigator.clipboard.writeText(m.email); dire('Adresse copiée : ' + m.email, 'ok'); } catch (err) { dire(m.email); } return; }
    if (e.target.closest('[data-traiter]')) { try { await C.marquerRetour(m.id, !m.traite); m.traite = !m.traite; rendre(); } catch (err) { dire('Modification refusée.', 'ko'); } return; }
    if (e.target.closest('[data-effacer]')) {
      if (!confirm('Supprimer définitivement ce message ?')) return;
      try { await C.effacerRetour(m.id); tous = tous.filter((x) => x.id !== m.id); rendre(); dire('Message supprimé.', 'ok'); } catch (err) { dire('Suppression refusée.', 'ko'); }
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const v = $('.visionneuse'); if (v) v.remove(); } });

  C.surUtilisateur((u) => {
    const equipe = u && cfg.equipe && (u.email || '').toLowerCase() === cfg.equipe.toLowerCase();
    $('#msg-zone').hidden = !equipe; $('#msg-acces').hidden = !!equipe;
    $('#msg-sortie').hidden = !u; $('#msg-google').hidden = !!u;
    if (equipe) { $('#msg-chapo').textContent = 'Connecté en tant que ' + u.email + '.'; charger(); }
    else { tous = []; $('#msg-liste').innerHTML = ''; $('#msg-acces-texte').textContent = u ? `Le compte ${u.email} n'a pas accès à cette page.` : "Cette page est réservée à l'équipe de ShortMaker."; }
  });
})();

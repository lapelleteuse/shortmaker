/* Page Contact : formulaire « Signaler un problème » / « Proposer une idée », réservé aux personnes connectées.
   Le message est rangé dans Firebase (seul un compte connecté peut écrire) et une copie part par e-mail (Web3Forms).
   Sans configuration Firebase dans config.js, le formulaire s'affiche mais n'envoie rien : il le dit clairement. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const cfg = window.SHORTMAKER_SITE || {};
  const form = $('#formulaire'); if (!form) return;
  const titre = $('#form-titre'), etat = $('#form-etat'), bouton = $('#form-envoyer');
  let type = 'bug';

  // adresse e-mail directe (si configurée)
  // adresse e-mail directe : un clic la copie (pas d'ouverture forcée d'une messagerie)
  if (cfg.contact) {
    const m = $('#lien-mail'), txt = m.querySelector('span'), t = $('#contact-temporaire'); if (t) t.remove();
    m.removeAttribute('aria-disabled'); m.href = 'mailto:' + cfg.contact; m.setAttribute('role', 'button');
    m.title = "Cliquer pour copier l'adresse"; txt.textContent = cfg.contact;
    const aide = document.createElement('span'); aide.className = 'copie-etat'; aide.setAttribute('role', 'status'); aide.setAttribute('aria-live', 'polite');
    aide.textContent = "Clique sur l'adresse pour la copier."; m.after(aide);
    const copier = async () => {
      try { await navigator.clipboard.writeText(cfg.contact); }
      catch (e) {                                                           // navigateur sans presse-papiers moderne
        const z = document.createElement('textarea'); z.value = cfg.contact; z.style.position = 'fixed'; z.style.opacity = '0'; document.body.appendChild(z); z.select();
        const ok = document.execCommand && document.execCommand('copy'); z.remove(); if (!ok) throw e;
      }
    };
    let minuterie = 0;
    m.addEventListener('click', async (e) => {
      e.preventDefault();
      try { await copier(); txt.textContent = 'Adresse copiée !'; aide.textContent = cfg.contact + ' est dans ton presse-papiers : colle-la dans ta messagerie.'; m.classList.add('copiee'); }
      catch (err) { aide.textContent = 'Copie impossible ici : sélectionne l’adresse ci-dessus.'; }
      clearTimeout(minuterie); minuterie = setTimeout(() => { txt.textContent = cfg.contact; m.classList.remove('copiee'); }, 2200);
    });
  }

  // système détecté automatiquement (modifiable)
  const ua = navigator.userAgent || '', sel = form.elements.systeme;
  if (/Mac/.test(navigator.platform || ua) && !/iPhone|iPad/.test(ua)) sel.value = 'macOS';
  else if (/Windows NT 10/.test(ua)) sel.value = 'Windows 11';   // Windows 10 et 11 se présentent pareil : 11 par défaut, à corriger au besoin
  else if (!/Windows/.test(ua)) sel.value = 'Autre';

  const champs = $('#form-champs'), verrou = $('#verrou'), bandeau = $('#compte-bandeau');
  let utilisateur;                                                         // undefined = on ne sait pas encore, null = pas connecté
  const ancre = () => (type === 'idee' ? 'idee' : 'probleme');
  const versCompte = (creer) => 'compte.html?' + (creer ? 'creer=1&' : '') + 'retour=' + encodeURIComponent('contact.html#' + ancre());
  const majLiens = () => { $('#verrou-connexion').href = versCompte(false); $('#verrou-creer').href = versCompte(true); };

  const choisir = (t, defiler) => {
    type = t === 'idee' ? 'idee' : 'bug';
    $$('.choix [data-type]', form).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.type === type)));
    $$('[data-pour]', form).forEach((d) => { d.hidden = d.dataset.pour !== type; });
    titre.textContent = type === 'bug' ? 'Signaler un problème' : 'Proposer une idée';
    etat.textContent = ''; etat.className = 'form-etat';
    $$('.champ.erreur', form).forEach((c) => c.classList.remove('erreur'));
    majLiens();
    if (defiler) { form.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      if (utilisateur) setTimeout(() => form.elements[type === 'bug' ? 'probleme' : 'idee'].focus({ preventScroll: true }), 450); }
  };
  $$('.choix [data-type]', form).forEach((b) => b.addEventListener('click', () => choisir(b.dataset.type)));
  // vouloir écrire sans être connecté = direction la page de connexion, automatiquement
  const vouloirEcrire = (t) => { choisir(t, false); if (cfg.firebase && utilisateur === null) { location.href = versCompte(false); return true; } choisir(t, true); return false; };
  $$('[data-type-retour]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); history.replaceState(null, '', '#' + (a.dataset.typeRetour === 'idee' ? 'idee' : 'probleme')); vouloirEcrire(a.dataset.typeRetour); }));
  const depuisAdresse = () => { if (location.hash === '#idee') vouloirEcrire('idee'); else if (location.hash === '#probleme') vouloirEcrire('bug'); };
  addEventListener('hashchange', depuisAdresse);
  majLiens();

  // lien GitHub, en secours, pour ceux qui ont un compte GitHub
  if (cfg.depot) $('#form-github').innerHTML = `Tu as un compte GitHub ? Tu peux aussi <a href="https://github.com/${cfg.depot}/issues" target="_blank" rel="noopener">écrire sur GitHub</a>.`;

  const bloquer = (texte) => { champs.disabled = true; bouton.disabled = true; bouton.setAttribute('aria-disabled', 'true'); if (texte) bouton.querySelector('span').textContent = texte; };
  const ouvrir = () => { champs.disabled = false; bouton.disabled = false; bouton.removeAttribute('aria-disabled'); bouton.querySelector('span').textContent = 'Envoyer'; };

  // comptes pas encore reliés : rien n'est envoyé, et on le dit
  if (!cfg.firebase || !window.SMCompte) {
    bloquer('Envoi bientôt disponible');
    const t = document.createElement('span'); t.className = 'temporaire'; t.textContent = 'Élément temporaire : comptes à relier (configuration Firebase dans config.js)';
    $('.form-pied', form).appendChild(t);
    setTimeout(depuisAdresse, 60);
    return;
  }
  const C = window.SMCompte; C.init(cfg.firebase);
  bloquer('Chargement…');
  let premier = true;
  C.surUtilisateur((u) => {
    utilisateur = u || null;
    verrou.hidden = !!u; bandeau.hidden = !u; $('.form-pied', form).hidden = !u;
    if (u) { $('#bandeau-email').textContent = u.email || u.displayName || 'ton compte'; ouvrir(); }
    else bloquer('Connecte-toi pour envoyer');
    if (premier) { premier = false; depuisAdresse(); }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.elements.botcheck.checked) return;                              // robot : on ignore sans rien dire
    const u = C.utilisateur(); if (!u) { location.href = versCompte(false); return; }
    const f = form.elements, val = (n) => (f[n].value || '').trim();
    const principal = type === 'bug' ? 'probleme' : 'idee';
    $$('.champ.erreur', form).forEach((c) => c.classList.remove('erreur'));
    if (val(principal).length < 5) {
      f[principal].closest('.champ').classList.add('erreur'); f[principal].focus();
      etat.textContent = type === 'bug' ? 'Décris le problème en quelques mots.' : 'Décris ton idée en quelques mots.'; etat.className = 'form-etat ko'; return;
    }
    const resume = val(principal).replace(/\s+/g, ' ').slice(0, 70);
    const donnees = type === 'bug'
      ? { 'Type': 'Problème', 'Ce qui s\'est passé': val('probleme'), 'Comment le reproduire': val('etapes') || '—', 'Système': val('systeme'), 'Version': val('version') || 'non précisée' }
      : { 'Type': 'Idée', 'Idée': val('idee'), 'Pourquoi ce serait utile': val('utilite') || '—' };

    bouton.disabled = true; bouton.setAttribute('aria-busy', 'true'); etat.textContent = 'Envoi…'; etat.className = 'form-etat';
    try {
      // 1) rangé dans la base (refusé si la personne n'est pas connectée)
      await C.enregistrer({
        type, resume,
        texte: type === 'bug' ? val('probleme') : val('idee'),
        details: type === 'bug' ? val('etapes') : val('utilite'),
        systeme: type === 'bug' ? val('systeme') : '', version: type === 'bug' ? val('version') : '',
        navigateur: ua.slice(0, 200),
      });
      // 2) copie par e-mail à l'équipe (si elle échoue, le message est quand même enregistré)
      if (cfg.formulaire) {
        fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ access_key: cfg.formulaire, subject: `[ShortMaker] ${type === 'bug' ? 'Problème' : 'Idée'} : ${resume}`, from_name: 'Site ShortMaker',
            ...donnees, 'Compte': (u.displayName ? u.displayName + ' · ' : '') + (u.email || u.uid), 'Navigateur': ua.slice(0, 200),
            ...(u.email ? { email: u.email, replyto: u.email } : {}), botcheck: false }) }).catch(() => {});
      }
      form.reset(); choisir(type);
      etat.textContent = (type === 'bug' ? 'Merci ! Ton signalement est bien envoyé.' : 'Merci ! Ton idée est bien envoyée.') + (u.email ? ' Si besoin, on te répondra à ' + u.email + '.' : '');
      etat.className = 'form-etat ok';
    } catch (err) {
      etat.textContent = err && err.code === 'permission-denied' ? 'Envoi refusé : reconnecte-toi puis réessaie.' : "L'envoi n'a pas marché (connexion ou service indisponible). Ton texte est toujours là : réessaie dans un instant.";
      etat.className = 'form-etat ko';
    } finally { bouton.disabled = false; bouton.removeAttribute('aria-busy'); }
  });
})();

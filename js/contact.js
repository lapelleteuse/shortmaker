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
  // --- captures d'écran : 3 au maximum, allégées dans le navigateur (≈ 200 Ko chacune) avant d'être rangées avec le message
  const MAX_IMG = 3, POIDS_MAX = 220000;
  let images = [];                                                          // [{ nom, data (data:image/jpeg;base64,...) }]
  const listeImg = $('#pj-liste'), entreeImg = $('#pj-images'), zone = $('#pj-zone');
  const majImages = () => {
    listeImg.innerHTML = images.map((im, i) => `<figure><img src="${im.data}" alt="Capture ${i + 1}"><button type="button" data-retirer="${i}" aria-label="Retirer cette image">×</button></figure>`).join('');
    zone.classList.toggle('pleine', images.length >= MAX_IMG);
    zone.querySelector('b').textContent = images.length >= MAX_IMG ? '3 images ajoutées (maximum)' : images.length ? 'Ajouter une autre image' : 'Ajouter des images';
  };
  const alleger = (fichier) => new Promise((ok, ko) => {
    const url = URL.createObjectURL(fichier), img = new Image();
    img.onload = () => {
      let cote = 1600, qualite = 0.82, data = '';
      for (let essai = 0; essai < 8; essai++) {
        const k = Math.min(1, cote / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        data = c.toDataURL('image/jpeg', qualite);
        if (data.length * 0.75 <= POIDS_MAX) break;
        if (qualite > 0.55) qualite -= 0.12; else cote = Math.round(cote * 0.8);
      }
      URL.revokeObjectURL(url); ok(data);
    };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error('image illisible')); };
    img.src = url;
  });
  const ajouterImages = async (fichiers) => {
    const liste = [...fichiers].filter((f) => /^image\//.test(f.type));
    if (!liste.length) return;
    let refus = 0;
    for (const f of liste) {
      if (images.length >= MAX_IMG) { refus++; continue; }
      if (f.size > 25e6) { refus++; continue; }
      try { images.push({ nom: (f.name || 'capture').slice(0, 80), data: await alleger(f) }); } catch (e) { refus++; }
    }
    majImages();
    if (refus) { etat.textContent = images.length >= MAX_IMG ? '3 images au maximum : les autres n’ont pas été ajoutées.' : 'Une image n’a pas pu être lue.'; etat.className = 'form-etat ko'; }
  };
  entreeImg.addEventListener('change', () => { ajouterImages(entreeImg.files); entreeImg.value = ''; });
  listeImg.addEventListener('click', (e) => { const b = e.target.closest('[data-retirer]'); if (b) { images.splice(+b.dataset.retirer, 1); majImages(); } });
  ['dragenter', 'dragover'].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add('survol'); }));
  ['dragleave', 'drop'].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove('survol'); }));
  zone.addEventListener('drop', (e) => { if (!champs.disabled) ajouterImages(e.dataTransfer.files); });
  document.addEventListener('paste', (e) => {                                // Ctrl + V d'une capture d'écran, n'importe où dans le formulaire
    if (champs.disabled || !form.contains(document.activeElement) && document.activeElement !== document.body) return;
    const f = [...(e.clipboardData && e.clipboardData.files || [])].filter((x) => /^image\//.test(x.type));
    if (f.length) { e.preventDefault(); ajouterImages(f); }
  });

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
    const video = val('video');
    if (video && !/^https:\/\/\S+\.\S+/i.test(video)) {
      f.video.closest('.champ').classList.add('erreur'); f.video.focus();
      etat.textContent = 'Le lien de la vidéo doit commencer par https:// (copie-le depuis YouTube, Google Drive ou WeTransfer).'; etat.className = 'form-etat ko'; return;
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
        images: images.map((im) => im.data), video,
      });
      // 2) copie par e-mail à l'équipe (si elle échoue, le message est quand même enregistré)
      if (cfg.formulaire) {
        fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ access_key: cfg.formulaire, subject: `[ShortMaker] ${type === 'bug' ? 'Problème' : 'Idée'} : ${resume}`, from_name: 'Site ShortMaker',
            ...donnees,
            'Pièces jointes': (images.length ? `${images.length} image${images.length > 1 ? 's' : ''} (à voir sur ta page « Mes messages » : https://shortmaker.de/messages.html)` : 'aucune image') + (video ? ` · vidéo : ${video}` : ''),
            'Compte': (u.displayName ? u.displayName + ' · ' : '') + (u.email || u.uid), 'Navigateur': ua.slice(0, 200),
            ...(u.email ? { email: u.email, replyto: u.email } : {}), botcheck: false }) }).catch(() => {});
      }
      form.reset(); images = []; majImages(); choisir(type);
      etat.textContent = (type === 'bug' ? "Merci ! Ton signalement a bien été envoyé à l'équipe ShortMaker." : "Merci ! Ton idée a bien été envoyée à l'équipe ShortMaker.") + (u.email ? " Si on a besoin de plus d'infos, on t'écrira à " + u.email + '.' : '');
      etat.className = 'form-etat ok';
    } catch (err) {
      etat.textContent = err && err.code === 'permission-denied' ? 'Envoi refusé : reconnecte-toi puis réessaie.' : "L'envoi n'a pas marché (connexion ou service indisponible). Ton texte est toujours là : réessaie dans un instant.";
      etat.className = 'form-etat ko';
    } finally { bouton.disabled = false; bouton.removeAttribute('aria-busy'); }
  });
})();

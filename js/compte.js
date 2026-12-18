/* Page « Mon compte » : connexion (Google ou e-mail), création de compte, mot de passe oublié, déconnexion, suppression.
   ?retour=contact.html#probleme : une fois connecté, on renvoie la personne là où elle voulait écrire. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const cfg = window.SHORTMAKER_SITE || {};
  const etat = $('#compte-etat'), charge = $('#compte-chargement');
  const dire = (t, sorte) => { etat.textContent = t || ''; etat.className = 'form-etat' + (sorte ? ' ' + sorte : ''); };
  // retour autorisé : une page de ce site seulement (jamais une adresse extérieure)
  const brut = new URLSearchParams(location.search).get('retour') || '';
  const retour = /^[a-z0-9-]+\.html(#[a-z]+)?$/.test(brut) ? brut : '';

  if (!cfg.firebase || !window.SMCompte) {
    charge.innerHTML = '<span class="temporaire">Élément temporaire : comptes à relier (configuration Firebase dans config.js)</span>';
    return;
  }
  const C = window.SMCompte; C.init(cfg.firebase);

  let onglet = 'connexion';
  const form = $('#form-compte'), bouton = $('#btn-compte');
  const choisir = (o) => {
    onglet = o === 'inscription' ? 'inscription' : 'connexion';
    $$('[data-onglet]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.onglet === onglet)));
    $$('[data-pour-onglet]').forEach((el) => { el.hidden = el.dataset.pourOnglet !== onglet; });
    bouton.querySelector('span').textContent = onglet === 'inscription' ? 'Créer mon compte' : 'Se connecter';
    form.elements.mdp.autocomplete = onglet === 'inscription' ? 'new-password' : 'current-password';
    dire('');
  };
  $$('[data-onglet]').forEach((b) => b.addEventListener('click', () => choisir(b.dataset.onglet)));
  if (new URLSearchParams(location.search).get('creer') === '1') choisir('inscription');

  const occupe = (oui) => { $$('#boite-compte button').forEach((b) => { b.disabled = oui; }); };
  const essai = async (f) => { occupe(true); dire('Un instant…'); try { await f(); } catch (e) { dire(C.traduire(e), 'ko'); } finally { occupe(false); } };

  $('#btn-google').addEventListener('click', () => essai(() => C.google()));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = form.elements.email.value.trim(), mdp = form.elements.mdp.value, nom = form.elements.nom.value.trim();
    if (!email || !form.elements.email.checkValidity()) { dire("Entre une adresse e-mail valide.", 'ko'); form.elements.email.focus(); return; }
    if (onglet === 'inscription' && mdp.length < 8) { dire('Mot de passe trop court : au moins 8 caractères.', 'ko'); form.elements.mdp.focus(); return; }
    if (!mdp) { dire('Entre ton mot de passe.', 'ko'); form.elements.mdp.focus(); return; }
    essai(() => (onglet === 'inscription' ? C.inscrire(email, mdp, nom) : C.connecter(email, mdp)));
  });
  $('#btn-oubli').addEventListener('click', () => {
    const email = form.elements.email.value.trim();
    if (!email || !form.elements.email.checkValidity()) { dire("Écris d'abord ton adresse e-mail ci-dessus, puis reclique sur « Mot de passe oublié ? ».", 'ko'); form.elements.email.focus(); return; }
    essai(async () => { await C.oubli(email); dire('Si un compte existe avec cette adresse, un e-mail pour choisir un nouveau mot de passe vient de partir.', 'ok'); });
  });
  $('#btn-sortie').addEventListener('click', () => essai(async () => { await C.deconnecter(); dire('Tu es déconnecté.', 'ok'); }));
  $('#btn-supprimer').addEventListener('click', () => {
    if (!confirm('Supprimer définitivement ton compte ShortMaker ? Cette action est irréversible.')) return;
    const u = C.utilisateur(); const google = u && u.providerData.some((p) => p.providerId === 'google.com');
    essai(async () => {
      try { await C.supprimer(); }
      catch (e) {
        if (e.code !== 'auth/requires-recent-login' || google) throw e;
        const mdp = prompt('Par sécurité, entre ton mot de passe pour confirmer la suppression :');
        if (!mdp) { dire('Suppression annulée.'); return; }
        await C.supprimer(mdp);
      }
      dire('Ton compte est supprimé.', 'ok');
    });
  });

  C.surUtilisateur((u) => {
    charge.hidden = true;
    $('#vue-anonyme').hidden = !!u; $('#vue-connecte').hidden = !u;
    if (u) {
      if (retour) { dire('Connecté ! Retour au formulaire…', 'ok'); setTimeout(() => location.replace(retour), 500); return; }
      $('#compte-nom').textContent = u.displayName || 'Connecté'; $('#compte-email').textContent = u.email || '';
      $('#compte-chapo').textContent = 'Tu es connecté : tu peux signaler un problème ou proposer une idée.';
    } else if (retour) {
      $('#compte-chapo').textContent = 'Connecte-toi ou crée ton compte gratuit pour écrire. Tu reviendras ensuite directement au formulaire.';
    }
  });
})();

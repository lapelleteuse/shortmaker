/* ShortMaker — comportements communs à toutes les pages : menu, apparitions au défilement, halo du curseur,
   boutons de téléchargement (vrais fichiers de la dernière version publiée sur GitHub, jamais de lien fictif). */
(function () {
  'use strict';
  const SM = window.SM = window.SM || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  SM.$ = $; SM.$$ = $$;
  SM.lent = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  SM.tactile = window.matchMedia('(hover: none)').matches;

  // en-tête : fond plus opaque après le haut de page
  const ent = $('.entete');
  const majEntete = () => ent && ent.classList.toggle('defile', window.scrollY > 30);
  majEntete(); addEventListener('scroll', majEntete, { passive: true });

  // menu mobile
  const burger = $('#burger'), nav = $('#nav');
  if (burger && nav) {
    burger.addEventListener('click', () => { const o = nav.classList.toggle('ouvert'); burger.setAttribute('aria-expanded', String(o)); });
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) { nav.classList.remove('ouvert'); burger.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('ouvert')) { nav.classList.remove('ouvert'); burger.setAttribute('aria-expanded', 'false'); burger.focus(); } });
  }

  // titres découpés en mots qui montent un par un
  $$('.mots').forEach((el) => {
    if (el.dataset.pret) return; el.dataset.pret = 1;
    let i = 0;
    const couper = (n) => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((m) => {
          if (!m) return;
          if (/^\s+$/.test(m)) { f.appendChild(document.createTextNode(m)); return; }
          const o = document.createElement('span'); o.className = 'mot';
          const d = document.createElement('span'); d.textContent = m; d.style.setProperty('--i', i++); o.appendChild(d); f.appendChild(o);
        });
        n.replaceWith(f);
      } else if (n.nodeType === 1 && !n.classList.contains('mot')) {
        if (n.classList.contains('degrade')) {          // un mot en dégradé reste d'un seul tenant (le dégradé couvre tout le groupe)
          const o = document.createElement('span'); o.className = 'mot'; n.replaceWith(o);
          const d = document.createElement('span'); d.style.setProperty('--i', i++); d.appendChild(n); o.appendChild(d);
        } else Array.from(n.childNodes).forEach(couper);
      }
    };
    Array.from(el.childNodes).forEach(couper);
  });

  // apparitions au défilement
  const cibles = $$('[data-revele], .mots');
  if ('IntersectionObserver' in window && !SM.lent) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    cibles.forEach((c) => io.observe(c));
  } else cibles.forEach((c) => c.classList.add('vu'));

  // halo qui suit le curseur + reflets sur les boutons et les cartes
  if (!SM.tactile && !SM.lent) {
    const halo = document.createElement('div'); halo.className = 'halo'; halo.setAttribute('aria-hidden', 'true'); document.body.appendChild(halo);
    let hx = -999, hy = -999, x = hx, y = hy, raf = 0;
    const suivre = () => { x += (hx - x) * 0.14; y += (hy - y) * 0.14; halo.style.setProperty('--hx', x + 'px'); halo.style.setProperty('--hy', y + 'px'); raf = Math.abs(hx - x) + Math.abs(hy - y) > 0.5 ? requestAnimationFrame(suivre) : 0; };
    addEventListener('pointermove', (e) => { hx = e.clientX; hy = e.clientY; if (!raf) raf = requestAnimationFrame(suivre); }, { passive: true });
    document.addEventListener('pointermove', (e) => {
      const el = e.target.closest && e.target.closest('.btn, .carte');
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }

  // ------------------------------------------------------------ téléchargement
  const cfg = window.SHORTMAKER_SITE || {};
  const FICHIER = 'ShortMaker-Setup.exe';
  const estWindows = /Win/.test(navigator.platform || navigator.userAgent) && !/Android|iPhone|iPad/i.test(navigator.userAgent);
  SM.depot = cfg.depot || null;
  SM.lienDirect = SM.depot ? `https://github.com/${SM.depot}/releases/latest/download/${FICHIER}` : null;
  SM.estWindows = estWindows;
  // Les boutons « data-dl » ouvrent un petit menu : on choisit Windows ou Mac.
  // Sans JavaScript, ils mènent simplement à la page Téléchargement.
  const ICO_WIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 5.5 10.5 4.5v7H3zM11.5 4.3 21 3v8.5h-9.5zM3 12.5h7.5v7L3 18.5zM11.5 12.5H21V21l-9.5-1.3z"/></svg>';
  const ICO_MAC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z"/><path d="M10 2c1 .5 2 2 2 5"/></svg>';
  const estMac = /Mac/.test(navigator.platform || navigator.userAgent) && !/iPhone|iPad/i.test(navigator.userAgent);
  let menuDl = null, boutonOuvert = null;
  const fermerMenuDl = (rendreFocus) => {
    if (!menuDl || menuDl.hidden) return;
    menuDl.hidden = true;
    if (boutonOuvert) { boutonOuvert.setAttribute('aria-expanded', 'false'); if (rendreFocus) boutonOuvert.focus(); }
    boutonOuvert = null;
  };
  const construireMenuDl = () => {
    const pageDl = $('[data-dl]') ? ($('[data-dl]').dataset.page || 'telechargement.html') : 'telechargement.html';
    menuDl = document.createElement('div');
    menuDl.className = 'menu-dl'; menuDl.id = 'menu-dl'; menuDl.setAttribute('role', 'menu'); menuDl.hidden = true;
    menuDl.innerHTML =
      `<a role="menuitem" class="choix-os" data-os="win" href="${SM.lienDirect || pageDl}"${SM.lienDirect ? ' download' : ''}>${ICO_WIN}<span><b>Windows</b><small>Windows 10 et 11 · 64 bits</small></span>${estWindows ? '<em>Ton ordinateur</em>' : ''}</a>` +
      `<a role="menuitem" class="choix-os" data-os="mac" href="${pageDl}">${ICO_MAC}<span><b>macOS</b><small>Vérification…</small></span>${estMac ? '<em>Ton ordinateur</em>' : ''}</a>` +
      `<a role="menuitem" class="menu-dl-plus" href="${pageDl}">Configuration et notes de version →</a>`;
    document.body.appendChild(menuDl);
    const mac = menuDl.querySelector('[data-os="mac"]');
    const pasEncore = () => {
      mac.classList.add('indispo'); mac.setAttribute('aria-disabled', 'true'); mac.removeAttribute('href'); mac.tabIndex = -1;
      mac.querySelector('small').textContent = 'Bientôt disponible';
    };
    // La version Mac n'est proposée que si la dernière version publiée contient vraiment un fichier .dmg.
    SM.derniereVersion().then((rel) => {
      const actifs = (rel && rel.assets) || [];
      const dmg = actifs.find((a) => /arm64.*\.dmg$/i.test(a.name)) || actifs.find((a) => /\.dmg$/i.test(a.name));
      if (dmg) { mac.href = dmg.browser_download_url; mac.setAttribute('download', ''); mac.querySelector('small').textContent = /arm64/i.test(dmg.name) ? 'Apple Silicon (M1 et plus)' : 'Télécharger pour Mac'; }
      else pasEncore();
      if (rel && !actifs.some((a) => /\.exe$/i.test(a.name))) { const w = menuDl.querySelector('[data-os="win"]'); w.href = pageDl; w.removeAttribute('download'); }
    }).catch(() => { mac.querySelector('small').textContent = 'Voir la page Téléchargement'; });
    menuDl.addEventListener('click', (e) => {
      const a = e.target.closest('a');
      if (!a || a.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
      fermerMenuDl(false);
    });
    menuDl.addEventListener('keydown', (e) => {
      const items = [...menuDl.querySelectorAll('a:not([aria-disabled="true"])')];
      const i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      else if (e.key === 'Tab') fermerMenuDl(false);
    });
    document.addEventListener('click', (e) => { if (menuDl.hidden || e.target.closest('#menu-dl, [data-dl]')) return; fermerMenuDl(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fermerMenuDl(true); });
    window.addEventListener('resize', () => fermerMenuDl(false));
    window.addEventListener('scroll', () => { if (boutonOuvert) placerMenuDl(boutonOuvert); }, { passive: true });
  };
  const placerMenuDl = (bouton) => {
    const r = bouton.getBoundingClientRect(), l = menuDl.offsetWidth, h = menuDl.offsetHeight, m = 10;
    let x = r.left + r.width / 2 - l / 2;
    x = Math.max(m, Math.min(x, innerWidth - l - m));
    let y = r.bottom + 10;
    if (y + h > innerHeight - m && r.top - h - 10 > m) y = r.top - h - 10;   // pas de place en dessous : on l'ouvre au-dessus
    menuDl.style.left = x + 'px'; menuDl.style.top = y + 'px';
  };
  $$('[data-dl]').forEach((a) => {
    a.href = a.dataset.page || 'telechargement.html';
    a.setAttribute('aria-haspopup', 'menu'); a.setAttribute('aria-expanded', 'false'); a.setAttribute('aria-controls', 'menu-dl');
    a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;   // ouverture dans un nouvel onglet : on laisse faire
      e.preventDefault();
      if (!menuDl) construireMenuDl();
      if (boutonOuvert === a) { fermerMenuDl(false); return; }
      fermerMenuDl(false);
      menuDl.hidden = false; boutonOuvert = a; a.setAttribute('aria-expanded', 'true');
      placerMenuDl(a);
      if (e.detail === 0) menuDl.querySelector('a').focus();   // ouvert au clavier : le focus va dans le menu
    });
  });

  // Dernière version publiée (lue une fois, partagée par les pages qui l'affichent)
  SM.derniereVersion = () => {
    if (!SM.depot) return Promise.resolve(null);
    if (SM._version) return SM._version;
    SM._version = fetch(`https://api.github.com/repos/${SM.depot}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } })
      .then((r) => (r.status === 404 ? null : r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    return SM._version;
  };
  $$('[data-version]').forEach((el) => SM.derniereVersion().then((rel) => {
    if (rel && rel.tag_name) el.textContent = (el.dataset.version || '') + String(rel.tag_name).replace(/^v/, '');
  }).catch(() => {}));

  // Bulles « Essaie ! » : quand une démonstration interactive est à l'écran, une petite bulle invite à la tester.
  // Texte « souris|tactile ». Elle se cache quand on fait défiler plus loin et revient quand on repasse dessus,
  // tant que la personne n'a pas essayé la démo (ou fermé la bulle avec la croix). Mémorisé pour la visite.
  (() => {
    const hotes = $$('[data-astuce]'); if (!hotes.length || !('IntersectionObserver' in window)) return;
    const souris = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const MAIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 11V6a2 2 0 0 0-4 0"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>';
    const cle = (h, i) => 'astuce:' + location.pathname + ':' + (h.id || i);
    const deja = (k) => { try { return sessionStorage.getItem(k) === '1'; } catch (e) { return false; } };
    const noter = (k) => { try { sessionStorage.setItem(k, '1'); } catch (e) {} };
    hotes.forEach((h, i) => {
      const k = cle(h, i); if (deja(k)) return;
      const [txtSouris, txtTactile] = h.dataset.astuce.split('|');
      let bulle = null, attente = 0, fini = false;
      const creer = () => {
        bulle = document.createElement('div');
        bulle.className = 'astuce' + (h.dataset.astucePos === 'dessus' ? ' dessus' : '');
        bulle.setAttribute('role', 'note');
        bulle.innerHTML = MAIN + '<span></span><button type="button" aria-label="Fermer l\'astuce">×</button>';
        bulle.querySelector('span').textContent = souris ? txtSouris : (txtTactile || txtSouris);
        bulle.querySelector('button').addEventListener('click', (e) => { e.stopPropagation(); fermer(); });
        bulle.addEventListener('pointerdown', (e) => e.stopPropagation());
        h.appendChild(bulle);
      };
      const montrer = () => { if (fini) return; if (!bulle) creer(); requestAnimationFrame(() => requestAnimationFrame(() => bulle && !fini && bulle.classList.add('on'))); };
      const cacher = () => { clearTimeout(attente); if (bulle) bulle.classList.remove('on'); };
      const fermer = () => {                                               // la personne a essayé (ou fermé) : c'est fini pour cette démo
        if (fini) return; fini = true; noter(k); cacher(); obs.disconnect();
        if (bulle) { const b = bulle; bulle = null; setTimeout(() => b.remove(), 400); }
      };
      ['pointerdown', 'keydown', 'input', 'wheel'].forEach((ev) => h.addEventListener(ev, (e) => { if (!bulle || !bulle.contains(e.target)) fermer(); }, { passive: true }));
      const obs = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting && (e.intersectionRatio >= .5 || e.intersectionRect.height >= innerHeight * .5)) { clearTimeout(attente); attente = setTimeout(montrer, 500); }
        else cacher();
      }), { threshold: [0, .5, .8] });
      obs.observe(h);
    });
  })();

  // Avant de télécharger pour Windows : une fenêtre explique les deux messages qui peuvent s'afficher (navigateur, puis écran bleu de Windows).
  // Le téléchargement ne part que de son bouton ; elle reste ensuite ouverte pour suivre les étapes.
  const pageDl2 = /telecharger\//.test(location.pathname) ? '../telechargement.html' : 'telechargement.html';
  const NAVS = {
    chrome: ['Chrome', 'Téléchargement suspect bloqué', 'Télécharger le fichier suspect', ['Clique sur la flèche des téléchargements, en haut à droite.', 'Clique sur « ShortMaker-Setup.exe ».', 'Choisis « Télécharger le fichier suspect » ou « Conserver ».']],
    edge: ['Edge', "n'est pas couramment téléchargé", 'Conserver quand même', ['Clique sur les trois points à côté du fichier.', 'Clique sur « Conserver ».', 'Clique sur « Afficher plus », puis sur « Conserver quand même ».']],
    autre: ['Autre navigateur', 'Téléchargement bloqué', 'Conserver', ['Ouvre la liste des téléchargements avec Ctrl + J.', 'Clique sur « ShortMaker-Setup.exe ».', 'Choisis « Conserver » ou « Autoriser le téléchargement ».']],
  };
  SM.avantTelechargement = (url) => {
    let d = $('#avant-dl');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'avant-dl'; d.className = 'avant-dl'; d.setAttribute('aria-labelledby', 'avant-titre');
      d.innerHTML = '<div class="av-corps"><button type="button" class="av-x" aria-label="Fermer">×</button><span class="etiquette" data-av="etiquette"></span><h2 id="avant-titre" tabindex="-1"></h2><p data-av="intro"></p>'
        + '<p class="av-preuve"><span aria-hidden="true">✓</span><span>Le 31 décembre 2026, nous avons fait analyser l\'installateur par Microsoft Defender, l\'antivirus de Windows, à jour : aucune menace trouvée.</span></p>'
        + '<div class="av-deux"><section><h3>1. Ton navigateur bloque le fichier</h3><div class="av-navs" role="group" aria-label="Ton navigateur"></div><div class="bl-fen" aria-hidden="true"><b>ShortMaker-Setup.exe</b><span></span><i></i></div><ol class="eb-etapes"></ol></section>'
        + '<section><h3>2. Windows affiche un écran bleu</h3><div class="av-bleu" aria-hidden="true"><b>Windows a protégé votre ordinateur</b><u>Informations complémentaires</u><i>Exécuter quand même</i></div><ol class="eb-etapes"><li><b>1</b><span>Ouvre le fichier téléchargé.</span></li><li><b>2</b><span>Clique sur « Informations complémentaires ».</span></li><li><b>3</b><span>Clique sur « Exécuter quand même ». L\'installation démarre.</span></li></ol></section></div>'
        + '<p class="petit"><span>Ton antivirus annonce un virus avec un nom, ou Windows 11 refuse sans bouton pour continuer ?</span> <a href="' + pageDl2 + '#bloque">Ne force pas, lis ceci</a></p></div>'
        + '<div class="av-bas"><button type="button" class="btn btn-fantome" data-av="annuler"></button><a class="btn" data-av="go" download></a></div>';
      const choisir = (k) => {
        const [, dit, bouton, etapes] = NAVS[k], f = d.querySelector('.bl-fen');
        d.querySelectorAll('.av-navs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.nav === k)));
        f.querySelector('span').textContent = dit; f.querySelector('i').textContent = bouton;
        const ol = d.querySelector('.av-deux ol'); ol.textContent = '';
        etapes.forEach((t, i) => { const li = document.createElement('li'), n = document.createElement('b'), x = document.createElement('span'); n.textContent = i + 1; x.textContent = t; li.append(n, x); ol.append(li); });
      };
      Object.entries(NAVS).forEach(([k, v]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.nav = k; b.textContent = v[0]; b.addEventListener('click', () => choisir(k)); d.querySelector('.av-navs').append(b); });
      const ua = navigator.userAgent; choisir(/Edg\//.test(ua) ? 'edge' : /Firefox|OPR\/|Safari\/(?!.*Chrome)/.test(ua) && !/Chrome\/(?!.*OPR)/.test(ua) ? 'autre' : 'chrome');
      d.querySelector('.av-x').addEventListener('click', () => d.close()); d.querySelector('[data-av="annuler"]').addEventListener('click', () => d.close());
      d.querySelector('.petit a').addEventListener('click', () => d.close());
      d.querySelector('[data-av="go"]').addEventListener('click', () => setTimeout(() => etat(true), 60));
      document.body.appendChild(d);
    }
    const mettre = (k, t) => { d.querySelector('[data-av="' + k + '"]').textContent = t; };
    const etat = (lance) => {
      d.classList.toggle('lance', lance);
      mettre('etiquette', lance ? 'Téléchargement lancé' : 'Avant de télécharger');
      $('#avant-titre').textContent = lance ? 'Garde cette fenêtre ouverte.' : "Deux messages peuvent s'afficher. C'est normal.";
      mettre('intro', lance ? "Si un message s'affiche, suis les étapes ci-dessous." : "ShortMaker est gratuit et n'a pas encore de signature payante. Ton navigateur et Windows peuvent donc te demander de confirmer. Voici quoi faire :");
      mettre('go', lance ? 'Relancer le téléchargement' : "J'ai compris, télécharger"); mettre('annuler', lance ? 'Fermer' : 'Annuler');
      d.querySelector('.av-corps').scrollTop = 0; $('#avant-titre').focus({ preventScroll: true });
    };
    d.querySelector('[data-av="go"]').href = url;
    if (!d.open) d.showModal();
    etat(false);
  };
  document.addEventListener('click', (e) => {
    const l = e.target.closest('a[href]'); if (!l || e.defaultPrevented || l.closest('#avant-dl')) return;
    if (/\.exe(\?|$)/i.test(l.getAttribute('href') || '') && window.HTMLDialogElement) { e.preventDefault(); SM.avantTelechargement(l.href); }
  });
  // adresse courte shortmaker.de/telecharger : la même fenêtre s'ouvre
  if (location.hash === '#avant' && (window.SHORTMAKER_SITE || {}).depot && window.HTMLDialogElement) SM.avantTelechargement('https://github.com/' + window.SHORTMAKER_SITE.depot + '/releases/latest/download/ShortMaker-Setup.exe');

  // Le logo ShortMaker ramène toujours tout en haut de l'accueil (sur l'accueil même : remontée en douceur, sans recharger)
  const surAccueil = /(^|\/)(index\.html)?$/.test(location.pathname);
  $$('a.marque').forEach((a) => a.addEventListener('click', (e) => {
    if (!surAccueil || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    const doux = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({ top: 0, behavior: doux ? 'smooth' : 'auto' });
    const nav = document.querySelector('.nav.ouverte, #nav.ouvert'); if (nav) document.querySelector('#burger')?.click();
  }));
  // en arrivant sur l'accueil par le logo d'une autre page, on part bien du haut (pas de position de défilement restaurée)
  if (surAccueil && !location.hash && 'scrollRestoration' in history && document.referrer && new URL(document.referrer, location.href).origin === location.origin) history.scrollRestoration = 'manual';

  // année du pied de page
  $$('[data-annee]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* 1.0.1 : langue du site. Le choix est retenu ; sur une page en français, si le navigateur parle anglais, espagnol
     ou allemand, une petite bulle propose la page dans cette langue (jamais de redirection automatique). */
  (() => {
    const actuelle = (document.documentElement.lang || 'fr').slice(0, 2);
    const NOMS = { en: ['This site is also available in English.', 'View in English'], es: ['Este sitio también está disponible en español.', 'Ver en español'],
      de: ['Diese Website gibt es auch auf Deutsch.', 'Auf Deutsch ansehen'] };
    document.querySelectorAll('.langues-menu a[data-langue]').forEach((a) => a.addEventListener('click', () => {
      try { localStorage.setItem('sm_langue_site', a.dataset.langue); } catch (e) { /* rien */ }
    }));
    document.addEventListener('click', (e) => {
      document.querySelectorAll('details.langues[open]').forEach((d) => { if (!d.contains(e.target)) d.removeAttribute('open'); });
    });
    let choix = null;
    try { choix = localStorage.getItem('sm_langue_site'); } catch (e) { /* rien */ }
    if (actuelle !== 'fr' || choix) return;
    const nav = (navigator.languages || [navigator.language || '']).map((l) => String(l).slice(0, 2).toLowerCase());
    if (nav[0] === 'fr') return;
    const cible = nav.find((l) => NOMS[l]);
    const lien = cible && document.querySelector(`.langues-menu a[data-langue="${cible}"]`);
    if (!lien) return;
    const b = document.createElement('div');
    b.className = 'suggestion-langue';
    b.setAttribute('role', 'status');
    b.lang = cible;
    b.innerHTML = `<span></span><a></a><button type="button" aria-label="Close">✕</button>`;
    b.querySelector('span').textContent = NOMS[cible][0];
    b.querySelector('a').textContent = NOMS[cible][1];
    b.querySelector('a').href = lien.getAttribute('href');
    b.querySelector('a').addEventListener('click', () => { try { localStorage.setItem('sm_langue_site', cible); } catch (e) { /* rien */ } });
    b.querySelector('button').addEventListener('click', () => { b.hidden = true; try { localStorage.setItem('sm_langue_site', 'fr'); } catch (e) { /* rien */ } });
    setTimeout(() => document.body.appendChild(b), 1200);
  })();
})();

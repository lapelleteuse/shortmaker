// Configuration du site officiel — écrite par « npm run configurer » (bureau/scripts/configurer-depot.js).
// depot : le dépôt GitHub où sont publiées les versions (« propriétaire/nom »). Tant qu'il vaut null, le site
// n'affiche aucun lien de téléchargement (jamais de lien fictif) et indique que la publication arrive bientôt.
// formulaire : clé d'accès Web3Forms (web3forms.com) du formulaire de la page Contact. Elle est publique par nature.
//   null = formulaire pas encore relié : il s'affiche, marqué « élément temporaire », sans bouton d'envoi actif.
// firebase : configuration publique du projet Firebase (comptes + rangement des messages). null = comptes pas encore reliés.
// contact : adresse e-mail affichée sur la page Contact (null = pas encore d'adresse : la page l'indique comme temporaire).
window.SHORTMAKER_SITE = {
  depot: "lapelleteuse/shortmaker",
  formulaire: "9c278333-dee4-4d4f-bc4f-e8cf2f4ff5e8",
  firebase: {
    apiKey: "AIzaSyCzLz-6k5Tlw0hSArW9A0peGs03TthHkV4",
    authDomain: "shortmaker-8927b.firebaseapp.com",
    projectId: "shortmaker-8927b",
    storageBucket: "shortmaker-8927b.firebasestorage.app",
    messagingSenderId: "633899872977",
    appId: "1:633899872977:web:d027e2239195c93ad1cbf0"
  },
  equipe: "shortmaker.official01@gmail.com",   // le seul compte qui peut lire les messages (page Mes messages)
  contact: "shortmaker.official01@gmail.com"
};

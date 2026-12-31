# Kana Pop

Une PWA mobile et hors ligne pour apprendre le japonais : les 208 kana, des mots, des phrases et les particules.

Un onglet par sujet, tous construits pareil : une leçon à continuer, puis des blocs à spammer sans fin.

- **Kana** : 1 à 3 nouveaux kana par leçon, blocs au choix (reconnaître, écrire), test éclair, et les « sosies », ces kana confondus qui reviennent côte à côte.
- **Mots** : 23 thèmes, uniquement des mots déjà lisibles. Coup d'œil, écriture, oreille, sens, lecture.
- **Phrases** : dix chapitres, du « bonjour » au restaurant. La lecture reste écrite sous les kana inconnus.
- **Particules** : onze leçons (は, を, か, の, に, で, が…) avec l'explication à chaque réponse, et un mélange de toutes.
- **Course** : kana, mots ou phrases en très gros, d'abord seuls puis avec la réponse, écran allumé, voix en option par-dessus la musique.
- **Carnet** : kana, mots lus, trouvailles et réglages.
- **Consolidation** : tant que la dernière leçon n'est pas solide (`STEADY_RUN` bonnes réponses de suite), la session suivante la retravaille au lieu d'ajouter du nouveau.
- **Mode muet** : le haut-parleur en haut à droite coupe voix et effets, et change les questions d'écoute en questions à lire. Réglage propre à chaque appareil.
- **Couleurs** : rose pour les hiragana, bleu pour les katakana, partout.

## Progression partagée

La progression vit dans le `localStorage` (`kana-pop-v2`) et se mélange avec celle du site : `POST /api/progress`
(`netlify/functions/progress.mjs`, stockage Netlify Blobs). Pour chaque kana, mot ou phrase, la réponse la plus récente gagne ;
les données sans date, d'avant le partage, gardent le meilleur niveau. Une copie est gardée par jour (`copies/moi/AAAA-MM-JJ`).
Il n'y a pas de compte : l'app n'a qu'un seul joueur, et l'adresse suffit pour lire ou modifier sa progression.
L'espace `?space=essai` sert aux tests et ne touche jamais la vraie progression.

## Développement

```bash
npm install
npm run dev
npm test
npm run build
APP_URL=http://127.0.0.1:5173/ npm run test:ui   # avec le serveur de dev lancé
REAL_SYNC=1 PART=sync APP_URL=https://kana-pop-erwan.netlify.app/ npm run test:ui   # vrai serveur, espace d'essai
```

## Organisation

- `src/conf.js` : tous les réglages (intervalles, consolidation, sosies, partage, voix).
- `src/data` : kana, mots, phrases, particules, astuces, trouvailles.
- `src/core` : règles du jeu en fonctions pures, plus l'audio et la reconnaissance du dessin.
- `src/ui` : les écrans.
- `server` : l'enregistrement de la progression, appelé par la fonction Netlify.

## Voix et polices

La voix est pré-générée avec [VOICEVOX Nemo](https://voicevox.hiroshiba.jp/nemo/) (男声1, sans personnage) et rangée dans `public/voices`.
Après un ajout de mot, de phrase ou de trouvaille, lancer le moteur `voicevox_nemo_engine` sur le port 50121 (`ffmpeg` requis), puis
`npm run build:voices`. Les accents corrigés à la main sont dans `ACCENTS` et `PHRASE_ACCENTS`. Ensuite, changer `VOICE_CACHE` dans `src/conf.js` et `public/sw.js`.
Les polices sont réduites aux caractères utiles par `npm run build:fonts` (`uv` requis).

Crédit à conserver dans l'app : VOICEVOX Nemo.

Déployé sur Netlify : https://kana-pop-erwan.netlify.app

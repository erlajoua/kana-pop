# Kana Pop

Une PWA mobile et hors ligne pour apprendre les 208 kana en rallumant les enseignes d'une rue japonaise :
chaque mot que tu sais lire allume la sienne pour de bon.

- **Sessions** : 1 à 3 nouveaux kana, des rappels, puis les mots qu'ils débloquent. Sans limite par jour.
- **Test éclair** : replace au bon endroit après une pause, sans refaire les stations.
- **Spam** : blocs au choix, sans fin, depuis l'accueil.
- **Consolider** : uniquement les kana fragiles.
- **Mots** : reconnaissance par thèmes (23), avec un jeu où le mot disparaît aussitôt. Uniquement des mots déjà lisibles.
- **Phrases** : dix chapitres, du « bonjour » au restaurant. Règle, phrase mot à mot, puis exercices. La lecture reste écrite sous les kana inconnus.
- **Particules** : dans le même onglet, onze leçons, aussi glissées dans les sessions, un défi, les missions et la course (は, を, か, の, に, で, が…) avec l'explication à chaque réponse, et un mélange de toutes.
- **Course** : kana, mots ou phrases en très gros, d'abord seuls puis avec la réponse, écran allumé, voix en option par-dessus la musique.
- **Défis** : six jeux à records, et trois missions toujours renouvelées.
- **Ligne** : entraînement libre sur les stations choisies (reconnaître, écrire, mots).
- **Couleurs** : rose pour les hiragana, bleu pour les katakana, partout.
- **Carnet** : kana, mots lus, trouvailles et réglages.

La progression est dans le `localStorage` (`kana-pop-v2`). Celle de la version 1 est reprise au premier lancement.

## Développement

```bash
npm install
npm run dev
npm test
npm run build
APP_URL=http://127.0.0.1:5173/ npm run test:ui   # avec le serveur de dev lancé
```

## Organisation

- `src/conf.js` : tous les réglages (intervalles, défis, missions, voix).
- `src/data` : kana, mots, phrases, particules, astuces, trouvailles.
- `src/core` : règles du jeu en fonctions pures, plus l'audio et la reconnaissance du dessin.
- `src/ui` : les écrans.

## Voix et polices

La voix est pré-générée avec [VOICEVOX Nemo](https://voicevox.hiroshiba.jp/nemo/) (男声1, sans personnage) et rangée dans `public/voices`.
Après un ajout de mot, de phrase ou de trouvaille, lancer le moteur `voicevox_nemo_engine` sur le port 50121 (`ffmpeg` requis), puis
`npm run build:voices`. Les accents corrigés à la main sont dans `ACCENTS` et `PHRASE_ACCENTS`. Ensuite, changer `VOICE_CACHE` dans `src/conf.js` et `public/sw.js`.
Les polices sont réduites aux caractères utiles par `npm run build:fonts` (`uv` requis).

Crédit à conserver dans l'app : VOICEVOX Nemo.

Déployé sur Netlify : https://kana-pop-erwan.netlify.app

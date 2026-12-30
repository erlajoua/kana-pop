export const STORE_KEY = 'kana-pop-v2';
export const LEGACY_STORE_KEY = 'kana-pop-v1';

const MINUTE = 60 * 1000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export const INTERVALS = [0, 0, 8 * HOUR, 2 * DAY, 5 * DAY, 12 * DAY, 30 * DAY];
export const KNOWN_LEVEL = 2;
export const MAX_LEVEL = INTERVALS.length - 1;

export const WAVE = {
  newKana: 3,
  maxFragile: 5,
  reviewsWithNew: 5,
  reviewsAlone: 9,
  newWords: 3,
  dueWords: 2,
  retryGap: 3,
  maxRetries: 2
};
export const FREE = { cards: 20, words: 10, newKana: 3 };
export const GUESSED_COMBO_MAX_LEVEL = 3;
export const COMEBACK_AFTER = 3 * DAY;
export const COMEBACK_MIN_KANA = 8;
export const COMEBACK_REVIEWS = 14;

export const SCAN = { questions: 2, tieBreak: 1, maxFailedUnits: 2 };

export const POINTS = { correct: 10, wrong: 0, maxMultiplier: 5, comboStep: 5 };
export const FIND_CHANCE = 0.3;
export const FIND_GUARANTEED_AFTER = 4;

export const REVEAL_MS = { known: 1200, fragile: 2200, combo: 2800, word: 2600, phrase: 3600, scan: 500, arcadeRight: 600, arcadeWrong: 2400 };
export const TALK = { newPhrases: 3, reviewsWithNew: 3, reviewsAlone: 8, buildDecoys: 2, mix: 12, mixFrom: 6, waveReviews: 2, lessonPace: 2 };
export const VOCAB = { newWords: 4, reviewsWithNew: 4, reviewsAlone: 12, kinds: ['flash', 'wordFind', 'wordHear', 'meaning'] };
export const FLASH = { byLevel: [1600, 1300, 1000, 800], step: 30, min: 300 };
export const COURSES = [{ id: 'words', name: 'Mots' }, { id: 'phrases', name: 'Phrases' }, { id: 'particles', name: 'Particules' }];
export const PARTICLE_CHOICES = ['を', 'に', 'で', 'の'];
export const SKIP_GUARD_MS = 300;
export const CHOICE_COUNT = 4;
export const BUILD_DECOYS = 3;

export const VOICE = 'homme';
export const VOICE_PACK_URL = `/voices/${VOICE}.bin`;
export const VOICE_INDEX_URL = `/voices/${VOICE}.json`;
export const VOICE_CREDIT = 'VOICEVOX Nemo';

export const SIGN_FONTS = ['Dela Gothic One', 'RocknRoll One', 'Yusei Magic', 'Reggae One', 'Potta One', 'Kaisei Decol'];
export const SIGN_STYLES = 7;

export const ARCADE = [
  { id: 'rush', name: 'Dernier train', jp: '終電', rule: '45 secondes. Juste, tu gagnes du temps. Faux, tu en perds.', clock: 45, bonus: 1.5, malus: 4, kinds: ['read', 'find'] },
  { id: 'flawless', name: 'Sans faute', jp: '一発', rule: 'Une seule erreur et c’est fini. Le temps de réponse raccourcit.', lives: 1, perCard: 7, perCardMin: 2.2, perCardStep: 0.15, kinds: ['read', 'find'] },
  { id: 'ear', name: 'À l’oreille', jp: '耳', rule: 'Rien à lire : écoute et trouve le kana. Trois erreurs permises.', lives: 3, kinds: ['listen'] },
  { id: 'fonts', name: 'Néons tordus', jp: '文字', rule: 'Les kana comme dans la vraie rue, dans toutes les écritures. Trois erreurs permises.', lives: 3, perCard: 8, perCardMin: 3, perCardStep: 0.1, kinds: ['read'], signFont: true },
  { id: 'signs', name: 'Peintre d’enseignes', jp: '看板', rule: 'Recompose le mot kana par kana. Trois erreurs permises.', lives: 3, kinds: ['build'], needsWords: 4 },
  { id: 'family', name: 'Deux familles', jp: '仲間', rule: 'Hiragana ou katakana ? Les couleurs sont cachées. Trois erreurs permises.', lives: 3, perCard: 5, perCardMin: 1.6, perCardStep: 0.08, kinds: ['family'] },
  { id: 'particles', name: 'Le petit mot', jp: 'てにをは', rule: 'Trouve la particule qui manque dans la phrase. Trois erreurs permises.', lives: 3, perCard: 14, perCardMin: 6, perCardStep: 0.2, kinds: ['gap'], needsPhrases: 6 },
  { id: 'flash', name: 'Coup d’œil', jp: 'ちらり', rule: 'Le mot apparaît une seconde, puis disparaît. Que veut-il dire ? Trois erreurs permises.', lives: 3, kinds: ['flash'], needsWords: 8 }
];

export const MISSIONS = [
  { type: 'correct', goals: [20, 40, 60, 100], label: n => `Donne ${n} bonnes réponses` },
  { type: 'combo', goals: [8, 15, 25, 40], best: true, label: n => `Enchaîne ${n} réponses sans erreur` },
  { type: 'lit', goals: [2, 4, 6, 8], label: n => `Allume ${n} enseignes` },
  { type: 'waves', goals: [2, 4, 6, 8], label: n => `Termine ${n} sessions` },
  { type: 'arcade', goals: [2, 3, 5, 8], label: n => `Joue ${n} défis` },
  { type: 'rush', goals: [150, 300, 600, 1000], best: true, label: n => `Marque ${n} points au Dernier train` },
  { type: 'learned', goals: [3, 6, 10, 15], label: n => `Consolide ${n} nouveaux kana` },
  { type: 'read', goals: [5, 10, 15, 25], label: n => `Lis ${n} mots` },
  { type: 'particle', goals: [5, 10, 15, 25], label: n => `Place ${n} particules` }
];
export const MISSION_SLOTS = 3;
export const MISSION_REWARD = 50;
export const TICK_MS = 100;
export const FREE_MODES = [
  { id: 'quiz', name: 'Reconnaître' }, { id: 'draw', name: 'Écrire' }, { id: 'mixed', name: 'Les deux' }, { id: 'words', name: 'Mots' }
];
export const JOG = {
  defaults: { show: 'kana', pace: 1, voice: true },
  shows: [
    { id: 'kana', name: 'Kana', seconds: [2, 3, 4] },
    { id: 'words', name: 'Mots', seconds: [3, 4, 5] },
    { id: 'phrases', name: 'Phrases', seconds: [5, 7, 9] }
  ],
  lettersPerLine: 4,
  wordLetters: 3,
  phraseLetters: 6,
  phraseLines: 3
};
export const DECODE_RATE = 48000;
export const AUDIO_SESSION = { alone: 'playback', withMusic: 'ambient' };
export const SCRIPTS = [
  { id: 'hiragana', name: 'Hiragana', sample: 'あ' }, { id: 'katakana', name: 'Katakana', sample: 'ア' }, { id: 'both', name: 'Les deux', sample: 'あア' }
];
export const MIN_ANSWERS_FOR_RESULT = 3;
export const FAMILIES = { hiragana: 'Hiragana', katakana: 'Katakana' };
export const TWIN_SHAPES = /[へべぺりヘベペリ]/;
export const AUDIO_CACHE_SIZE = 60;
export const SPELL_GAP = 0.09;
export const SPELL_PAUSE = 0.28;
export const ONSET_THRESHOLD = 0.008;
export const ONSET_LEAD = 0.012;
export const VOICE_CACHE = 'kana-pop-voices-7';

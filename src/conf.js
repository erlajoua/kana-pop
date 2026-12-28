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
export const COMEBACK_AFTER = 3 * DAY;
export const COMEBACK_MIN_KANA = 8;
export const COMEBACK_REVIEWS = 14;

export const SCAN = { questions: 2, tieBreak: 1, maxFailedUnits: 2 };

export const POINTS = { correct: 10, wrong: 0, maxMultiplier: 5, comboStep: 5 };
export const FIND_CHANCE = 0.3;
export const FIND_GUARANTEED_AFTER = 4;
export const COMBO_PRAISE = [10, 25, 50, 100];

export const AUTO_NEXT_MS = 750;
export const AUTO_NEXT_WORD_MS = 1500;
export const AUTO_NEXT_ARCADE_MS = 260;
export const CHOICE_COUNT = 4;
export const BUILD_DECOYS = 3;

export const VOICES = [
  { id: 'metan', name: 'Metan', credit: 'VOICEVOX:四国めたん', mood: 'vive', speaker: 2 },
  { id: 'sora', name: 'Sora', credit: 'VOICEVOX:九州そら', mood: 'posée', speaker: 16 },
  { id: 'zunda', name: 'Zundamon', credit: 'VOICEVOX:ずんだもん', mood: 'espiègle', speaker: 3 }
];
export const VOICE_MIX = 'mix';
export const PRAISES = ['すごい！', 'いいね！', 'やったー！', '最高！', 'その調子！', 'ピンポーン！', 'もう一回！', 'おかえり！'];
export const PRAISE = { win: ['すごい！', 'いいね！', 'やったー！', 'その調子！'], record: '最高！', retry: 'もう一回！', back: 'おかえり！', combo: 'ピンポーン！' };

export const SIGN_FONTS = ['Dela Gothic One', 'RocknRoll One', 'Yusei Magic', 'Reggae One', 'Potta One', 'Kaisei Decol'];
export const SIGN_STYLES = 7;

export const ARCADE = [
  { id: 'rush', name: 'Dernier train', jp: '終電', rule: '45 secondes. Juste, tu gagnes du temps. Faux, tu en perds.', clock: 45, bonus: 1.5, malus: 4, kinds: ['read', 'find'] },
  { id: 'flawless', name: 'Sans faute', jp: '一発', rule: 'Une seule erreur et c’est fini. Le temps de réponse raccourcit.', lives: 1, perCard: 7, perCardMin: 2.2, perCardStep: 0.15, kinds: ['read', 'find'] },
  { id: 'ear', name: 'À l’oreille', jp: '耳', rule: 'Rien à lire : écoute et trouve le kana. Trois erreurs permises.', lives: 3, kinds: ['listen'] },
  { id: 'fonts', name: 'Néons tordus', jp: '文字', rule: 'Les kana comme dans la vraie rue, dans toutes les écritures. Trois erreurs permises.', lives: 3, perCard: 8, perCardMin: 3, perCardStep: 0.1, kinds: ['read'], signFont: true },
  { id: 'signs', name: 'Peintre d’enseignes', jp: '看板', rule: 'Recompose le mot kana par kana. Trois erreurs permises.', lives: 3, kinds: ['build'], needsWords: 4 }
];

export const MISSIONS = [
  { type: 'correct', goals: [20, 40, 60, 100], label: n => `Donne ${n} bonnes réponses` },
  { type: 'combo', goals: [8, 15, 25, 40], best: true, label: n => `Enchaîne ${n} réponses sans erreur` },
  { type: 'lit', goals: [2, 4, 6, 8], label: n => `Allume ${n} enseignes` },
  { type: 'waves', goals: [2, 4, 6, 8], label: n => `Termine ${n} sessions` },
  { type: 'arcade', goals: [2, 3, 5, 8], label: n => `Joue ${n} défis` },
  { type: 'rush', goals: [150, 300, 600, 1000], best: true, label: n => `Marque ${n} points au Dernier train` },
  { type: 'learned', goals: [3, 6, 10, 15], label: n => `Consolide ${n} nouveaux kana` },
  { type: 'read', goals: [5, 10, 15, 25], label: n => `Lis ${n} mots` }
];
export const MISSION_SLOTS = 3;
export const MISSION_REWARD = 50;
export const ARCADE_REVEAL_MS = 1100;
export const TICK_MS = 100;
export const FREE_MODES = [
  { id: 'quiz', name: 'Reconnaître' }, { id: 'draw', name: 'Écrire' }, { id: 'mixed', name: 'Les deux' }, { id: 'words', name: 'Mots' }
];
export const SCRIPTS = [
  { id: 'hiragana', name: 'Hiragana', sample: 'あ' }, { id: 'katakana', name: 'Katakana', sample: 'ア' }, { id: 'both', name: 'Les deux', sample: 'あア' }
];
export const MIN_ANSWERS_FOR_RESULT = 3;

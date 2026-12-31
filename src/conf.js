export const STORE_KEY = 'kana-pop-v2';
export const SYNC = { url: '/api/progress', delayMs: 15000, timeoutMs: 8000, keepaliveMaxBytes: 60000, maxBodyBytes: 300000, maxAttempts: 5, maxMixups: 3000, trialSpace: 'essai', space: 'moi', blobStore: 'progression' };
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
  retryGap: 3,
  maxRetries: 2
};
export const FREE = { cards: 20, newKana: 3 };
export const GUESSED_COMBO_MAX_LEVEL = 3;
export const COMEBACK_AFTER = 3 * DAY;
export const COMEBACK_MIN_KANA = 8;
export const COMEBACK_REVIEWS = 14;

export const SCAN = { questions: 2, tieBreak: 1, maxFailedUnits: 2 };

export const FIND_CHANCE = 0.3;
export const FIND_GUARANTEED_AFTER = 4;

export const REVEAL_MS = { known: 1200, fragile: 2200, combo: 2800, word: 2600, phrase: 3600, scan: 500 };
export const TALK = { newPhrases: 3, reviewsWithNew: 3, reviewsAlone: 8, buildDecoys: 2, mix: 12, mixFrom: 6 };
export const VOCAB = { newWords: 4, reviewsWithNew: 4, reviewsAlone: 12, kinds: ['flash', 'wordFind', 'wordHear', 'build', 'meaning', 'wordRead'] };
export const STEADY_RUN = 6;
export const DRILL = { maxTender: 1, items: 5, rounds: 3, fillUnder: 4, fill: 3, recent: 8, spam: 12, minSpam: 3, hardRun: 3 };
export const MIXUP = { gain: 3, max: 6, waveDuels: 2, spamDuels: 6 };
export const FLASH_MS = [1600, 1300, 1000, 800];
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

export const FREE_MODES = [{ id: 'quiz', name: 'Reconnaître' }, { id: 'draw', name: 'Écrire' }, { id: 'mixed', name: 'Les deux' }];
export const RECENT = 'recent';
export const TABS = [
  { id: 'kana', name: 'Kana', glyph: 'かな' }, { id: 'words', name: 'Mots', glyph: 'ことば' }, { id: 'phrases', name: 'Phrases', glyph: 'はなす' },
  { id: 'particles', name: 'Particules', glyph: 'は・を' }, { id: 'jog', name: 'Course', glyph: 'はしる' }, { id: 'notebook', name: 'Carnet', glyph: 'ノート' }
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
export const AUDIO_CACHE_SIZE = 60;
export const SPELL_GAP = 0.09;
export const SPELL_PAUSE = 0.28;
export const ONSET_THRESHOLD = 0.008;
export const ONSET_LEAD = 0.012;
export const VOICE_CACHE = 'kana-pop-voices-8';

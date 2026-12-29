const basicRows = [
  [['あ','ア','a'],['い','イ','i'],['う','ウ','u'],['え','エ','e'],['お','オ','o']],
  [['か','カ','ka'],['き','キ','ki'],['く','ク','ku'],['け','ケ','ke'],['こ','コ','ko']],
  [['さ','サ','sa'],['し','シ','shi'],['す','ス','su'],['せ','セ','se'],['そ','ソ','so']],
  [['た','タ','ta'],['ち','チ','chi'],['つ','ツ','tsu'],['て','テ','te'],['と','ト','to']],
  [['な','ナ','na'],['に','ニ','ni'],['ぬ','ヌ','nu'],['ね','ネ','ne'],['の','ノ','no']],
  [['は','ハ','ha'],['ひ','ヒ','hi'],['ふ','フ','fu'],['へ','ヘ','he'],['ほ','ホ','ho']],
  [['ま','マ','ma'],['み','ミ','mi'],['む','ム','mu'],['め','メ','me'],['も','モ','mo']],
  [['や','ヤ','ya'],['ゆ','ユ','yu'],['よ','ヨ','yo']],
  [['ら','ラ','ra'],['り','リ','ri'],['る','ル','ru'],['れ','レ','re'],['ろ','ロ','ro']],
  [['わ','ワ','wa'],['を','ヲ','wo'],['ん','ン','n']]
];

const voiced = [
  ['が','ガ','ga'],['ぎ','ギ','gi'],['ぐ','グ','gu'],['げ','ゲ','ge'],['ご','ゴ','go'],
  ['ざ','ザ','za'],['じ','ジ','ji'],['ず','ズ','zu'],['ぜ','ゼ','ze'],['ぞ','ゾ','zo'],
  ['だ','ダ','da'],['ぢ','ヂ','ji'],['づ','ヅ','zu'],['で','デ','de'],['ど','ド','do'],
  ['ば','バ','ba'],['び','ビ','bi'],['ぶ','ブ','bu'],['べ','ベ','be'],['ぼ','ボ','bo'],
  ['ぱ','パ','pa'],['ぴ','ピ','pi'],['ぷ','プ','pu'],['ぺ','ペ','pe'],['ぽ','ポ','po']
];

const combos = [
  ['きゃ','キャ','kya'],['きゅ','キュ','kyu'],['きょ','キョ','kyo'],
  ['しゃ','シャ','sha'],['しゅ','シュ','shu'],['しょ','ショ','sho'],
  ['ちゃ','チャ','cha'],['ちゅ','チュ','chu'],['ちょ','チョ','cho'],
  ['にゃ','ニャ','nya'],['にゅ','ニュ','nyu'],['にょ','ニョ','nyo'],
  ['ひゃ','ヒャ','hya'],['ひゅ','ヒュ','hyu'],['ひょ','ヒョ','hyo'],
  ['みゃ','ミャ','mya'],['みゅ','ミュ','myu'],['みょ','ミョ','myo'],
  ['りゃ','リャ','rya'],['りゅ','リュ','ryu'],['りょ','リョ','ryo'],
  ['ぎゃ','ギャ','gya'],['ぎゅ','ギュ','gyu'],['ぎょ','ギョ','gyo'],
  ['じゃ','ジャ','ja'],['じゅ','ジュ','ju'],['じょ','ジョ','jo'],
  ['びゃ','ビャ','bya'],['びゅ','ビュ','byu'],['びょ','ビョ','byo'],
  ['ぴゃ','ピャ','pya'],['ぴゅ','ピュ','pyu'],['ぴょ','ピョ','pyo']
];

const make = (items, group, start) => items.flatMap(([h, k, romaji], i) => [
  { id: `h-${h}`, char: h, pair: k, romaji, script: 'hiragana', group, order: start + i },
  { id: `k-${k}`, char: k, pair: h, romaji, script: 'katakana', group, order: start + i }
]);

const basics = basicRows.flat();
export const kana = [
  ...make(basics, 'base', 0),
  ...make(voiced, 'voiced', basics.length),
  ...make(combos, 'combo', basics.length + voiced.length)
];

const HIRAGANA = 'hiragana';
const KATAKANA = 'katakana';

const unitSpecs = [
  ['a', 'base', 0, 5], ['ka', 'base', 5, 10], ['sa', 'base', 10, 15], ['ta', 'base', 15, 20],
  ['na', 'base', 20, 25], ['ha', 'base', 25, 30], ['ma', 'base', 30, 35], ['ya', 'base', 35, 38],
  ['ra', 'base', 38, 43], ['wa', 'base', 43, 46],
  ['ga', 'voiced', 46, 51], ['za', 'voiced', 51, 56], ['da', 'voiced', 56, 61],
  ['ba', 'voiced', 61, 66], ['pa', 'voiced', 66, 71],
  ['kya', 'combo', 71, 80], ['nya', 'combo', 80, 92], ['gya', 'combo', 92, 98], ['bya', 'combo', 98, 104]
];

const makeUnits = script => unitSpecs.map(([name, group, from, to], index) => ({
  id: `${script[0]}-${name}`,
  script,
  group,
  index,
  kana: kana.filter(k => k.script === script && k.order >= from && k.order < to)
}));

export const units = [...makeUnits(HIRAGANA), ...makeUnits(KATAKANA)];
export const kanaById = new Map(kana.map(k => [k.id, k]));
export const unitById = new Map(units.map(u => [u.id, u]));
export const unitOfKana = new Map(units.flatMap(u => u.kana.map(k => [k.id, u])));
export const unitsForScript = script => units.filter(u => script === 'both' || u.script === script);

export const blocks = [
  { id: 'voyelles', label: 'Voyelles', sample: ['あいう', 'アイウ'], rows: ['a'] },
  { id: 'k-s', label: 'K et S', sample: ['かさ', 'カサ'], rows: ['ka', 'sa'] },
  { id: 't-n', label: 'T et N', sample: ['たな', 'タナ'], rows: ['ta', 'na'] },
  { id: 'h-m', label: 'H et M', sample: ['はま', 'ハマ'], rows: ['ha', 'ma'] },
  { id: 'y-r-w', label: 'Y, R, W et N', sample: ['やらわ', 'ヤラワ'], rows: ['ya', 'ra', 'wa'] },
  { id: 'voiced', label: 'Sons voisés', sample: ['がざば', 'ガザバ'], rows: ['ga', 'za', 'da', 'ba', 'pa'] },
  { id: 'combo', label: 'Combinaisons', sample: ['きゃしゅ', 'キャシュ'], rows: ['kya', 'nya', 'gya', 'bya'] }
];
export const comboParts = combo => {
  const [big, small] = [...combo.char];
  const full = String.fromCharCode(small.charCodeAt(0) + 1);
  return { big: kanaById.get(`${combo.script[0]}-${big}`), small, full: kanaById.get(`${combo.script[0]}-${full}`) };
};
export const unitsOfBlock = (block, script) => unitsForScript(script).filter(u => block.rows.includes(u.id.slice(2)));

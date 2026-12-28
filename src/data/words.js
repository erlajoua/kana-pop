import { kana, unitOfKana } from './kana.js';

const byChar = new Map(kana.map(k => [k.char, k]));
const maxUnit = Math.max(...kana.map(k => k.char.length));
const MARKS = { 'っ': 'double', 'ッ': 'double', 'ー': 'long' };
const MACRONS = { a: 'ā', i: 'ī', u: 'ū', e: 'ē', o: 'ō' };

export function tokenize(word) {
  const tokens = [];
  for (let i = 0; i < word.length;) {
    if (MARKS[word[i]]) { tokens.push({ char: word[i], mark: MARKS[word[i]] }); i += 1; continue; }
    let found = null;
    for (let size = Math.min(maxUnit, word.length - i); size > 0 && !found; size--) {
      found = byChar.get(word.slice(i, i + size)) || null;
    }
    if (!found) return null;
    tokens.push(found);
    i += found.char.length;
  }
  return tokens;
}

export function romanize(tokens) {
  let out = '';
  let double = false;
  for (const token of tokens) {
    if (token.mark === 'double') { double = true; continue; }
    if (token.mark === 'long') { out = out.slice(0, -1) + (MACRONS[out.at(-1)] || out.at(-1)); continue; }
    if (double) out += token.romaji.startsWith('ch') ? 't' : token.romaji[0];
    double = false;
    out += token.romaji;
  }
  return out;
}

const hiraganaWords = [
  ['あい', 'amour', '愛'], ['いえ', 'maison', '家'], ['うえ', 'au-dessus', '上'], ['あお', 'bleu', '青'],
  ['あおい', 'bleu (adjectif)', '青い'], ['いい', 'bien, bon'], ['いいえ', 'non'], ['あう', 'rencontrer', '会う'],

  ['あか', 'rouge', '赤'], ['あき', 'automne', '秋'], ['えき', 'gare', '駅'], ['かお', 'visage', '顔'],
  ['かき', 'kaki (fruit)', '柿'], ['きく', 'écouter', '聞く'], ['こえ', 'voix', '声'], ['いけ', 'étang', '池'],
  ['いく', 'aller', '行く'], ['かう', 'acheter', '買う'], ['かく', 'écrire', '書く'], ['ここ', 'ici'],
  ['おおきい', 'grand', '大きい'], ['くうこう', 'aéroport', '空港'],

  ['あさ', 'le matin', '朝'], ['いし', 'pierre', '石'], ['うし', 'vache', '牛'], ['かさ', 'parapluie', '傘'],
  ['さけ', 'saké', '酒'], ['すし', 'sushi', '寿司'], ['そこ', 'là'], ['おいしい', 'délicieux', '美味しい'],
  ['せかい', 'le monde', '世界'], ['すき', 'j’aime', '好き'], ['おかし', 'friandise', 'お菓子'],
  ['いす', 'chaise', '椅子'], ['しお', 'sel', '塩'], ['あし', 'pied', '足'], ['うそ', 'mensonge', '嘘'],

  ['たこ', 'poulpe', '蛸'], ['うた', 'chanson', '歌'], ['くつ', 'chaussures', '靴'], ['ちかてつ', 'métro', '地下鉄'],
  ['そと', 'dehors', '外'], ['したく', 'préparatifs', '支度'], ['つき', 'lune', '月'], ['ちいさい', 'petit', '小さい'],
  ['とけい', 'montre', '時計'], ['おと', 'son, bruit', '音'], ['たかい', 'cher, haut', '高い'],
  ['つくえ', 'bureau (meuble)', '机'], ['きって', 'timbre', '切手'],

  ['いぬ', 'chien', '犬'], ['ねこ', 'chat', '猫'], ['なつ', 'été', '夏'], ['なに', 'quoi', '何'],
  ['にく', 'viande', '肉'], ['さかな', 'poisson', '魚'], ['おなか', 'ventre', 'お腹'], ['おかね', 'argent', 'お金'],
  ['にし', 'ouest', '西'], ['いなか', 'campagne', '田舎'], ['いのち', 'la vie', '命'], ['きつね', 'renard', '狐'],
  ['たぬき', 'tanuki', '狸'], ['たのしい', 'amusant', '楽しい'],

  ['はな', 'fleur', '花'], ['はし', 'baguettes', '箸'], ['ほし', 'étoile', '星'], ['ひと', 'personne', '人'],
  ['はち', 'huit', '八'], ['ふね', 'bateau', '船'], ['はこ', 'boîte', '箱'], ['ふく', 'vêtements', '服'],
  ['ほね', 'os', '骨'], ['へた', 'maladroit', '下手'], ['ひこうき', 'avion', '飛行機'],

  ['まち', 'ville', '町'], ['みみ', 'oreilles', '耳'], ['あめ', 'pluie', '雨'], ['うみ', 'mer', '海'],
  ['くも', 'nuage', '雲'], ['むし', 'insecte', '虫'], ['まめ', 'haricot', '豆'], ['もち', 'gâteau de riz', '餅'],
  ['いま', 'maintenant', '今'], ['なまえ', 'nom', '名前'], ['のみもの', 'boisson', '飲み物'],
  ['さむい', 'froid', '寒い'], ['あたま', 'tête', '頭'],

  ['やま', 'montagne', '山'], ['ゆき', 'neige', '雪'], ['やさい', 'légumes', '野菜'], ['ゆめ', 'rêve', '夢'],
  ['ふゆ', 'hiver', '冬'], ['へや', 'chambre', '部屋'], ['やすい', 'pas cher', '安い'],
  ['おやすみ', 'bonne nuit'], ['おゆ', 'eau chaude', 'お湯'], ['つよい', 'fort', '強い'],

  ['よる', 'la nuit', '夜'], ['とり', 'oiseau', '鳥'], ['さくら', 'cerisier', '桜'], ['くるま', 'voiture', '車'],
  ['しろ', 'blanc', '白'], ['くろ', 'noir', '黒'], ['さようなら', 'au revoir'], ['はる', 'printemps', '春'],
  ['くすり', 'médicament', '薬'], ['まつり', 'fête populaire', '祭り'], ['いろ', 'couleur', '色'],
  ['そら', 'ciel', '空'], ['さる', 'singe', '猿'], ['かえる', 'grenouille', '蛙'], ['これ', 'ceci'],
  ['いくら', 'combien (prix)'],

  ['ほん', 'livre', '本'], ['にほん', 'Japon', '日本'], ['みかん', 'mandarine', '蜜柑'], ['てんき', 'la météo', '天気'],
  ['わたし', 'moi', '私'], ['にわ', 'jardin', '庭'], ['かわ', 'rivière', '川'],
  ['こんにちは', 'bonjour', '', 'konnichiwa'], ['すみません', 'excusez-moi'], ['おんせん', 'source thermale', '温泉'],
  ['せんせい', 'professeur', '先生'], ['かわいい', 'mignon', '可愛い'], ['しんかんせん', 'train à grande vitesse', '新幹線'],
  ['こうえん', 'parc', '公園'],

  ['ありがとう', 'merci'], ['ぎんこう', 'banque', '銀行'], ['げんき', 'en forme', '元気'], ['かぎ', 'clé', '鍵'],
  ['ごはん', 'repas, riz', 'ご飯'], ['うさぎ', 'lapin', '兎'], ['ごめんなさい', 'pardon'], ['おにぎり', 'boule de riz'],
  ['いちご', 'fraise', '苺'], ['がくせい', 'étudiant', '学生'], ['えいが', 'film', '映画'], ['おんがく', 'musique', '音楽'],

  ['みず', 'eau', '水'], ['かぞく', 'famille', '家族'], ['かぜ', 'vent', '風'], ['ちず', 'plan, carte', '地図'],
  ['すずしい', 'frais (temps)', '涼しい'], ['しずか', 'calme', '静か'], ['ひつじ', 'mouton', '羊'],
  ['あじ', 'goût', '味'], ['ねずみ', 'souris', '鼠'], ['ぞう', 'éléphant', '象'], ['じかん', 'temps, heure', '時間'],

  ['ともだち', 'ami', '友達'], ['でんわ', 'téléphone', '電話'], ['だいがく', 'université', '大学'],
  ['からだ', 'corps', '体'], ['くだもの', 'fruit', '果物'], ['どこ', 'où'], ['どうぞ', 'je vous en prie'],
  ['まど', 'fenêtre', '窓'], ['いただきます', 'bon appétit'], ['こども', 'enfant', '子供'], ['だれ', 'qui', '誰'],
  ['つづき', 'la suite', '続き'], ['はなぢ', 'saignement de nez', '鼻血'],

  ['たまご', 'œuf', '卵'], ['かばん', 'sac', '鞄'], ['はなび', 'feu d’artifice', '花火'], ['ぜんぶ', 'tout', '全部'],
  ['こんばんは', 'bonsoir', '', 'konbanwa'], ['ぼうし', 'chapeau', '帽子'], ['かぶき', 'théâtre kabuki', '歌舞伎'],
  ['おべんとう', 'bento', 'お弁当'], ['ことば', 'mot, parole', '言葉'], ['へび', 'serpent', '蛇'],
  ['がんばって', 'courage !', '頑張って'], ['おばけ', 'fantôme', 'お化け'], ['そば', 'nouilles de sarrasin', '蕎麦'],
  ['たべる', 'manger', '食べる'],

  ['えんぴつ', 'crayon', '鉛筆'], ['てんぷら', 'tempura', '天ぷら'], ['さんぽ', 'promenade', '散歩'],
  ['かんぱい', 'santé ! (trinquer)', '乾杯'], ['しっぽ', 'queue (animal)', '尻尾'], ['はっぱ', 'feuille', '葉っぱ'],
  ['せんぱい', 'aîné (école, travail)', '先輩'], ['いっぱい', 'plein, beaucoup'],

  ['おちゃ', 'thé', 'お茶'], ['きょう', 'aujourd’hui', '今日'], ['しゃしん', 'photo', '写真'],
  ['きゅうり', 'concombre', '胡瓜'], ['しゅみ', 'passe-temps', '趣味'], ['でんしゃ', 'train', '電車'],
  ['じてんしゃ', 'vélo', '自転車'], ['いしゃ', 'médecin', '医者'], ['とうきょう', 'Tokyo', '東京'],
  ['きょうと', 'Kyoto', '京都'], ['しゅくだい', 'devoirs', '宿題'], ['おもちゃ', 'jouet', '玩具'],
  ['ちょっと', 'un peu'], ['しょうゆ', 'sauce soja', '醤油'], ['かしゅ', 'chanteur', '歌手'], ['ちゅうい', 'attention', '注意'],

  ['りょこう', 'voyage', '旅行'], ['ひゃく', 'cent', '百'], ['りゅう', 'dragon', '竜'], ['みょうじ', 'nom de famille', '苗字'],
  ['りょうり', 'cuisine', '料理'], ['さんみゃく', 'chaîne de montagnes', '山脈'], ['こんにゃく', 'konjac'],
  ['ひょう', 'léopard', '豹'],

  ['じゅぎょう', 'cours', '授業'], ['ぎゅうにゅう', 'lait', '牛乳'], ['だいじょうぶ', 'ça va, pas de souci', '大丈夫'],
  ['にんじゃ', 'ninja', '忍者'], ['じゃがいも', 'pomme de terre'], ['じょうず', 'doué', '上手'],
  ['きんぎょ', 'poisson rouge', '金魚'], ['じんじゃ', 'sanctuaire shinto', '神社'], ['ぎょうざ', 'raviolis grillés', '餃子'],
  ['じゅう', 'dix', '十'],

  ['びょういん', 'hôpital', '病院'], ['びょうき', 'maladie', '病気'], ['さんびゃく', 'trois cents', '三百'],
  ['ろっぴゃく', 'six cents', '六百'], ['はっぴょう', 'exposé', '発表'], ['ぴょんぴょん', 'en sautillant'],
  ['びゅうびゅう', 'le vent qui siffle']
];

const katakanaWords = [
  ['エア', 'air'],
  ['ケーキ', 'gâteau'], ['カカオ', 'cacao'], ['ココア', 'chocolat chaud'], ['キウイ', 'kiwi'], ['オーケー', 'OK'],

  ['アイス', 'glace'], ['スイス', 'Suisse'], ['キス', 'bisou'], ['ソース', 'sauce'], ['スキー', 'ski'],
  ['ケース', 'étui'], ['サーカス', 'cirque'], ['コース', 'parcours'], ['シーソー', 'balançoire à bascule'],

  ['タクシー', 'taxi'], ['テスト', 'examen'], ['スカート', 'jupe'], ['タイ', 'Thaïlande'], ['セーター', 'pull'],
  ['コート', 'manteau'], ['ステーキ', 'steak'], ['スケート', 'patinage'], ['チケット', 'billet'],
  ['サッカー', 'football'], ['クッキー', 'cookie'], ['シーツ', 'drap'],

  ['テニス', 'tennis'], ['ノート', 'cahier'], ['ネクタイ', 'cravate'], ['ココナッツ', 'noix de coco'],
  ['カヌー', 'canoë'], ['スニーカー', 'baskets'], ['ツナ', 'thon en boîte'], ['サウナ', 'sauna'],

  ['コーヒー', 'café (boisson)'], ['ナイフ', 'couteau'], ['ハート', 'cœur'], ['ヒーター', 'chauffage'],
  ['スカーフ', 'foulard'], ['ホットケーキ', 'pancake'],

  ['トマト', 'tomate'], ['アニメ', 'dessin animé'], ['ハム', 'jambon'], ['メモ', 'note rapide'], ['マスク', 'masque'],
  ['チーム', 'équipe'], ['ホーム', 'quai de gare'], ['スマホ', 'smartphone'],

  ['タイヤ', 'pneu'], ['ヨーヨー', 'yo-yo'], ['カヤック', 'kayak'], ['ユーモア', 'humour'],

  ['カメラ', 'appareil photo'], ['ホテル', 'hôtel'], ['トイレ', 'toilettes'], ['ミルク', 'lait (en café, bébé)'],
  ['タオル', 'serviette'], ['カレー', 'curry'], ['クラス', 'classe'], ['アメリカ', 'États-Unis'], ['イタリア', 'Italie'],
  ['オムライス', 'omelette au riz'], ['クリスマス', 'Noël'], ['ルール', 'règle'], ['カラオケ', 'karaoké'], ['メール', 'e-mail'],

  ['ラーメン', 'ramen'], ['ワイン', 'vin'], ['レストラン', 'restaurant'], ['フランス', 'France'], ['メロン', 'melon'],
  ['レモン', 'citron'], ['ワニ', 'crocodile'], ['マラソン', 'marathon'], ['ハンカチ', 'mouchoir'], ['ライオン', 'lion'],
  ['トンネル', 'tunnel'],

  ['ギター', 'guitare'], ['ゲーム', 'jeu vidéo'], ['マンガ', 'manga'], ['ゴリラ', 'gorille'], ['グラス', 'verre à pied'],
  ['ガム', 'chewing-gum'], ['サングラス', 'lunettes de soleil'], ['イギリス', 'Royaume-Uni'], ['ゴルフ', 'golf'],

  ['チーズ', 'fromage'], ['サイズ', 'taille'], ['ジーンズ', 'jean'], ['ゼロ', 'zéro'], ['クイズ', 'quiz'],
  ['マヨネーズ', 'mayonnaise'], ['ラジオ', 'radio'], ['レジ', 'caisse (magasin)'], ['オレンジ', 'orange'],

  ['サラダ', 'salade'], ['ドア', 'porte'], ['アイドル', 'idole (pop star)'], ['カナダ', 'Canada'], ['ドイツ', 'Allemagne'],
  ['インド', 'Inde'], ['サンダル', 'sandales'], ['カード', 'carte (paiement)'], ['サンドイッチ', 'sandwich'],
  ['ドーナツ', 'donut'], ['ドラマ', 'série télé'], ['デート', 'rendez-vous amoureux'], ['ダンス', 'danse'],

  ['バス', 'bus'], ['テレビ', 'télévision'], ['ビール', 'bière'], ['ベッド', 'lit'], ['バナナ', 'banane'],
  ['ボール', 'ballon'], ['バター', 'beurre'], ['ビル', 'immeuble'], ['コンビニ', 'supérette'], ['テーブル', 'table'],
  ['バイク', 'moto'], ['ハンバーガー', 'hamburger'], ['ロボット', 'robot'], ['ゾンビ', 'zombie'], ['ズボン', 'pantalon'],

  ['パン', 'pain'], ['ピザ', 'pizza'], ['デパート', 'grand magasin'], ['スーパー', 'supermarché'], ['スープ', 'soupe'],
  ['ペン', 'stylo'], ['パスタ', 'pâtes'], ['ピアノ', 'piano'], ['スペイン', 'Espagne'], ['アパート', 'appartement'],
  ['スプーン', 'cuillère'], ['プール', 'piscine'], ['ポスト', 'boîte aux lettres'], ['パンダ', 'panda'], ['ポケット', 'poche'],

  ['シャツ', 'chemise'], ['チョコ', 'chocolat'], ['シャワー', 'douche'], ['ショー', 'spectacle'], ['キャンプ', 'camping'],
  ['シャンプー', 'shampoing'], ['ケチャップ', 'ketchup'], ['キャベツ', 'chou'], ['チャンス', 'opportunité'],
  ['シュークリーム', 'chou à la crème'], ['チャーハン', 'riz sauté'], ['チューリップ', 'tulipe'],

  ['メニュー', 'menu'], ['ニュース', 'les infos'], ['リュック', 'sac à dos'], ['ミュージアム', 'musée'], ['ニューヨーク', 'New York'],

  ['ジュース', 'jus de fruits'], ['ジャム', 'confiture'], ['ジャケット', 'veste'], ['ジャズ', 'jazz'], ['ギャグ', 'gag'],
  ['ジョギング', 'jogging'], ['ジョーク', 'blague'],

  ['コンピューター', 'ordinateur'], ['インタビュー', 'interview'], ['デビュー', 'les débuts (artiste)'],
  ['ピューマ', 'puma'], ['レビュー', 'avis client']
];

const DOUBLE_PARENT = { hiragana: 'h-つ', katakana: 'k-ツ' };

const makeWord = script => ([char, fr, kanji = '', romaji = '']) => {
  const tokens = tokenize(char);
  if (!tokens) throw new Error(`Mot non découpable : ${char}`);
  const kanaIds = [...new Set(tokens.map(t => (t.mark === 'double' ? DOUBLE_PARENT[script] : t.id)).filter(Boolean))];
  const unit = kanaIds.map(id => unitOfKana.get(id)).reduce((last, u) => (u.index > last.index ? u : last));
  return { id: `w-${char}`, char, fr, kanji, script, tokens, kanaIds, unitId: unit.id, romaji: romaji || romanize(tokens) };
};

export const words = [
  ...hiraganaWords.map(makeWord('hiragana')),
  ...katakanaWords.map(makeWord('katakana'))
];
export const wordById = new Map(words.map(w => [w.id, w]));
export const wordsOfUnit = unitId => words.filter(w => w.unitId === unitId);

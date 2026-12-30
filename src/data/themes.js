import { words } from './words.js';

const specs = [
  { id: 'base', jp: 'やあ', name: 'Bonjour et compagnie', list: 'こんにちは ありがとう すみません いいえ こんばんは おやすみ さようなら ごめんなさい どうぞ いただきます だいじょうぶ がんばって かんぱい オーケー いい ちょっと' },
  { id: 'questions', jp: 'なに', name: 'Demander, montrer', list: 'わたし これ なに どこ だれ いくら ここ そこ なまえ みょうじ ぜんぶ いっぱい' },
  { id: 'gens', jp: 'ひと', name: 'Les gens', list: 'ひと ともだち かぞく こども せんせい がくせい せんぱい いしゃ かしゅ アイドル にんじゃ チーム' },
  { id: 'corps', jp: 'からだ', name: 'Le corps, la santé', list: 'からだ あたま かお みみ おなか あし ほね こえ はなぢ くすり びょうき びょういん ハート しっぽ' },
  { id: 'animaux', jp: 'いぬ', name: 'Les animaux', list: 'いぬ ねこ とり さかな うし うさぎ さる きつね たぬき かえる むし ひつじ ねずみ ぞう へび きんぎょ ひょう たこ りゅう ワニ ライオン ゴリラ パンダ ピューマ' },
  { id: 'cuisine', jp: 'ごはん', name: 'Manger japonais', list: 'ごはん すし にく やさい たまご おにぎり もち おべんとう そば てんぷら ぎょうざ ラーメン しお しょうゆ まめ こんにゃく きゅうり じゃがいも おかし りょうり あじ はし たべる おいしい カレー オムライス チャーハン' },
  { id: 'monde', jp: 'パン', name: 'Manger d’ailleurs', list: 'パン ケーキ アイス チーズ バター ハム サラダ スープ ピザ パスタ ステーキ サンドイッチ ハンバーガー ホットケーキ クッキー チョコ ドーナツ シュークリーム ジャム ソース ケチャップ マヨネーズ ツナ ガム カカオ メニュー' },
  { id: 'fruits', jp: 'いちご', name: 'Fruits et légumes', list: 'くだもの いちご みかん かき バナナ レモン オレンジ メロン キウイ ココナッツ トマト キャベツ' },
  { id: 'boissons', jp: 'おちゃ', name: 'Les boissons', list: 'みず おちゃ のみもの おゆ さけ ぎゅうにゅう コーヒー ココア ミルク ジュース ビール ワイン グラス' },
  { id: 'nature', jp: 'やま', name: 'La nature', list: 'やま うみ かわ そら はな さくら つき ほし いし いけ にわ はっぱ せかい いのち さんみゃく おんせん チューリップ エア' },
  { id: 'temps', jp: 'あめ', name: 'Le temps qu’il fait', list: 'てんき あめ ゆき かぜ くも はる なつ あき ふゆ さむい すずしい びゅうびゅう' },
  { id: 'heures', jp: 'いま', name: 'Quand ?', list: 'いま きょう あさ よる じかん とけい つづき クリスマス デビュー' },
  { id: 'decrire', jp: 'あか', name: 'Couleurs et qualités', list: 'いろ あか あお あおい しろ くろ おおきい ちいさい たかい やすい つよい かわいい たのしい しずか げんき じょうず へた すき サイズ' },
  { id: 'nombres', jp: 'じゅう', name: 'Les nombres', list: 'ゼロ はち じゅう ひゃく さんびゃく ろっぴゃく' },
  { id: 'maison', jp: 'へや', name: 'La maison', list: 'いえ へや まど ドア かぎ つくえ いす はこ でんわ トイレ シャワー シャンプー タオル シーツ ベッド テーブル テレビ ラジオ ヒーター アパート ナイフ スプーン' },
  { id: 'affaires', jp: 'かばん', name: 'Vêtements et affaires', list: 'ふく くつ ぼうし かさ かばん おかね シャツ ズボン スカート セーター コート ジャケット ジーンズ ネクタイ スカーフ スニーカー サンダル サングラス マスク ハンカチ リュック ポケット カメラ スマホ カード ケース' },
  { id: 'ville', jp: 'まち', name: 'En ville', list: 'まち うえ そと こうえん ぎんこう じんじゃ レストラン ホテル コンビニ スーパー デパート ビル レジ ポスト プール サウナ ミュージアム きって' },
  { id: 'voyage', jp: 'えき', name: 'Voyager', list: 'えき でんしゃ ちかてつ しんかんせん くるま じてんしゃ ひこうき ふね くうこう りょこう ちず バス タクシー バイク タイヤ トンネル ホーム チケット' },
  { id: 'pays', jp: 'にほん', name: 'Pays et villes', list: 'にほん とうきょう きょうと いなか にし フランス スペイン イタリア スイス ドイツ イギリス アメリカ カナダ インド タイ ニューヨーク' },
  { id: 'ecole', jp: 'ほん', name: 'École et travail', list: 'ほん えんぴつ ことば しゅくだい じゅぎょう だいがく したく はっぴょう ちゅうい ノート ペン メモ クラス テスト ルール コンピューター メール ニュース インタビュー レビュー' },
  { id: 'loisirs', jp: 'うた', name: 'Loisirs et sorties', list: 'うた おんがく えいが しゃしん しゅみ さんぽ まつり はなび かぶき おもちゃ おばけ おと カラオケ アニメ マンガ ゲーム ギター ピアノ ジャズ ダンス ドラマ ショー サーカス クイズ キャンプ ロボット ゾンビ シーソー ヨーヨー' },
  { id: 'sport', jp: 'スキー', name: 'Le sport', list: 'サッカー テニス スキー スケート ゴルフ マラソン ジョギング ボール カヌー カヤック コース' },
  { id: 'vie', jp: 'ゆめ', name: 'Agir et ressentir', list: 'いく かう かく きく あう あい ゆめ うそ キス デート チャンス ユーモア ジョーク ギャグ ぴょんぴょん' }
];

const byChar = new Map(words.map(w => [w.char, w]));
export const themes = specs.map(({ list, ...theme }) => ({ ...theme, words: list.split(' ').map(c => byChar.get(c)).filter(Boolean) }));
export const themeById = new Map(themes.map(t => [t.id, t]));
export const themeOfWord = new Map(themes.flatMap(t => t.words.map(w => [w.id, t])));

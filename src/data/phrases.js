import { kanaById } from './kana.js';
import { particleLessons, ROLES } from './particles.js';
import { romanize, tokenize } from './words.js';

const SPOKEN = { は: 'わ', へ: 'え', を: 'お', こんにちは: 'こんにちわ' };
const GLOSS = {
  は: '(thème)', を: '(objet)', に: 'à', で: 'à, en', が: '(précise)', の: 'de', か: '?', も: 'aussi', と: 'et, avec', から: 'depuis', まで: 'jusqu’à', ね: 'hein', よ: 'tu sais',
  です: 'c’est', わたし: 'moi', これ: 'ceci', それ: 'cela', なに: 'quoi', なん: 'quoi', どこ: 'où', きょう: 'aujourd’hui',
  きのう: 'hier', あした: 'demain', みず: 'eau', すし: 'sushi', えいが: 'film', にほんご: 'japonais (langue)', にほん: 'Japon',
  うち: 'chez soi', えき: 'gare', ねこ: 'chat', ラーメン: 'ramen', ください: 's’il vous plaît', とうきょう: 'Tokyo',
  メニュー: 'menu', おねがいします: 's’il vous plaît', がくせい: 'étudiant', マリー: 'Marie', すき: 'aimé',
  たべます: 'manger', のみます: 'boire', みます: 'regarder', いきます: 'aller', たべました: 'avoir mangé'
};
const PARTICLES = Object.keys(ROLES);
const GROUP_ENDS = ['は', 'を', 'に', 'で', 'が', 'も', 'から', 'まで'];
const TIMES = ['きのう', 'あした'];

const specs = [
  {
    id: 'saluer', jp: 'あいさつ', name: 'Se débrouiller tout de suite',
    rule: 'Rien à construire ici : ces phrases s’apprennent d’un bloc. ございます rend la phrase plus polie.',
    list: [
      ['こんにちは=bonjour', 'こんにちは', 'Bonjour (en journée)'],
      ['ありがとう=merci ございます=(poli)', 'ありがとうございます', 'Merci beaucoup'],
      ['すみません=excusez-moi', 'すみません', 'Excusez-moi'],
      ['おはよう=bonjour ございます=(poli)', 'おはようございます', 'Bonjour (le matin)'],
      ['はじめまして=enchanté', 'はじめまして', 'Enchanté (première rencontre)'],
      ['わかりません=ne pas comprendre', '分かりません', 'Je ne comprends pas'],
      ['もう=encore いちど=une fois おねがいします', 'もう一度お願いします', 'Encore une fois, s’il vous plaît'],
      ['だいじょうぶ=pas de souci です', '大丈夫です', 'Ça va, pas de souci'],
      ['また=à nouveau あした', 'また明日', 'À demain']
    ]
  },
  {
    id: 'etre', jp: 'です', name: 'Dire « A, c’est B »',
    rule: 'は annonce de quoi on parle. Dans ce rôle, il se lit « wa ». です finit la phrase : c’est, je suis, il est.',
    list: [
      ['わたし は マリー です', '私はマリーです', 'Je suis Marie'],
      ['わたし は フランスじん=Français です', '私はフランス人です', 'Je suis de nationalité française'],
      ['わたし は がくせい です', '私は学生です', 'Je suis étudiant'],
      ['たなか=Tanaka さん=M. ou Mme は せんせい=professeur です', '田中さんは先生です', 'Tanaka-san est professeur'],
      ['ともだち=ami は にほんじん=Japonais です', '友達はにほん人です', 'Mon ami est japonais'],
      ['きょう は やすみ=jour de repos です', '今日は休みです', 'Aujourd’hui, c’est jour de repos'],
      ['わたし の なまえ=nom は マリー です', '私の名前はマリーです', 'Mon nom est Marie']
    ]
  },
  {
    id: 'quoi', jp: 'なに', name: 'Demander ce que c’est',
    rule: 'これ : ceci, près de moi. それ : cela, près de toi. あれ : là-bas. Ajoute か à la fin et la phrase devient une question.',
    list: [
      ['これ は なん です か', 'これはなんですか？', 'Qu’est-ce que c’est, ceci ?'],
      ['これ は みず です', 'これは水です', 'Ceci est de l’eau'],
      ['それ は おちゃ=thé です か', 'それはお茶ですか？', 'Ça, c’est du thé ?'],
      ['それ は わたし の かばん=sac です', 'それは私のかばんです', 'Ça, c’est mon sac'],
      ['あれ=là-bas は えき です か', 'あれは駅ですか？', 'Là-bas, c’est la gare ?'],
      ['あの=là-bas ひと=personne は だれ=qui です か', 'あの人は誰ですか？', 'Qui est cette personne, là-bas ?'],
      ['いくら=combien です か', 'いくらですか？', 'C’est combien ?']
    ]
  },
  {
    id: 'verbes', jp: 'たべる', name: 'Manger, boire, regarder',
    rule: 'Le verbe va toujours à la fin. を se lit « o » et suit la chose qu’on mange ou qu’on regarde. Je, tu, il : le verbe ne change pas.',
    list: [
      ['すし を たべます', 'すしを食べます', 'Je mange des sushis'],
      ['みず を のみます', '水を飲みます', 'Je bois de l’eau'],
      ['えいが を みます', '映画を見ます', 'Je regarde un film'],
      ['ほん=livre を よみます=lire', '本を読みます', 'Je lis un livre'],
      ['コーヒー=café を のみます か', 'コーヒーを飲みますか？', 'Tu bois du café ?'],
      ['おんがく=musique を ききます=écouter', '音楽を聞きます', 'J’écoute de la musique'],
      ['パン=pain を かいます=acheter', 'パンを買います', 'J’achète du pain'],
      ['にほんご を べんきょう=étude します=faire', '日本語を勉強します', 'J’étudie le japonais'],
      ['なに を たべます か', '何を食べますか？', 'Qu’est-ce que tu manges ?']
    ]
  },
  {
    id: 'lieux', jp: 'どこ', name: 'Aller quelque part',
    rule: 'に montre où l’on va, ou bien où se trouve quelqu’un. で montre où l’on fait quelque chose.',
    list: [
      ['えき は どこ です か', '駅はどこですか？', 'Où est la gare ?'],
      ['にほん に いきます', 'にほんに行きます', 'Je vais au Japon'],
      ['うち に かえります=rentrer', 'うちに帰ります', 'Je rentre à la maison'],
      ['レストラン=restaurant で たべます', 'レストランで食べます', 'Je mange au restaurant'],
      ['トイレ=toilettes は どこ です か', 'トイレはどこですか？', 'Où sont les toilettes ?'],
      ['うち で えいが を みます', 'うちで映画を見ます', 'Je regarde un film à la maison'],
      ['ねこ は うち に います=se trouver', '猫はうちにいます', 'Le chat est à la maison'],
      ['あした とうきょう に いきます', '明日、東京に行きます', 'Demain, je vais à Tokyo']
    ]
  },
  {
    id: 'envies', jp: 'すき', name: 'J’aime, je veux',
    rule: 'が suit ce qu’on aime ou ce qu’on veut. Pour « je veux faire », ます devient たいです : たべます donne たべたいです.',
    list: [
      ['ねこ が すき です', '猫が好きです', 'J’aime les chats'],
      ['なに が すき です か', '何が好きですか？', 'Qu’est-ce que tu aimes ?'],
      ['ラーメン が だいすき=adoré です', 'ラーメンが大好きです', 'J’adore les ramen'],
      ['みず が ほしい=voulu です', '水が欲しいです', 'Je veux de l’eau'],
      ['にほん に いきたい=vouloir aller です', 'にほんに行きたいです', 'Je veux aller au Japon'],
      ['すし を たべたい=vouloir manger です', 'すしを食べたいです', 'Je veux manger des sushis'],
      ['にほんご が すき です', '日本語が好きです', 'J’aime le japonais']
    ]
  },
  {
    id: 'non', jp: 'いいえ', name: 'Dire non',
    rule: 'ます devient ません : のみます, je bois ; のみません, je ne bois pas. Et です devient じゃ ないです.',
    list: [
      ['にく=viande を たべません=ne pas manger', '肉を食べません', 'Je ne mange pas de viande'],
      ['おさけ=alcool を のみません=ne pas boire', 'お酒を飲みません', 'Je ne bois pas d’alcool'],
      ['テレビ=télé を みません=ne pas regarder', 'テレビを見ません', 'Je ne regarde pas la télé'],
      ['きょう は いきません=ne pas aller', '今日は行きません', 'Aujourd’hui, je n’y vais pas'],
      ['おかね=argent が ありません=ne pas avoir', 'お金がありません', 'Je n’ai pas d’argent'],
      ['がくせい じゃ=(négation) ないです=ne pas être', '学生じゃ無いです', 'Je ne suis pas étudiant'],
      ['にほんご が わかりません=ne pas comprendre', '日本語が分かりません', 'Je ne comprends pas le japonais']
    ]
  },
  {
    id: 'hier', jp: 'きのう', name: 'Raconter hier',
    rule: 'ます devient ました : たべます, je mange ; たべました, j’ai mangé. で dit aussi avec quoi on fait la chose : でんしゃで, en train.',
    list: [
      ['すし を たべました', 'すしを食べました', 'J’ai mangé des sushis'],
      ['きのう えいが を みました=avoir regardé', '昨日、映画を見ました', 'Hier, j’ai regardé un film'],
      ['ともだち=ami に あいました=avoir rencontré', '友達に会いました', 'J’ai vu un ami'],
      ['とうきょう に いきました=être allé', '東京に行きました', 'Je suis allé à Tokyo'],
      ['きのう なに を しました=avoir fait か', '昨日、何をしましたか？', 'Qu’est-ce que tu as fait hier ?'],
      ['でんしゃ=train で きました=être venu', '電車で来ました', 'Je suis venu en train'],
      ['もう=déjà たべました か', 'もう食べましたか？', 'Tu as déjà mangé ?']
    ]
  },
  {
    id: 'decrire', jp: 'おおきい', name: 'Décrire',
    rule: 'L’adjectif se met juste avant le nom, ou juste avant です. とても veut dire « très ». ね à la fin : « hein ? ».',
    list: [
      ['この=ce ラーメン は おいしい=bon です', 'このラーメンは美味しいです', 'Ces ramen sont bons'],
      ['とても=très おおきい=grand です', 'とても大きいです', 'C’est très grand'],
      ['たかい=cher です ね=hein', '高いですね', 'C’est cher, hein ?'],
      ['きょう は さむい=froid です', '今日は寒いです', 'Il fait froid aujourd’hui'],
      ['あたらしい=neuf くるま=voiture です', '新しい車です', 'C’est une voiture neuve'],
      ['にほんご は おもしろい=intéressant です', '日本語は面白いです', 'Le japonais, c’est intéressant'],
      ['ちいさい=petit ねこ が います=il y a', '小さい猫がいます', 'Il y a un petit chat']
    ]
  },
  {
    id: 'ville', jp: 'ください', name: 'Au restaurant, en ville',
    rule: 'Une chose, puis を ください : « donnez-moi ça ». Un verbe en て, puis ください : « faites ça, s’il vous plaît ».',
    list: [
      ['これ を ください', 'これをください', 'Donnez-moi ceci, s’il vous plaît'],
      ['みず を ください', '水をください', 'De l’eau, s’il vous plaît'],
      ['ちょっと=un peu まって=attendre ください', 'ちょっと待ってください', 'Attendez un peu, s’il vous plaît'],
      ['メニュー を みせて=montrer ください', 'メニューを見せてください', 'Montrez-moi le menu, s’il vous plaît'],
      ['ゆっくり=lentement はなして=parler ください', 'ゆっくり話してください', 'Parlez lentement, s’il vous plaît'],
      ['えいご=anglais の メニュー が あります=il y a か', '英語のメニューがありますか？', 'Vous avez un menu en anglais ?'],
      ['カード=carte で はらえます=pouvoir payer か', 'カードで払えますか？', 'Je peux payer par carte ?'],
      ['おかいけい=addition を おねがいします', 'お会計をお願いします', 'L’addition, s’il vous plaît']
    ]
  }
];

function chunkOf(spec) {
  const [char, own] = spec.split('=');
  const tokens = tokenize(char);
  return {
    char, gloss: own || GLOSS[char], tokens,
    romaji: romanize(tokenize(SPOKEN[char] || char)),
    script: /[ァ-ヶ]/.test(char) ? 'katakana' : 'hiragana',
    particle: PARTICLES.includes(char),
    kanaIds: tokens.filter(t => !t.mark).map(t => t.id).filter(id => kanaById.has(id))
  };
}

const splitChunks = text => text.split(/ (?=[ぁ-ヶー]+(?:=| |$))/).map(chunkOf);

const makeChapters = (list, course) => list.map(({ list, ...chapter }) => ({
  ...chapter,
  course,
  phrases: list.map(([text, written, fr, why]) => {
    const chunks = splitChunks(text);
    const char = chunks.map(c => c.char).join('');
    return {
      id: `p-${char}`, chapterId: chapter.id, char, written, fr, why, chunks, script: 'hiragana',
      romaji: chunks.map(c => c.romaji).join(' '),
      spoken: chunks.map(c => SPOKEN[c.char] || c.char).join('')
    };
  })
}));
export const chapters = makeChapters(specs, 'phrases');
export const particles = makeChapters(particleLessons, 'particles');
export const allChapters = [...chapters, ...particles];
export const phrases = allChapters.flatMap(c => c.phrases);
export const phraseById = new Map(phrases.map(p => [p.id, p]));
export const chapterById = new Map(allChapters.map(c => [c.id, c]));

function groupsOf(chars) {
  const groups = [];
  let open = [];
  chars.forEach((char, i) => {
    open.push(char);
    const closes = GROUP_ENDS.includes(char) || (TIMES.includes(char) && !GROUP_ENDS.includes(chars[i + 1]));
    if (closes) { groups.push(open.join('')); open = []; }
  });
  return { groups, end: open.join('') };
}

export function isValidOrder(phrase, chars) {
  const wanted = groupsOf(phrase.chunks.map(c => c.char));
  const given = groupsOf(chars);
  const topic = groups => groups.findIndex(g => g.endsWith('は'));
  return given.end === wanted.end
    && topic(given.groups) === topic(wanted.groups)
    && [...given.groups].sort().join('|') === [...wanted.groups].sort().join('|');
}

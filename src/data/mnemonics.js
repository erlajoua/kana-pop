import { comboParts, kanaById } from './kana.js';

const written = {
  あ: 'Une croix, puis une boucle : un « a » qui fait un nœud.',
  い: 'Deux traits côte à côte, comme deux « i » sans leur point.',
  う: 'Une oreille penchée qui demande : « ou ? »',
  え: 'Un oiseau huppé qui s’élance : « hé ! »',
  お: 'Une balle de golf juste à côté du trou : « oh ! »',
  か: 'Un couteau qui tranche, et l’éclat qui vole : « ka ! »',
  き: 'Une clé avec ses deux dents. Clé se dit « key » en anglais.',
  く: 'Le bec grand ouvert d’un coucou.',
  け: 'Un « l » et un « t » côte à côte.',
  こ: 'Deux petits traits : le haut et le bas d’un cocon.',
  さ: 'Comme き, avec une seule barre au lieu de deux.',
  し: 'Un hameçon. « Chi… chut, on pêche. »',
  す: 'Une paille qui fait une boucle avant le verre.',
  せ: 'Une bouche ouverte avec une dent qui dépasse.',
  そ: 'Un zigzag sans lever la main, comme un fil qui saute.',
  た: 'Regarde bien : un « t » à gauche, un « a » à droite.',
  ち: 'Un 5 un peu arrondi.',
  つ: 'Une vague. La première syllabe de « tsunami ».',
  て: 'Un « T » dont la barre a coulé.',
  と: 'Un orteil avec une épine plantée dedans.',
  な: 'Une croix à gauche, un nœud à droite.',
  に: 'Un poteau, puis こ : « ni » l’un « ni » l’autre.',
  ぬ: 'Des nouilles emmêlées, avec une boucle au bout.',
  ね: 'Un chat, neko, dont la queue fait une boucle.',
  の: 'Un panneau d’interdiction : « no ! »',
  は: 'Un poteau, une croix, une boucle.',
  ひ: 'Un grand sourire : « hi hi ! »',
  ふ: 'Le mont Fuji et ses nuages autour.',
  へ: 'Une petite colline. Même dessin en katakana.',
  ほ: 'Comme は, avec une barre de plus en haut.',
  ま: 'Deux barres et une boucle : maman, les bras ouverts.',
  み: 'On dirait « 21 » écrit à la main.',
  む: 'Une vache qui fait « meuh », avec sa mouche à droite.',
  め: 'Comme ぬ sans la boucle finale. め veut aussi dire « œil ».',
  も: 'L’hameçon し avec deux appâts.',
  や: 'Un yack et sa corne.',
  ゆ: 'Un poisson vu de profil : « you-hou ! »',
  よ: 'Un yo-yo au bout de son fil.',
  ら: 'Un 5 dont la barre s’est envolée.',
  り: 'Deux roseaux au bord de la rivière.',
  る: 'Un 3 qui finit par une boucle.',
  れ: 'Comme ね, mais la queue part vers l’extérieur.',
  ろ: 'Comme る sans la boucle : un simple 3.',
  わ: 'Comme ね, mais le ventre reste rond et ouvert.',
  を: 'Se prononce « o ». Il marque le complément d’objet.',
  ん: 'Un « n » écrit à la main, un peu penché.',
  ア: 'Le haut d’un « A », plié sur le côté.',
  イ: 'Un chevalet de peintre vu de profil.',
  ウ: 'Comme う, avec des angles et un toit fermé.',
  エ: 'Une poutre en métal : elle tient l’étage.',
  オ: 'Un chanteur d’opéra, bras écartés : « oh ! »',
  カ: 'Comme か, sans l’éclat.',
  キ: 'Le haut de き, tout droit.',
  ク: 'Une toque de cuisinier vue de côté.',
  ケ: 'Un « K » qui a basculé.',
  コ: 'Deux coins d’une boîte ouverte à gauche.',
  サ: 'Une barrière : deux poteaux, une planche.',
  シ: 'Les petits traits sont couchés, le grand remonte. Ne pas confondre avec ツ.',
  ス: 'Un cintre dans une penderie.',
  セ: 'Comme せ, avec une dent en moins.',
  ソ: 'Un petit trait debout, le grand tombe du haut. Ne pas confondre avec ン.',
  タ: 'Comme ク, avec un trait en plus à l’intérieur.',
  チ: 'Une pom-pom girl, bras levés : « tchi ! »',
  ツ: 'Les petits traits sont debout, le grand tombe. Ne pas confondre avec シ.',
  テ: 'Un poteau de téléphone et ses fils.',
  ト: 'Un totem avec une seule branche.',
  ナ: 'Une croix dont le pied part à gauche.',
  ニ: 'Deux traits. Et deux, en japonais, se dit « ni ».',
  ヌ: 'Comme フ, traversé par une baguette : des nouilles.',
  ネ: 'Un sapin de Noël et ses branches.',
  ノ: 'Un seul trait. « No », rien d’autre.',
  ハ: 'Un toit fendu en deux.',
  ヒ: 'Quelqu’un assis par terre qui rit : « hi hi ! »',
  フ: 'Un virage serré, pris comme un fou.',
  ヘ: 'La même colline qu’en hiragana.',
  ホ: 'Une croix qui rayonne : « ho ! »',
  マ: 'Un bec ouvert vers la gauche.',
  ミ: 'Trois traits : les moustaches de Mimi.',
  ム: 'Un bras qui montre son muscle.',
  メ: 'Une croix penchée, comme sur une carte au trésor.',
  モ: 'Comme も, tout en lignes droites.',
  ヤ: 'Comme や, sans la goutte.',
  ユ: 'Un sous-marin, le périscope sorti : un U-Boot.',
  ヨ: 'Un « E » à l’envers : « yo ! »',
  ラ: 'Comme フ, avec un trait posé au-dessus.',
  リ: 'Presque identique à り.',
  ル: 'Deux jambes en route.',
  レ: 'Un seul coup de crayon qui remonte.',
  ロ: 'Un carré : la tête d’un robot.',
  ワ: 'Un verre à vin. Vin se dit ワイン.',
  ヲ: 'Le を des katakana. Tu ne le croiseras presque jamais.',
  ン: 'Le petit trait est couché, le grand remonte. Ne pas confondre avec ソ.'
};


export function mnemonicOf(kana) {
  if (written[kana.char]) return written[kana.char];
  if (kana.group === 'combo') {
    const { big, small, full } = comboParts(kana);
    return `${big.char} « ${big.romaji} » + petit ${small} « ${full.romaji} » : le « i » saute, on dit « ${kana.romaji} » d’un seul coup.`;
  }
  const base = kana.char.normalize('NFD')[0];
  const from = kanaById.get(`${kana.script[0]}-${base}`);
  const letter = kana.romaji[0];
  return letter === 'p'
    ? `${base} avec un petit rond : « ${from.romaji} » devient « ${kana.romaji} ».`
    : `${base} avec deux petits traits : « ${from.romaji} » devient « ${kana.romaji} ».`;
}

export const markHints = {
  double: 'Le petit っ ou ッ double la consonne qui suit.',
  long: 'Le trait ー allonge la voyelle d’avant.'
};

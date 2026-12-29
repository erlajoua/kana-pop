export const ROLES = {
  は: 'は (« wa ») annonce de quoi on parle.',
  を: 'を (« o ») suit la chose sur laquelle on agit.',
  に: 'に montre où l’on va, où ça se trouve, ou quand.',
  で: 'で montre où l’on fait l’action, ou avec quoi.',
  が: 'が précise qui ou quoi.',
  の: 'の relie deux mots : « de », « à ».',
  か: 'か à la fin transforme la phrase en question.',
  も: 'も veut dire « aussi ».',
  と: 'と relie deux choses, ou dit avec qui.',
  から: 'から donne le point de départ.',
  まで: 'まで donne le point d’arrivée.',
  ね: 'ね cherche l’accord de l’autre : « hein ? ».',
  よ: 'よ apprend quelque chose à l’autre : « tu sais ».'
};

export const particleLessons = [
  {
    id: 'p-wa', jp: 'は', focus: ['は'], against: ['を', 'に', 'で'], name: 'De quoi on parle',
    rule: 'は se colle après le mot dont on parle : « à propos de… ». Dans ce rôle, il s’écrit は mais se lit « wa ».',
    list: [
      ['これ は ほん=livre です', 'これは本です', 'Ceci est un livre', 'On parle de « ceci », puis on dit ce que c’est.'],
      ['ねこ は かわいい=mignon です', '猫は可愛いです', 'Les chats sont mignons', 'On parle des chats en général.'],
      ['なまえ=nom は なん です か', '名前はなんですか？', 'Quel est ton nom ?', 'On parle du nom, puis on pose la question.'],
      ['きょう は げつようび=lundi です', '今日は月曜日です', 'Aujourd’hui, c’est lundi', 'On parle d’aujourd’hui.'],
      ['わたし は コーヒー=café を のみます', '私はコーヒーを飲みます', 'Moi, je bois du café', 'On parle de moi. Le café, lui, prend を.']
    ]
  },
  {
    id: 'p-o', jp: 'を', focus: ['を'], against: ['に', 'で', 'の'], name: 'La chose qu’on mange, lit, achète',
    rule: 'を se lit « o ». Il suit la chose sur laquelle on agit, juste avant le verbe.',
    list: [
      ['りんご=pomme を たべます', 'りんごを食べます', 'Je mange une pomme', 'La pomme est ce qu’on mange.'],
      ['しんぶん=journal を よみます=lire', '新聞を読みます', 'Je lis le journal', 'Le journal est ce qu’on lit.'],
      ['くつ=chaussures を かいました=avoir acheté', '靴を買いました', 'J’ai acheté des chaussures', 'Les chaussures sont ce qu’on a acheté.'],
      ['ドア=porte を あけます=ouvrir', 'ドアを開けます', 'J’ouvre la porte', 'La porte est ce qu’on ouvre.'],
      ['しゃしん=photo を とります=prendre', '写真を撮ります', 'Je prends une photo', 'La photo est ce qu’on prend.']
    ]
  },
  {
    id: 'p-ka', jp: 'か', focus: ['か'], against: ['は', 'を', 'に'], name: 'Poser une question',
    rule: 'Ajoute か tout à la fin et la phrase devient une question. L’ordre des mots ne change pas.',
    list: [
      ['おいしい=bon です か', '美味しいですか？', 'C’est bon ?', 'Sans か : « c’est bon ». Avec か : « c’est bon ? »'],
      ['にほんじん=Japonais です か', 'にほん人ですか？', 'Tu es japonais ?', 'か à la fin : on demande.'],
      ['わかります=comprendre か', '分かりますか？', 'Tu comprends ?', 'か marche aussi juste après un verbe.'],
      ['いま=maintenant なんじ=quelle heure です か', '今、何時ですか？', 'Quelle heure est-il ?', 'Même avec un mot comme « quelle heure », on garde か.']
    ]
  },
  {
    id: 'p-no', jp: 'の', focus: ['の'], against: ['を', 'に', 'で'], name: 'De, à : le lien entre deux mots',
    rule: 'の relie deux mots, à l’envers du français : わたし の ねこ, mot à mot « moi de chat », veut dire « mon chat ».',
    list: [
      ['わたし の ねこ です', '私の猫です', 'C’est mon chat', 'Le propriétaire vient avant の, la chose après.'],
      ['ともだち=ami の いえ=maison です', '友達の家です', 'C’est la maison d’un ami', 'L’ami d’abord, la maison ensuite.'],
      ['にほん の おちゃ=thé です', 'にほんのお茶です', 'C’est du thé du Japon', 'の dit aussi d’où vient la chose.'],
      ['だれ=qui の かさ=parapluie です か', '誰の傘ですか？', 'À qui est ce parapluie ?', 'だれ の : « de qui ? », donc « à qui ? ».'],
      ['えいご=anglais の せんせい=professeur です', '英語の先生です', 'C’est un professeur d’anglais', 'の dit de quoi il est professeur.']
    ]
  },
  {
    id: 'p-ni', jp: 'に', focus: ['に'], against: ['を', 'で', 'の'], name: 'Vers où, à quelle heure',
    rule: 'に est un point précis : là où on va, là où quelqu’un se trouve, l’heure exacte. Pour une direction, tu verras aussi へ, qui se lit « e ».',
    list: [
      ['きょうと=Kyoto に いきます', '京都に行きます', 'Je vais à Kyoto', 'Kyoto est l’endroit où l’on va.'],
      ['しちじ=sept heures に おきます=se lever', '七時に起きます', 'Je me lève à sept heures', 'Une heure précise prend に.'],
      ['いぬ=chien は にわ=jardin に います=se trouver', '犬は庭にいます', 'Le chien est dans le jardin', 'Le jardin est l’endroit où il se trouve.'],
      ['えき に つきました=être arrivé', '駅に着きました', 'Je suis arrivé à la gare', 'La gare est le point d’arrivée.'],
      ['ともだち=ami に でんわ=téléphone します=faire', '友達に電話します', 'J’appelle un ami', 'L’appel va vers l’ami.']
    ]
  },
  {
    id: 'p-de', jp: 'で', focus: ['で'], against: ['を', 'に', 'の'], name: 'Où on agit, avec quoi',
    rule: 'で montre l’endroit où l’on fait quelque chose, ou ce qui sert à le faire. Si on y va, c’est に. Si on y fait quelque chose, c’est で.',
    list: [
      ['こうえん=parc で あそびます=jouer', '公園で遊びます', 'Je joue au parc', 'On joue sur place : で. Pour aller au parc, ce serait に.'],
      ['バス=bus で いきます', 'バスで行きます', 'J’y vais en bus', 'Le bus est le moyen, pas la destination.'],
      ['はし=baguettes で たべます', '箸で食べます', 'Je mange avec des baguettes', 'Les baguettes servent à manger.'],
      ['えき で まちます=attendre', '駅で待ちます', 'J’attends à la gare', 'On attend sur place : で.'],
      ['ペン=stylo で かきます=écrire', 'ペンで書きます', 'J’écris au stylo', 'Le stylo sert à écrire.']
    ]
  },
  {
    id: 'p-ga', jp: 'が', focus: ['が'], against: ['を', 'に', 'で'], name: 'Qui ou quoi, précisément',
    rule: 'が montre du doigt qui ou quoi. On l’utilise avec すき (aimer), あります et います (il y a), et après だれ (qui). は pose le sujet, が précise.',
    list: [
      ['いぬ=chien が すき です', '犬が好きです', 'J’aime les chiens', 'Ce qu’on aime prend が, pas を.'],
      ['じかん=temps が あります=il y a', '時間があります', 'J’ai du temps', 'Ce qu’on a, ou ce qui existe, prend が.'],
      ['だれ=qui が きました=être venu か', '誰が来ましたか？', 'Qui est venu ?', 'Après « qui », c’est toujours が, jamais は.'],
      ['あめ=pluie が ふっています=tomber', '雨が降っています', 'Il pleut', 'Mot à mot : « la pluie tombe ».'],
      ['おなか=ventre が すきました=s’être vidé', 'お腹がすきました', 'J’ai faim', 'Mot à mot : « le ventre s’est vidé ».']
    ]
  },
  {
    id: 'p-mo', jp: 'も', focus: ['も'], against: ['は', 'を', 'に'], name: 'Aussi',
    rule: 'も veut dire « aussi ». Il prend la place de は, が ou を : わたし は devient わたし も, « moi aussi ».',
    list: [
      ['わたし も いきます', '私も行きます', 'Moi aussi, j’y vais', 'も remplace は : « moi » devient « moi aussi ».'],
      ['これ も ください', 'これもください', 'Ceci aussi, s’il vous plaît', 'も remplace を : on ajoute une chose.'],
      ['ねこ も すき です', '猫も好きです', 'J’aime aussi les chats', 'も remplace が : on aime ça en plus.'],
      ['たなか=Tanaka さん=M. ou Mme も がくせい です', '田中さんも学生です', 'Tanaka-san est étudiant aussi', 'Quelqu’un est déjà étudiant, Tanaka-san l’est aussi.']
    ]
  },
  {
    id: 'p-to', jp: 'と', focus: ['と'], against: ['を', 'に', 'は'], name: 'Et, avec',
    rule: 'Entre deux noms, と veut dire « et ». Après une personne, il veut dire « avec ».',
    list: [
      ['パン=pain と たまご=œuf を たべます', 'パンと卵を食べます', 'Je mange du pain et des œufs', 'Entre deux noms : « et ».'],
      ['ともだち=ami と いきます', '友達と行きます', 'J’y vais avec un ami', 'Après une personne : « avec ».'],
      ['いぬ=chien と ねこ が います=il y a', '犬と猫がいます', 'Il y a un chien et un chat', 'Entre deux noms : « et ».'],
      ['かぞく=famille と すんでいます=habiter', '家族と住んでいます', 'J’habite avec ma famille', 'Après des personnes : « avec ».']
    ]
  },
  {
    id: 'p-kara', jp: 'から', focus: ['から', 'まで'], against: ['を', 'の'], name: 'から et まで : de… jusqu’à…',
    rule: 'から donne le départ, まで l’arrivée. Ça marche pour un lieu comme pour une heure.',
    list: [
      ['フランス=France から きました=être venu', 'フランスから来ました', 'Je viens de France', 'La France est le point de départ.'],
      ['とうきょう まで いくら=combien です か', '東京までいくらですか？', 'C’est combien jusqu’à Tokyo ?', 'Tokyo est le point d’arrivée.'],
      ['うち から えき まで あるきます=marcher', 'うちから駅まで歩きます', 'Je marche de chez moi à la gare', 'Départ : chez moi, から. Arrivée : la gare, まで.'],
      ['くじ=neuf heures から ごじ=cinq heures まで です', '九時から五時までです', 'C’est de neuf heures à cinq heures', 'Début : から. Fin : まで.']
    ]
  },
  {
    id: 'p-ne', jp: 'ね', focus: ['ね', 'よ'], against: ['は', 'を'], name: 'ね et よ : hein, tu sais',
    rule: 'Tout à la fin, elles donnent le ton. ね cherche l’accord : « hein ? ». よ apprend quelque chose à l’autre : « tu sais ».',
    list: [
      ['おいしい=bon です ね', '美味しいですね', 'C’est bon, hein ?', 'On goûte ensemble et on cherche l’accord : ね.'],
      ['たのしい=amusant です よ', '楽しいですよ', 'C’est amusant, tu sais', 'L’autre ne le sait pas encore : よ.'],
      ['あつい=chaud です ね', '暑いですね', 'Il fait chaud, hein ?', 'Les deux ont chaud, on partage : ね.'],
      ['だいじょうぶ=pas de souci です よ', '大丈夫ですよ', 'Ça va, tu sais', 'On rassure l’autre : よ.']
    ]
  }
];

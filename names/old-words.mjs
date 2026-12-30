// What the first people said about rivers and mountains. The words for towns stand in base/names/words-of-places.csv.
export const OLD_WORDS = {
  rivers: {
    ondavan: [
      'lenta', 'torbida', 'serena', 'gelida', 'sonora', 'limosa', 'ramosa', 'sassosa', 'bruna', 'fonda', 'sorda', 'larga',
      'ritorta', 'perduta', 'ladra', 'scalza', 'culla', 'corda', 'nonna', 'zoppa', 'dormente', 'bugiarda', 'salvata', 'vedova',
    ],
    olmiri: ['aqua lenta', 'riva muta', 'unda clara', 'vena alba', 'aqua nova', 'lacrima fonda', 'unda bruna', 'vena longa'],
    sorenai: [
      'nagai mizu', 'shiro mizu', 'natsu no mizu', 'hajime no nami', 'ganeun mul', 'huin gang', 'hayai nami', 'asai gawa',
      'haru no nagare', 'nun no mul',
    ],
  },
  mountains: {
    ondavan: [
      'monte calvo', 'dente rotto', 'monte cieco', 'dente solo', 'corno storto', 'dorso lungo', 'picco muto', 'tetto bianco',
      'sasso fermo', 'muro freddo', 'cima bianca', 'sella rotta', 'punta secca', 'testa bassa', 'cresta nera', 'spalla curva',
      'cima persa', 'gola fredda',
    ],
    olmiri: ['petra alba', 'cima nuda', 'costa nebula', 'spina longa', 'umbra fredda', 'corona bruna'],
    sorenai: [
      'shiro mine', 'hai no yama', 'nemuru mine', 'oto no yama', 'ishi no mune', 'nun meori', 'dol meori', 'bulgeun san',
      'furui iwa', 'samui yama',
    ],
  },
};

// Categorical word pools for naming new places. Each category has two-word phrases for each people,
// so a town by the water gets water words, a town in the hills gets stone words, and so on.
// The phrases follow the sound rules of each people: Ondavan like worn Italian, Olmiri soft with -i endings,
// Sorenai with Japanese, Korean and Chinese roots.
// Each phrase is: [descriptor] [noun], like the old words of real towns. All lowercase.
export const CATEGORIES = {
  water: {
    ondavan: [
      'acqua chiara', 'fiume lento', 'riva alta', 'onda lunga', 'foce larga', 'ponte vecchio',
      'guado basso', 'sorgente pura', 'laguna calma', 'molo piccolo', 'porto sicuro', 'fiume profundo',
    ],
    olmiri: [
      'aqua clara', 'onda longa', 'riva alta', 'vena pura', 'lacrima fonda', 'goccia chiara',
      'fiume lento', 'onda fresca', 'riva muta', 'aqua nova', 'unda bruna', 'vena longa',
    ],
    sorenai: [
      'shiro mizu', 'nagai kawa', 'takai nami', 'kiyoi umi', 'nagare sora', 'shio kaze',
      'minato umi', 'kawa nagare', 'nami takai', 'mizu umi', 'kawa shiro', 'umi nagai',
    ],
  },
  stone: {
    ondavan: [
      'sasso fermo', 'pietra dura', 'roccia alta', 'terra fertile', 'fango profondo', 'ghiaia fine',
      'sabbia calda', 'roccia antica', 'monte verde', 'colle basso', 'pietra chiara', 'sasso scuro',
    ],
    olmiri: [
      'petra alba', 'sasso duro', 'terra nova', 'sabbia fina', 'roccia alta', 'monte verde',
      'costa nebula', 'spina longa', 'dorso lungo', 'cima nuda', 'petra chiara', 'sasso scuro',
    ],
    sorenai: [
      'ishi takai', 'tsuchi fukai', 'suna sabishi', 'yama takai', 'iwa kurai', 'gane umi',
      'dirt umi', 'mine shiro', 'san takai', 'meori nagai', 'ishi kuro', 'tsuchi umi',
    ],
  },
  color: {
    ondavan: [
      'terra bianca', 'suolo nero', 'erba verde', 'cielo azzurro', 'sole giallo', 'notte buia',
      'pietra grigia', 'legno bruno', 'fuoco rosso', 'neve bianca', 'oria chiara', 'ombra scura',
    ],
    olmiri: [
      'petra alba', 'terra nera', 'erba verda', 'cielo blu', 'sole giallo', 'notte buia',
      'pietra grigia', 'legno bruno', 'fuoco rossa', 'neve bianca', 'oria chiara', 'ombra scura',
    ],
    sorenai: [
      'shiro yama', 'kuro tsuchi', 'midori ha', 'ao umi', 'kiiro hi', 'kurai yoru',
      'hai ishi', 'chai mizu', 'aka hi', 'shiro yuki', 'akarui sora', 'kurai kage',
    ],
  },
  size: {
    ondavan: [
      'monte grande', 'valle piccolo', 'fiume lungo', 'ponte corto', 'lago largo', 'guado stretto',
      'colle alto', 'pianura bassa', 'pozzo profondo', 'ruscello superficiale', 'roccia grande', 'erba corta',
    ],
    olmiri: [
      'monte lungo', 'valle corto', 'fiume largo', 'ponte stretto', 'lago alto', 'guado basso',
      'colle fondo', 'pianura piana', 'pozzo grande', 'ruscello piccolo', 'roccia lunga', 'erba corta',
    ],
    sorenai: [
      'yama nagai', 'tani mijikai', 'kawa hiroi', 'hashi semai', 'umi takai', 'kawa hiku',
      'oka fukai', 'hara asai', 'ido ooki', 'kawa chiisai', 'ishi nagai', 'kusa mijikai',
    ],
  },
  quality: {
    ondavan: [
      'fuoco bello', 'acqua cattiva', 'vento forte', 'pietra debole', 'cielo calmo', 'tempesta agitata',
      'pozzo vuoto', 'granaieno', 'borgo nuovo', 'muro vecchio', 'fuoco forte', 'acqua dolce',
    ],
    olmiri: [
      'fuoco bella', 'acqua cattiva', 'vento forte', 'pietra debole', 'cielo calma', 'tempesta agitata',
      'pozzo vuota', 'granaieno', 'borgo nuova', 'muro vecchia', 'fuoco forte', 'acqua dolce',
    ],
    sorenai: [
      'hi utsukushii', 'mizu yawarai', 'kaze tsuyoi', 'ishi yowai', 'sora shizuka', 'arashi sowagi',
      'ido kara', 'kome ippai', 'mura atarashii', 'kabe furui', 'hi tsuyoi', 'mizu amai',
    ],
  },
  shape: {
    ondavan: [
      'colle tondo', 'picco punto', 'valle curvo', 'strada dritta', 'ponte spezzato', 'isola intera',
      'grotta cava', 'campo pieno', 'pietra liscia', 'suolo ruvido', 'monte tondo', 'fiume curvo',
    ],
    olmiri: [
      'colle tonda', 'picco punta', 'valle curva', 'strada dritta', 'ponte spezzata', 'isola intera',
      'grotta cava', 'campo pieno', 'pietra liscia', 'suolo ruvido', 'monte tonda', 'fiume curva',
    ],
    sorenai: [
      'oka marui', 'mine toogatari', 'tani magatte', 'michi chokuggu', 'hashi oretta', 'shima zengi',
      'ana uro', 'hara manga', 'ishi tsurutsuru', 'tsuchi zara zara', 'yama marui', 'kawa magatte',
    ],
  },
  light: {
    ondavan: [
      'sole chiaro', 'notte buia', 'fuoco luminoso', 'ombra oscura', 'giorno caldo', 'inverno freddo',
      'luna piena', 'stella lontana', 'fuoco ardente', 'ghiaccio duro', 'alba chiara', 'crepuscolo scuro',
    ],
    olmiri: [
      'sole chiara', 'notte buia', 'fuoco luminosa', 'ombra oscura', 'giorno calda', 'inverno fredda',
      'luna piena', 'stella lontana', 'fuoco ardente', 'ghiaccio duro', 'alba chiara', 'crepuscolo scuro',
    ],
    sorenai: [
      'hi akarui', 'yoru kurai', 'hi hikari', 'kage yami', 'natsu atsui', 'fuyu samui',
      'tsuki umi', 'hoshi umi', 'hi moeru', 'kori koro', 'yoake akarui', 'tasogare kurai',
    ],
  },
  life: {
    ondavan: [
      'erba viva', 'albero morto', 'foresta crescendo', 'pioggia cadendo', 'sonno dormendo', 'aurora svegliando',
      'fiore florescente', 'campo secco', 'bosco frondoso', 'semi sparsi', 'radici vive', 'frutti maturi',
    ],
    olmiri: [
      'erba viva', 'albero morta', 'foresta crescente', 'pioggia cadente', 'sonno dormiente', 'aurora sveglia',
      'fiore fiore', 'campo secca', 'bosco frondosa', 'semi sparsa', 'radici vive', 'frutti maturi',
    ],
    sorenai: [
      'kusa iki', 'ki shini', 'mori saku', 'ame ochiru', 'nemuri nemuru', 'yoake mezamasu',
      'hana saku', 'hara kare', 'mori shigeru', 'tane chiru', 'ne iki', 'mi no ru',
    ],
  },
};

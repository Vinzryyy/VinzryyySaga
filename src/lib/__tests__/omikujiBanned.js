// Words no omikuji paper may carry (gambling, amulets, disaster jokes, romance,
// predictions, stiff -kan verbs the fans don't use, "call" instead of chant).
export const BANNED = [
  'hoki', 'gacor', 'jackpot', 'maxwin', 'cuan', 'menang', 'kalah', 'rezeki', 'rejeki', 'tembus', 'dijamin', 'gacha',
  'spin', 'rulet', 'taruhan', 'pasti', 'kamu akan', 'jimat', 'bencana', 'karbit', 'cinta', 'jodoh', 'pacar', 'ramalan',
  'nasib', 'khodam', 'gaib', ' call', 'siapkan', 'hafalkan', 'istirahatkan',
];
/** The banned words in `text`. */
export const bannedIn = (text) => BANNED.filter((w) => ` ${text.toLowerCase()} `.includes(w));

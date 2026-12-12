'use strict';
// ============================================================
//  Contenuti di FOUL: lingue, gessi, bilie, stecche, boss.
//  Creato da AgonyApp.
// ============================================================

const LANG = { cur: 'it' };
try { LANG.cur = localStorage.getItem('foul_lang') || ((navigator.language || 'it').toLowerCase().startsWith('it') ? 'it' : 'en'); } catch (e) { }
function setLang(l) { LANG.cur = l; try { localStorage.setItem('foul_lang', l); } catch (e) { } }
const tr = o => (o && typeof o === 'object') ? (o[LANG.cur] ?? o.it) : (STR[o] ? STR[o][LANG.cur] : o);
const fmt = (o, v) => tr(o).replace(/\{(\w+)\}/g, (_, k) => v[k]);

const STR = {
  night: { it: 'NOTTE', en: 'NIGHT' }, debt: { it: 'Debito', en: 'Debt' }, paid: { it: 'Pagato', en: 'Paid' },
  shots: { it: 'TIRI', en: 'SHOTS' }, teeth: { it: 'denti d\'oro', en: 'gold teeth' },
  aim: { it: 'MIRA', en: 'AIM' }, pull: { it: 'TIRA', en: 'PULL' },
  hint: { it: 'Tocca il tavolo per mirare  ·  rotella a sinistra per la mira fine  ·  tira giù la stecca a destra per colpire', en: 'Tap the table to aim  ·  wheel on the left for fine aim  ·  pull the cue down on the right to shoot' },
  tap: { it: 'Tocca per giocare', en: 'Tap to play' }, sub: { it: 'U L T I M A   B U C A', en: 'T H E   L A S T   P O C K E T' },
  tag: { it: 'Tuo padre aveva un debito. Ora è tuo.', en: 'Your father had a debt. Now it\'s yours.' },
  best: { it: 'Notte più lunga: {n}', en: 'Longest night: {n}' }, by: { it: 'Creato da AgonyApp', en: 'Created by AgonyApp' },
  turn: { it: 'TURNO {n}', en: 'ROUND {n}' }, boss: { it: 'IL PADRONE CAMBIA LE REGOLE', en: 'THE OWNER CHANGES THE RULES' },
  owe: { it: 'Devi pagare {d}', en: 'You owe {d}' }, nothing: { it: 'Niente.', en: 'Nothing.' },
  foulSub: { it: 'La bianca è caduta  ·  −{n} tiro', en: 'The cue ball fell  ·  −{n} shot' },
  foulFree: { it: 'Fallo perdonato. Per stavolta.', en: 'Foul forgiven. This time.' },
  turnPaid: { it: 'TURNO PAGATO', en: 'ROUND PAID' }, reward: { it: 'Ricompensa', en: 'Reward' },
  left: { it: 'Tiri avanzati', en: 'Shots left' }, interest: { it: 'Interessi', en: 'Interest' }, total: { it: 'Totale', en: 'Total' },
  cont: { it: 'Tocca per continuare', en: 'Tap to continue' },
  shop: { it: 'IL BANCONE', en: 'THE COUNTER' }, shopSub: { it: 'Il Padrone apre il cassetto. Scegli.', en: 'The Owner opens the drawer. Choose.' },
  reroll: { it: 'Rilancia', en: 'Reroll' }, next: { it: 'Prossimo turno', en: 'Next round' }, nextNight: { it: 'Prossima notte', en: 'Next night' },
  sold: { it: 'VENDUTO', en: 'SOLD' }, full: { it: 'Slot pieni: vendi un gesso', en: 'Slots full: sell a chalk' },
  poor: { it: 'Non hai abbastanza denti', en: 'Not enough teeth' }, sell: { it: 'Vendi', en: 'Sell' },
  yours: { it: 'I tuoi gessi (tocca per vendere)', en: 'Your chalks (tap to sell)' },
  kGesso: { it: 'GESSO', en: 'CHALK' }, kBilia: { it: 'BILIA', en: 'BALL' }, kStecca: { it: 'STECCA', en: 'CUE' },
  replaces: { it: 'Sostituisce una bilia del tuo set', en: 'Replaces a ball in your set' },
  equipped: { it: 'In mano', en: 'In hand' },
  dawn: { it: 'ALBA', en: 'DAWN' }, survived: { it: 'Sei sopravvissuto alla notte {n}', en: 'You survived night {n}' },
  fall: { it: 'Il debito si paga col sangue.', en: 'Debts are paid in blood.' }, reached: { it: 'Sei arrivato alla notte {n}', en: 'You reached night {n}' },
  win: { it: 'DEBITO ESTINTO', en: 'DEBT SETTLED' }, winSub: { it: 'Il Padrone si alza. Per la prima volta, vedi il suo volto.', en: 'The Owner stands. For the first time, you see his face.' },
  winSub2: { it: 'È il tuo.', en: 'It\'s yours.' },
  glassBroke: { it: 'La bilia di vetro si è rotta', en: 'The glass ball shattered' },
  combo: { it: 'COMBO ×{n}', en: 'COMBO ×{n}' }, rails: { it: 'SPONDE +{n}', en: 'CUSHIONS +{n}' },
  carom: { it: 'CARAMBOLA +1', en: 'CAROM +1' }, eight: { it: 'LA NERA ×2', en: 'THE BLACK ×2' },
  points: { it: 'PUNTI', en: 'POINTS' }, mult: { it: 'MOLT', en: 'MULT' },
  lang: { it: 'ITALIANO', en: 'ENGLISH' }
};

// ---------- dialoghi del Padrone (per notte: lore che si rivela piano) ----------
const LINES = {
  night: [
    [{ it: 'Tuo padre si sedeva lì. Stesso posto.', en: 'Your father sat there. Same spot.' }, { it: 'Mi doveva dei soldi. Adesso me li devi tu.', en: 'He owed me money. Now you owe me.' }, { it: 'Paghi a turni. Fino all\'alba.', en: 'You pay in rounds. Until dawn.' }, { it: 'Vedi la pistola? Non è lì per bellezza.', en: 'See the gun? It\'s not there for decoration.' }],
    [{ it: 'Sei tornato. Lui ci mise tre notti, a capirlo.', en: 'You came back. Took him three nights to understand.' }, { it: 'Che da qui non si esce dalla porta.', en: 'That nobody leaves through the door.' }],
    [{ it: 'Senti il legno? Sotto il panno c\'è chi non ha pagato.', en: 'Hear the wood? Under the felt are those who didn\'t pay.' }, { it: 'Le buche non dimenticano un nome.', en: 'The pockets never forget a name.' }],
    [{ it: 'Tuo padre vinse, una volta. Sai cosa vinse?', en: 'Your father won, once. Know what he won?' }, { it: 'La mia sedia.', en: 'My chair.' }],
    [{ it: 'Ultima notte.', en: 'Last night.' }, { it: 'Dopo l\'alba, uno di noi due si alza da qui.', en: 'After dawn, one of us gets up from here.' }]
  ],
  none: [{ it: 'Mh.', en: 'Mh.' }, { it: 'Tuo padre almeno ci provava.', en: 'Your father at least tried.' }, { it: 'Il legno scricchiola. Senti?', en: 'The wood creaks. Hear it?' }, { it: 'Tic. Tac.', en: 'Tick. Tock.' }, { it: 'Le buche hanno fame.', en: 'The pockets are hungry.' }, { it: 'Non guardare me. Guarda il tavolo.', en: 'Don\'t look at me. Look at the table.' }],
  good: [{ it: 'Fortuna.', en: 'Luck.' }, { it: 'Non abituarti.', en: 'Don\'t get used to it.' }, { it: 'Le bocche ringraziano.', en: 'The mouths thank you.' }, { it: 'Così mi piaci.', en: 'That\'s how I like you.' }],
  foul: [{ it: 'FALLO. La bianca è mia.', en: 'FOUL. The white is mine.' }, { it: 'La bianca non si dà in pasto.', en: 'You don\'t feed them the white.' }, { it: 'Hai sentito? Ha masticato.', en: 'Hear that? It chewed.' }],
  last: [{ it: 'Ultimo tiro. Il telefono è per te.', en: 'Last shot. The phone is for you.' }, { it: 'Rispondi dopo. Se c\'è un dopo.', en: 'Answer later. If there is a later.' }],
  turnWin: [{ it: 'Pagato. Per ora.', en: 'Paid. For now.' }, { it: 'Il cassetto è aperto.', en: 'The drawer is open.' }],
  dawn: [{ it: 'L\'alba. Torna stanotte.', en: 'Dawn. Come back tonight.' }, { it: 'Il debito, intanto, cresce.', en: 'Meanwhile, the debt grows.' }],
  death: [{ it: 'Hai finito i tiri.', en: 'You\'re out of shots.' }, { it: 'Come tuo padre.', en: 'Just like your father.' }],
  rerack: [{ it: 'Il tavolo è vuoto. Le rimetto.', en: 'The table is empty. I\'ll rack them again.' }]
};

// ---------- GESSI (i "jolly") ----------
// score(c): c = {pots, rails, touched, first, last, foul, chips, mult, run, contacts}; ritorna l'etichetta se si attiva
const GESSI = [
  { id: 'sangue', totem: 'chalk', price: 6, name: { it: 'Gesso Sanguigno', en: 'Blood Chalk' }, desc: { it: 'Ogni sponda della bianca: +2 molt. in più', en: 'Each cue cushion: +2 extra mult' }, col: '#b3261e',
    score(c) { if (c.pots.length && c.rails) { const n = 2 * Math.min(c.rails, 4); c.mult += n; return '+' + n + ' ' + tr(STR.mult); } } },
  { id: 'ossa', totem: 'skull', price: 5, name: { it: 'Gesso d\'Ossa', en: 'Bone Chalk' }, desc: { it: '+30 punti per ogni bilia imbucata', en: '+30 points per pocketed ball' }, col: '#d8cfb8',
    score(c) { if (c.pots.length) { c.chips += 30 * c.pots.length; return '+' + 30 * c.pots.length; } } },
  { id: 'latte', totem: 'tooth', price: 5, name: { it: 'Dente di Latte', en: 'Milk Tooth' }, desc: { it: 'Se imbuchi esattamente 1 bilia: molt. ×2', en: 'Pocket exactly 1 ball: ×2 mult' }, col: '#f0e8d0',
    score(c) { if (c.pots.length === 1) { c.mult *= 2; return '×2 ' + tr(STR.mult); } } },
  { id: 'patto', totem: 'contract', price: 8, name: { it: 'Il Patto', en: 'The Pact' }, desc: { it: 'Molt. ×3 su ogni tiro, ma −1 tiro per turno', en: '×3 mult on every shot, but −1 shot per round' }, col: '#5a0a0a', shots: -1,
    score(c) { if (c.pots.length) { c.mult *= 3; return '×3 ' + tr(STR.mult); } } },
  { id: 'vetro', totem: 'eye', price: 5, name: { it: 'Occhio di Vetro', en: 'Glass Eye' }, desc: { it: 'Vedi due rimbalzi della mira. +1 molt.', en: 'See two aim bounces. +1 mult' }, col: '#8ec5d8', aim: 2,
    score(c) { if (c.pots.length) { c.mult += 1; return '+1 ' + tr(STR.mult); } } },
  { id: 'mano', totem: 'hand', price: 6, name: { it: 'Mano Morta', en: 'Dead Hand' }, desc: { it: 'Primo tiro del turno: molt. ×2', en: 'First shot of the round: ×2 mult' }, col: '#9a8a7a',
    score(c) { if (c.first && c.pots.length) { c.mult *= 2; return '×2 ' + tr(STR.mult); } } },
  { id: 'fame', totem: 'jaw', price: 7, name: { it: 'Fame', en: 'Hunger' }, desc: { it: 'Cresce di +1 molt. per ogni bilia imbucata (resta per sempre)', en: 'Gains +1 mult per pocketed ball (permanent)' }, col: '#7a2a1a', grow: true,
    score(c, it) { it.n = (it.n || 0) + c.pots.length; if (c.pots.length && it.n) { c.mult += it.n; return '+' + it.n + ' ' + tr(STR.mult); } } },
  { id: 'usura', totem: 'coins', price: 6, name: { it: 'L\'Usuraio', en: 'The Usurer' }, desc: { it: '+1 dente ogni 100 punti in un tiro', en: '+1 tooth per 100 points in a shot' }, col: '#c9a33a', after: true,
    score(c) { const d = Math.floor(c.chips * c.mult / 100); if (d) { c.teeth += d; return '+' + d + ' 🦷'; } } },
  { id: 'respiro', totem: 'candle', price: 6, name: { it: 'Ultimo Respiro', en: 'Last Breath' }, desc: { it: 'Ultimo tiro del turno: molt. ×4', en: 'Last shot of the round: ×4 mult' }, col: '#3a3a5a',
    score(c) { if (c.last && c.pots.length) { c.mult *= 4; return '×4 ' + tr(STR.mult); } } },
  { id: 'carom', totem: 'chalk', price: 5, name: { it: 'Carambola Nera', en: 'Black Carom' }, desc: { it: 'Se la bianca tocca 2+ bilie: +4 molt.', en: 'If the cue ball hits 2+ balls: +4 mult' }, col: '#222',
    score(c) { if (c.pots.length && c.touched >= 2) { c.mult += 4; return '+4 ' + tr(STR.mult); } } },
  { id: 'rigato', totem: 'chalk', price: 4, name: { it: 'Gesso Rigato', en: 'Striped Chalk' }, desc: { it: '+25 punti per ogni rigata imbucata', en: '+25 points per striped ball' }, col: '#d06a2a',
    score(c) { const n = c.pots.filter(b => b.n > 8).length; if (n) { c.chips += 25 * n; return '+' + 25 * n; } } },
  { id: 'pieno', totem: 'chalk', price: 4, name: { it: 'Gesso Pieno', en: 'Solid Chalk' }, desc: { it: '+25 punti per ogni piena imbucata', en: '+25 points per solid ball' }, col: '#2a5ad0',
    score(c) { const n = c.pots.filter(b => b.n > 0 && b.n < 8).length; if (n) { c.chips += 25 * n; return '+' + 25 * n; } } },
  { id: 'bocca', totem: 'jaw', price: 7, name: { it: 'Bocca Larga', en: 'Wide Mouth' }, desc: { it: 'Le buche sono più grandi del 25%', en: 'Pockets are 25% wider' }, col: '#5a1a2a', pocket: 1.25 },
  { id: 'perdono', totem: 'chalk', price: 5, name: { it: 'Fallo Perdonato', en: 'Forgiven Foul' }, desc: { it: 'Il primo fallo di ogni turno non costa nulla', en: 'Your first foul each round costs nothing' }, col: '#6a6a6a', forgive: true },
  { id: 'telefono', totem: 'phone', price: 6, name: { it: 'Il Telefono', en: 'The Phone' }, desc: { it: 'Quando squilla il telefono: +8 molt.', en: 'While the phone rings: +8 mult' }, col: '#a01010',
    score(c) { if (c.ringing && c.pots.length) { c.mult += 8; return '+8 ' + tr(STR.mult); } } },
  { id: 'nera', totem: 'mirror', price: 6, name: { it: 'Specchio Nero', en: 'Black Mirror' }, desc: { it: 'La Nera vale ×4 invece di ×2', en: 'The Black is ×4 instead of ×2' }, col: '#101018', eight: 4 },
  { id: 'denti', totem: 'necklace', price: 5, name: { it: 'Collana di Denti', en: 'Tooth Necklace' }, desc: { it: '+5 punti per ogni dente d\'oro che hai (max 150)', en: '+5 points per gold tooth you hold (max 150)' }, col: '#e0c070',
    score(c) { if (c.pots.length) { const n = Math.min(150, 5 * c.run.teeth); if (n) { c.chips += n; return '+' + n; } } } },
  { id: 'sponda', totem: 'chalk', price: 5, name: { it: 'Sponda Marcia', en: 'Rotten Cushion' }, desc: { it: 'Se nessuna bilia è imbucata ma la bianca fa 3+ sponde: +40 punti al debito', en: 'No pot but 3+ cue cushions: +40 points anyway' }, col: '#4a3a1a',
    score(c) { if (!c.pots.length && c.rails >= 3 && !c.foul) { c.flat += 40; return '+40'; } } }
];

// ---------- BILIE SPECIALI (sostituiscono una bilia del set) ----------
const BILIE = [
  { id: 'piombo', kind: 1, price: 5, name: { it: 'Bilia di Piombo', en: 'Lead Ball' }, desc: { it: 'Pesa il doppio. Vale il doppio dei punti.', en: 'Twice as heavy. Worth double points.' }, col: '#7a7a80', mass: 2 },
  { id: 'vetro', kind: 2, price: 4, name: { it: 'Bilia di Vetro', en: 'Glass Ball' }, desc: { it: '+60 punti. Può rompersi quando cade (1 su 4).', en: '+60 points. May shatter when pocketed (1 in 4).' }, col: '#a8e0f0' },
  { id: 'oro', kind: 3, price: 6, name: { it: 'Bilia d\'Oro', en: 'Gold Ball' }, desc: { it: 'Quando cade: +3 denti d\'oro', en: 'When pocketed: +3 gold teeth' }, col: '#e0b030' },
  { id: 'occhio', kind: 4, price: 6, name: { it: 'Bilia-Occhio', en: 'Eye Ball' }, desc: { it: 'Quando cade: +3 molt.', en: 'When pocketed: +3 mult' }, col: '#f0f0e0' },
  { id: 'dente', kind: 5, price: 5, name: { it: 'Bilia-Dente', en: 'Tooth Ball' }, desc: { it: '+10 punti per ogni bilia che morde (tocca)', en: '+10 points for every ball it bites (touches)' }, col: '#e8dcc0' },
  { id: 'bomba', kind: 6, price: 6, name: { it: 'Bilia-Bomba', en: 'Bomb Ball' }, desc: { it: 'Quando cade, spinge via tutte le bilie vicine', en: 'When pocketed, blasts nearby balls away' }, col: '#8a1010' }
];

// ---------- STECCHE ----------
const STECCHE = [
  { id: 'legno', price: 0, name: { it: 'Stecca di Legno', en: 'Wooden Cue' }, desc: { it: 'Quella che c\'era sul tavolo.', en: 'The one that was on the table.' }, wood: [.42, .25, .1] },
  { id: 'lunga', price: 6, name: { it: 'Stecca Lunga', en: 'Long Cue' }, desc: { it: 'Mira con tre rimbalzi e linea della bilia colpita più lunga', en: 'Three aim bounces and a longer object-ball line' }, wood: [.5, .38, .2], aim: 3 },
  { id: 'spezzata', price: 5, name: { it: 'Stecca Spezzata', en: 'Broken Cue' }, desc: { it: 'Colpi più forti del 35%. La mira trema.', en: '35% harder hits. Your aim trembles.' }, wood: [.3, .16, .06], power: 1.35, wobble: true },
  { id: 'osso', price: 7, name: { it: 'Stecca d\'Osso', en: 'Bone Cue' }, desc: { it: '+2 molt. su ogni tiro che imbuca', en: '+2 mult on every scoring shot' }, wood: [.7, .66, .55], mult: 2 },
  { id: 'padre', price: 8, name: { it: 'Stecca di Tuo Padre', en: 'Your Father\'s Cue' }, desc: { it: '+1 tiro per turno. C\'è inciso il tuo nome.', en: '+1 shot per round. Your name is carved on it.' }, wood: [.25, .08, .03], shots: 1 },
  { id: 'piombo', price: 6, name: { it: 'Stecca Piombata', en: 'Weighted Cue' }, desc: { it: 'La bianca pesa di più: spacca meglio il triangolo', en: 'The cue ball is heavier: breaks the rack better' }, wood: [.2, .2, .22], cueMass: 1.6 }
];

// ---------- BOSS (terzo turno di ogni notte) ----------
const BOSSES = [
  { id: 'baro', name: { it: 'Il Baro', en: 'The Cheat' }, desc: { it: 'Dopo ogni tiro sposta una bilia di nascosto', en: 'After every shot he secretly moves a ball' }, cheat: true },
  { id: 'vedova', name: { it: 'La Vedova', en: 'The Widow' }, desc: { it: 'La lampada quasi si spegne. La mira è corta.', en: 'The lamp nearly dies. Your aim line is short.' }, dark: true },
  { id: 'bocche', name: { it: 'Bocche Chiuse', en: 'Shut Mouths' }, desc: { it: 'Due buche sono chiuse', en: 'Two pockets are shut' }, closed: 2 },
  { id: 'peso', name: { it: 'Il Peso', en: 'The Weight' }, desc: { it: 'Il panno è bagnato: le bilie rallentano prima', en: 'The felt is wet: balls slow down sooner' }, friction: 1.8 },
  { id: 'fame', name: { it: 'Fame Nera', en: 'Black Hunger' }, desc: { it: 'Un fallo costa 2 tiri', en: 'A foul costs 2 shots' }, foulCost: 2 },
  { id: 'padrone', name: { it: 'Il Padrone', en: 'The Owner' }, desc: { it: 'Un tuo gesso a caso non funziona. Una buca è chiusa. Buio.', en: 'One random chalk is disabled. One pocket is shut. Darkness.' }, closed: 1, dark: true, disable: true, final: true }
];

const RUN = {
  nights: 5,
  targets(n) { const k = Math.pow(1.7, n - 1); return [250, 400, 600].map(v => Math.round(v * k / 10) * 10); },
  baseShots: 6,
  reward: [3, 4, 6]
};

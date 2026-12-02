'use strict';

/* ============================================================
   БИТО — рогалик в дурака
   Один файл, без зависимостей. Логика + рендер.
   ============================================================ */

const SUITS = [
  { sym: '♠', name: 'пики', color: 'black' },
  { sym: '♥', name: 'черви', color: 'red' },
  { sym: '♦', name: 'бубны', color: 'red' },
  { sym: '♣', name: 'трефы', color: 'black' },
];
const RANKS = [6, 7, 8, 9, 10, 11, 12, 13, 14];
const RANK_LABEL = { 6: '6', 7: '7', 8: '8', 9: '9', 10: '10', 11: 'В', 12: 'Д', 13: 'К', 14: 'А' };
const MAX_ARTIFACTS = 6;

const ARTIFACTS = [
  { id: 'trump_ace', name: 'Козырный туз', icon: '♠', desc: '+2 к урону за каждую козырную атаку.', rarity: 'rare', price: 5 },
  { id: 'pair_parade', name: 'Парадная колода', icon: '♣', desc: 'Бонус за пару или тройку удваивается.', rarity: 'epic', price: 6 },
  { id: 'first_blood', name: 'Первый почин', icon: '🩸', desc: 'Если соперник забирает карты с первой атаки, +4 урона.', rarity: 'common', price: 4 },
  { id: 'glass', name: 'Битое стекло', icon: '💥', desc: '+4 урона каждый раз, когда соперник забирает карты.', rarity: 'epic', price: 6 },
  { id: 'mother_in_law', name: 'Тёщин язык', icon: '🗣️', desc: '+1 брони за каждую успешную защиту.', rarity: 'rare', price: 5 },
  { id: 'moonshine', name: 'Самогон', icon: '🍶', desc: 'Один раз за стол: восстановить 6 HP, когда забираете карты.', rarity: 'rare', price: 5 },
  { id: 'red_shirt', name: 'Красная рубашка', icon: '♥', desc: '+1 урона за каждую червовую атаку.', rarity: 'common', price: 4 },
  { id: 'black_shirt', name: 'Чёрная рубашка', icon: '♠', desc: '+1 урона за каждую пиковую атаку.', rarity: 'common', price: 4 },
  { id: 'extra_card', name: 'Запасной туз', icon: '🃏', desc: '+1 карта в руке.', rarity: 'epic', price: 6 },
  { id: 'six_coin', name: 'Счастливая шестёрка', icon: '6', desc: '+1 монета за каждую сыгранную шестёрку.', rarity: 'common', price: 4 },
  { id: 'mirror', name: 'Зеркало', icon: '🪞', desc: 'Первый раз за розыгрыш, когда соперник бьёт вашу карту, он получает 1 урон.', rarity: 'epic', price: 6 },
  { id: 'rage', name: 'Кураж', icon: '🔥', desc: 'Каждая третья успешная защита даёт +2 к следующему урону.', rarity: 'epic', price: 6 },
  { id: 'sturdy', name: 'Мёртвая хватка', icon: '✊', desc: 'Получаемый урон −2 (минимум 1).', rarity: 'rare', price: 5 },
  { id: 'blood', name: 'Кровная месть', icon: '🩸', desc: 'Когда вы забираете карты, соперник получает 2 урона.', rarity: 'epic', price: 6 },
  { id: 'heal_win', name: 'Победная чарка', icon: '🏆', desc: 'После победы восстановить 5 HP.', rarity: 'rare', price: 5 },
];
const ARTIFACT_MAP = Object.fromEntries(ARTIFACTS.map(a => [a.id, a]));

const OPPONENTS = [
  {
    id: 'petrovich', name: 'Петрович', title: 'Пенсионер со стажем', avatar: '👴',
    hp: 22, handSize: 6, passive: 'none', passiveName: 'Без закидонов',
    passiveDesc: 'Обычные правила. Разомнитесь.',
    intro: 'Петрович щурится: «Ну что, студент, покажешь, как в дурака играют?»',
    taunt: 'Эх, молодёжь…',
  },
  {
    id: 'zina', name: 'Тётя Зина', female: true, title: 'Запасливая соседка', avatar: '👵',
    hp: 30, handSize: 7, passive: 'extraCard', passiveName: 'Запас на чёрный день',
    passiveDesc: 'Держит 7 карт вместо 6.',
    intro: 'Тётя Зина достаёт колоду из-под скатерти: «У меня всё схвачено, милок.»',
    taunt: 'А я тебе говорила!',
  },
  {
    id: 'lyokha', name: 'Лёха Шулер', title: 'Краплёная душа', avatar: '🧢',
    hp: 46, handSize: 6, passive: 'sharpTrump', passiveName: 'Краплёный туз',
    passiveDesc: 'Его козыри старше на 1. Один раз за стол выживает с 1 HP.',
    intro: 'Лёха тасует колоду одной рукой: «Не смотри так. Карты чистые, зуб даю.»',
    taunt: 'Обижаешь, начальник.',
    boss: true,
  },
  {
    id: 'bratan', name: 'Братан', title: 'Первый парень на районе', avatar: '🕶️',
    hp: 52, handSize: 6, passive: 'doubleFirst', passiveName: 'Наезд',
    passiveDesc: 'Первый заход — двумя картами.',
    intro: 'Братан хрустит костяшками: «Слышь, без обид. Просто я играю жёстко.»',
    taunt: 'Нормально ходишь. Но мало.',
  },
  {
    id: 'queen', name: 'Королева Червей', female: true, title: 'Червонная дама', avatar: '👸',
    hp: 58, handSize: 7, passive: 'heartLaw', passiveName: 'Червонный налог',
    passiveDesc: 'Каждая черва в её атаке бьёт на +3. Отбившись от захода, восстанавливает 3 HP.',
    intro: 'Королева Червей не поднимает глаз от веера: «Милок, тут не улица. Тут мой двор.»',
    taunt: 'Черви — моя свита.',
    boss: true,
  },
  {
    id: 'king', name: 'Король Бубей', title: 'Владыка бубнового двора', avatar: '👑',
    hp: 72, handSize: 6, passive: 'diamondLaw', passiveName: 'Бубновый закон',
    passiveDesc: 'Каждая бубна в его атаке усиливает урон по вам на 3.',
    intro: 'Король Бубей поднимает взгляд: «Тридцать шесть карт. Один трон. Угадай, чей.»',
    taunt: 'Бубны — моя корона.',
    boss: true,
  },
];

const INTERLUDE_AFTER = new Set([0, 2, 4]);
const BITO_MAX = 5;
const BITO_REWARDS = [
  { id: 'hp', name: 'Толстая кожа', icon: '♥', desc: '+6 к максимуму HP и лечение на 6.' },
  { id: 'coins', name: 'Денежный дождь', icon: '◉', desc: '+14 монет в кошель.' },
  { id: 'trump', name: 'Козырный запас', icon: '♛', desc: '+1 к урону козырями. Если уже максимум — 8 монет.' },
  { id: 'hand', name: 'Широкая ладонь', icon: '🖐️', desc: '+1 карта в руке. Если уже максимум — 8 монет.' },
  { id: 'artifact', name: 'Счастливый билет', icon: '🎟️', desc: 'Случайный артефакт. Если слотов нет — 10 монет.' },
  { id: 'armor', name: 'Броня на завтра', icon: '🛡️', desc: '+4 брони прямо сейчас.' },
];

/* ---------- State ---------- */
const SAVE_KEY = 'bito_save_v1';
const RECORDS_KEY = 'bito_records_v1';
const PREFS_KEY = 'bito_prefs_v1';
const SAVE_SCREENS = new Set(['match', 'result', 'interlude', 'shop']);
const SHOP_SERVICE_KINDS = new Set(['heal', 'maxhp', 'hand', 'sharpen', 'trump_lacquer', 'remove_sixes', 'add_ace']);
const motionQuery = typeof window !== 'undefined' && window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null;

let run = null;
let match = null;
let shop = null;
let interlude = null;
let bitoPicks = null;
let tableSeq = 0;
let toastTimer = null;
let soundOn = true;
let reduceMotion = false;
let audioCtx = null;
let currentScreen = 'start';
let modalReturnFocus = null;

/* ---------- DOM ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const dom = {};

function cacheDom() {
  dom.hud = $('#globalHud');
  dom.hudHp = $('#hudHp');
  dom.hudCoins = $('#hudCoins');
  dom.hudStage = $('#hudStage');
  dom.hudMute = $('#hudMute');
  dom.startBtn = $('#startBtn');
  dom.continueBtn = $('#continueBtn');
  dom.continueMeta = $('#continueMeta');
  dom.menuSaveInfo = $('#menuSaveInfo');
  dom.menuRecords = $('#menuRecords');
  dom.menuSoundBtn = $('#menuSoundBtn');
  dom.stagePath = $('#stagePath');
  dom.artifactCount = $('#artifactCount');
  dom.artifactsList = $('#artifactsList');
  dom.opponentPanel = $('#opponentPanel');
  dom.deckWidget = $('#deckWidget');
  dom.trumpWidget = $('#trumpWidget');
  dom.battlefield = $('#battlefield');
  dom.tableFooter = $('#tableFooter');
  dom.actionBar = $('#actionBar');
  dom.handHeader = $('#handHeader');
  dom.playerHand = $('#playerHand');
  dom.logList = $('#logList');
  dom.shopCoins = $('#shopCoins');
  dom.shopSubtitle = $('#shopSubtitle');
  dom.shopArtifacts = $('#shopArtifacts');
  dom.shopServices = $('#shopServices');
  dom.shopInventory = $('#shopInventory');
  dom.shopNext = $('#shopNext');
  dom.rerollBtn = $('#rerollBtn');
  dom.nextStageBtn = $('#nextStageBtn');
  dom.modalRoot = $('#modal-root');
  dom.modalBox = $('#modalBox');
  dom.logLive = $('#logLive');
  dom.toast = $('#toast');
  dom.floaters = $('#floaters');
  dom.endIcon = $('#endIcon');
  dom.endKicker = $('#endKicker');
  dom.endTitle = $('#endTitle');
  dom.endText = $('#endText');
  dom.endStats = $('#endStats');
  dom.endConfetti = $('#endConfetti');
  dom.bitoStamp = $('#bitoStamp');
  dom.interludeTitle = $('#interludeTitle');
  dom.interludeSubtitle = $('#interludeSubtitle');
  dom.interludeCoins = $('#interludeCoins');
  dom.interludeBito = $('#interludeBito');
  dom.interludeTable = $('#interludeTable');
  dom.interludeStage = $('#interludeStage');
  dom.interludeActions = $('#interludeActions');
  dom.interludeNote = $('#interludeNote');
  dom.interludeSkip = $('#interludeSkip');
  dom.interludeNext = $('#interludeNext');
}

/* ---------- Utilities ---------- */
let cardSeq = 0;
function makeCard(suit, rank, bonus = 0) {
  return { id: 'c' + (++cardSeq), suit, rank, bonus };
}
function makeFullDeck() {
  const deck = [];
  for (const suit of [0, 1, 2, 3]) for (const rank of RANKS) deck.push(makeCard(suit, rank));
  return deck;
}
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function rnd(n) { return Math.floor(Math.random() * n); }
function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
function sum(arr) { return arr.reduce((a, b) => a + b, 0); }
function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}
function cardsWord(n) { return plural(n, 'карта', 'карты', 'карт'); }
function cardsAccusative(n) { return plural(n, 'карту', 'карты', 'карт'); }
function coinsWord(n) { return plural(n, 'монета', 'монеты', 'монет'); }
function opponentVerb(male, female) {
  return match?.opponent?.female ? female : male;
}

/* ---------- Persistence ---------- */
function emptyRecords() {
  return { runs: 0, wins: 0, bestStage: 0, bestDamage: 0, bestCoins: 0 };
}
function readRecords() {
  const base = emptyRecords();
  try {
    const data = JSON.parse(localStorage.getItem(RECORDS_KEY) || 'null');
    if (!data || typeof data !== 'object') return base;
    for (const key of Object.keys(base)) {
      const n = Number(data[key]);
      if (Number.isFinite(n) && n >= 0) base[key] = Math.floor(n);
    }
  } catch (e) { /* приватный режим или запрет localStorage */ }
  return base;
}
function writeRecords(rec) {
  try { localStorage.setItem(RECORDS_KEY, JSON.stringify(rec)); } catch (e) { /* ignore */ }
}

function readPrefs() {
  const prefs = { sound: true, reduceMotion: false };
  try {
    const data = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null');
    if (data && typeof data === 'object') {
      prefs.sound = data.sound !== false;
      prefs.reduceMotion = !!data.reduceMotion;
    }
  } catch (e) { /* ignore */ }
  return prefs;
}
function savePrefs() {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify({ sound: soundOn, reduceMotion })); } catch (e) { /* ignore */ }
}
function loadPrefs() {
  const prefs = readPrefs();
  soundOn = prefs.sound;
  reduceMotion = prefs.reduceMotion;
}
function motionReduced() {
  return reduceMotion || !!(motionQuery && motionQuery.matches);
}
function motionLabel() {
  if (reduceMotion) return 'Уменьшены';
  if (motionQuery && motionQuery.matches) return 'Система';
  return 'Обычные';
}
function applyMotionClass() {
  document.body.classList.toggle('reduce-motion', motionReduced());
}
function readSave() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!data || (data.v !== 1 && data.v !== 2) || !data.run || !Array.isArray(data.run.deck)) return null;
    if (!Array.isArray(data.run.artifacts)) return null;
    if (!(Number(data.run.hp) > 0) || !(Number(data.run.maxHp) >= 10)) return null;
    const stage = Number(data.stage);
    if (!Number.isInteger(stage) || stage < 0 || stage >= OPPONENTS.length) return null;
    const screen = data.v >= 2 && SAVE_SCREENS.has(data.screen) ? data.screen : 'match';
    const rawNext = Number(data.nextStage);
    const nextStage = clamp(Number.isInteger(rawNext) ? rawNext : stage + 1, 0, OPPONENTS.length - 1);
    return { ...data, v: 2, screen, stage, nextStage };
  } catch (e) { return null; }
}
function hydrateRun(save) {
  if (!save || !save.run) return null;
  const src = save.run;
  const suitBonus = [0, 1, 2, 3].map(i => clamp(Number(src.upgrades?.suitBonus?.[i]) || 0, 0, 3));
  const deck = [];
  for (const card of src.deck) {
    if (!card || !Number.isInteger(card.suit) || !SUITS[card.suit] || !RANKS.includes(card.rank)) continue;
    // Старые сохранения записывали заточку прямо в карты. Теперь она живёт
    // в run.upgrades.suitBonus и действует только на карты игрока.
    const legacyBonus = suitBonus[card.suit] > 0 ? 0 : (Number(card.bonus) || 0);
    deck.push(makeCard(card.suit, card.rank, legacyBonus));
  }
  if (deck.length < 6) return null;
  const artifacts = (Array.isArray(src.artifacts) ? src.artifacts : [])
    .filter(id => !!ARTIFACT_MAP[id])
    .slice(0, MAX_ARTIFACTS);
  const maxHp = clamp(Number(src.maxHp) || 30, 10, 99);
  return {
    hp: clamp(Number(src.hp) || 1, 1, maxHp),
    maxHp,
    coins: Math.max(0, Number(src.coins) || 0),
    handSize: clamp(Number(src.handSize) || 6, 6, 8),
    artifacts,
    deck,
    stage: save.stage,
    wins: clamp(Number(src.wins) || 0, 0, OPPONENTS.length),
    runId: typeof src.runId === 'string' && src.runId ? src.runId : null,
    bito: clamp(Number(src.bito) || 0, 0, BITO_MAX),
    upgrades: {
      suitBonus,
      trumpBonus: clamp(Number(src.upgrades?.trumpBonus) || 0, 0, 3),
    },
    stats: {
      damageDealt: Math.max(0, Number(src.stats?.damageDealt) || 0),
      damageTaken: Math.max(0, Number(src.stats?.damageTaken) || 0),
      coinsEarned: Math.max(0, Number(src.stats?.coinsEarned) || 0),
      defenses: Math.max(0, Number(src.stats?.defenses) || 0),
      takes: Math.max(0, Number(src.stats?.takes) || 0),
    },
    recorded: false,
  };
}
function persistRun(screen = 'match', stage = null, extra = {}) {
  if (!run || run.hp <= 0) return;
  const savedStage = clamp(Number.isInteger(stage) ? stage : run.stage, 0, OPPONENTS.length - 1);
  const safeScreen = SAVE_SCREENS.has(screen) ? screen : 'match';
  try {
    const data = {
      v: 2,
      savedAt: Date.now(),
      ...extra,
      screen: safeScreen,
      stage: savedStage,
      nextStage: Math.min(savedStage + 1, OPPONENTS.length - 1),
      run: {
        hp: run.hp,
        maxHp: run.maxHp,
        coins: run.coins,
        handSize: run.handSize,
        artifacts: run.artifacts.slice(),
        deck: run.deck.map(card => ({ suit: card.suit, rank: card.rank, bonus: card.bonus || 0 })),
        stage: savedStage,
        wins: run.wins,
        runId: run.runId || null,
        bito: clamp(Number(run.bito) || 0, 0, BITO_MAX),
        upgrades: JSON.parse(JSON.stringify(run.upgrades)),
        stats: { ...run.stats },
      },
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (e) { /* ignore */ }
}
function serializeCard(card) {
  return { suit: card.suit, rank: card.rank, bonus: Number(card.bonus) || 0 };
}
function hydrateCard(card) {
  if (!card || !Number.isInteger(card.suit) || !SUITS[card.suit] || !RANKS.includes(card.rank)) return null;
  return makeCard(card.suit, card.rank, Number(card.bonus) || 0);
}
function serializeInterlude() {
  const g = interlude;
  if (!g) return null;
  if (g.type === 'shell') {
    return {
      type: 'shell', round: g.round, rounds: g.rounds, wins: g.wins,
      phase: g.phase, picked: g.picked, done: !!g.done, note: g.note || '',
      target: g.target, cards: (g.cards || []).map(serializeCard),
    };
  }
  return {
    type: 'blackjack', phase: g.phase, done: !!g.done, note: g.note || '',
    hand: (g.hand || []).map(serializeCard), deck: (g.deck || []).map(serializeCard),
  };
}
function restoreInterlude(data) {
  if (!data || (data.type !== 'shell' && data.type !== 'blackjack')) return null;
  if (data.type === 'shell') {
    const g = createShellGame();
    g.round = clamp(Math.floor(Number(data.round) || 0), 0, 3);
    g.wins = clamp(Math.floor(Number(data.wins) || 0), 0, 3);
    g.phase = ['idle', 'peek', 'shuffling', 'pick', 'reveal', 'done'].includes(data.phase) ? data.phase : 'idle';
    g.picked = Number.isInteger(data.picked) ? clamp(data.picked, 0, 2) : null;
    g.done = !!data.done || g.phase === 'done';
    g.note = typeof data.note === 'string' ? data.note : '';
    g.cards = Array.isArray(data.cards) ? data.cards.map(hydrateCard).filter(Boolean) : [];
    g.target = clamp(Math.floor(Number(data.target) || 0), 0, 2);
    if (g.cards.length !== 3) return null;
    g.busy = !(g.phase === 'pick' || g.done);
    return g;
  }
  const g = createBlackjackGame();
  g.hand = Array.isArray(data.hand) ? data.hand.map(hydrateCard).filter(Boolean) : [];
  g.deck = Array.isArray(data.deck) ? data.deck.map(hydrateCard).filter(Boolean) : [];
  if (!g.hand.length || g.deck.length < 5) return null;
  g.done = !!data.done || data.phase === 'done';
  g.phase = g.done ? 'done' : 'player';
  g.note = typeof data.note === 'string' ? data.note : '';
  g.busy = false;
  return g;
}
function serializeShop() {
  if (!shop) return null;
  return {
    artifacts: shop.artifacts.map(a => ({ id: a.id, sold: !!a.sold })),
    services: shop.services.map(s => ({
      id: s.id, kind: s.kind, suit: s.suit, name: s.name, icon: s.icon,
      desc: s.desc, price: s.price, sold: !!s.sold,
    })),
    rerolls: Math.max(0, Math.floor(Number(shop.rerolls) || 0)),
  };
}
function restoreShop(data) {
  if (!data || !Array.isArray(data.artifacts) || !Array.isArray(data.services)) return null;
  const artifacts = [];
  for (const offer of data.artifacts) {
    const base = offer && ARTIFACT_MAP[offer.id];
    if (base) artifacts.push({ ...base, sold: !!offer.sold });
  }
  const services = [];
  for (const offer of data.services) {
    if (!offer || !SHOP_SERVICE_KINDS.has(offer.kind)) continue;
    const price = Number(offer.price);
    if (!Number.isFinite(price) || price < 0) continue;
    const service = {
      id: String(offer.id || offer.kind), kind: offer.kind,
      name: String(offer.name || ''), icon: String(offer.icon || ''),
      desc: String(offer.desc || ''), price: Math.floor(price), sold: !!offer.sold,
    };
    if (offer.kind === 'sharpen') {
      const suit = Number(offer.suit);
      if (!Number.isInteger(suit) || suit < 0 || suit > 3) continue;
      service.suit = suit;
    }
    services.push(service);
  }
  return {
    artifacts, services,
    rerolls: Math.max(0, Math.floor(Number(data.rerolls) || 0)),
  };
}
function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
}
function saveScreenLabel(save) {
  if (!save) return '';
  if (save.screen === 'result') return 'Итоги стола ' + (save.stage + 1);
  if (save.screen === 'interlude') return 'Переулок после стола ' + (save.stage + 1);
  if (save.screen === 'shop') return 'Лавка после стола ' + (save.stage + 1);
  return 'Стол ' + (save.stage + 1);
}

function cardLabel(card) {
  if (!card) return '';
  return RANK_LABEL[card.rank] + SUITS[card.suit].sym;
}
function isTrump(card) {
  return !!match && card.suit === match.trump;
}
function effRank(card, owner) {
  let rank = card.rank;
  if (owner === 'ai' && match?.opponent?.passive === 'sharpTrump' && card.suit === match.trump) rank += 1;
  return rank;
}
function beats(def, atk, defender) {
  if (!def || !atk) return false;
  const dr = effRank(def, defender);
  const ar = effRank(atk, defender === 'ai' ? 'player' : 'ai');
  const defTrump = isTrump(def);
  const atkTrump = isTrump(atk);
  if (atkTrump) return defTrump && dr > ar;
  return defTrump || (def.suit === atk.suit && dr > ar);
}
function hasArtifact(id) {
  return !!run && run.artifacts.includes(id);
}
function syncMatchHandSize() {
  if (!match || match.ended) return;
  const target = Math.min(9, run.handSize + (hasArtifact('extra_card') ? 1 : 0));
  if (match.handSize === target) return;
  match.handSize = target;
  while (match.playerHand.length < match.handSize && match.deck.length) {
    match.playerHand.push(match.deck.pop());
  }
  sortHand(match.playerHand);
}
function addCoins(n, opts = {}) {
  if (!run || !n) return;
  run.coins += n;
  if (run.stats) run.stats.coinsEarned += n;
  if (opts.float !== false && n > 0) floatText('+' + n + ' ◉', 'coin', dom.hudCoins);
  updateHud();
}
function sortHand(hand) {
  const trump = match ? match.trump : -1;
  hand.sort((a, b) => {
    const at = a.suit === trump ? 1 : 0;
    const bt = b.suit === trump ? 1 : 0;
    if (at !== bt) return at - bt;
    if (a.suit !== b.suit) return a.suit - b.suit;
    return a.rank - b.rank;
  });
}
function removeCard(hand, id) {
  const idx = hand.findIndex(c => c.id === id);
  if (idx >= 0) return hand.splice(idx, 1)[0];
  return null;
}
function freshBout() {
  return { playerVolleys: 0, aiVolleys: 0, aiDefenses: 0, playerDefenses: 0, attackCount: 0, mirrorUsed: false };
}
function resetBout() {
  if (!match) return;
  match.bout = freshBout();
  match.selected.clear();
  match.targetId = null;
}

/* ---------- БИТО-серия ---------- */
function awardBito(reason) {
  if (!run) return;
  const before = run.bito;
  run.bito = Math.min(BITO_MAX, run.bito + 1);
  if (run.bito === before) return;
  logLine('БИТО-серия: ' + run.bito + ' / ' + BITO_MAX + '. ' + reason, 'gold');
  if (dom.handHeader) floatText('БИТО +1', 'buff', dom.handHeader);
  flashBitoStamp();
  sfx('bito');
  if (run.bito >= BITO_MAX) {
    logLine('ДЖЕКПОТ! Пять фишек БИТО. Награда ждёт следующего хода.', 'gold');
  }
  if (currentScreen === 'match') renderMatch();
}

function breakBito(reason) {
  if (!run || !run.bito) return;
  run.bito = 0;
  logLine('БИТО-серия сброшена: ' + reason + '.', 'sys');
  if (currentScreen === 'match') renderMatch();
}

function flashBitoStamp() {
  if (!dom.bitoStamp) return;
  dom.bitoStamp.classList.remove('show');
  void dom.bitoStamp.offsetWidth;
  dom.bitoStamp.classList.add('show');
  setTimeout(() => { if (dom.bitoStamp) dom.bitoStamp.classList.remove('show'); }, 950);
}

function checkBitoJackpot() {
  if (!match || !run || match.ended || currentScreen !== 'match') return false;
  if (run.bito < BITO_MAX || !dom.modalRoot.classList.contains('hidden')) return false;
  openBitoJackpot();
  return true;
}

function openBitoJackpot() {
  if (!match || !run) return;
  if (!match.jackpotReturn) match.jackpotReturn = 'player';
  bitoPicks = shuffle(BITO_REWARDS.slice()).slice(0, 3);
  match.busy = true;
  renderMatch();
  openModal(
    '<div class="jackpot-head"><div class="jackpot-seal">БИТО</div><div><div class="eyebrow">Пять чистых фишек</div><h2>Джекпот</h2></div></div>' +
    '<p>Серия дошла до предела. Выберите, чем усилить забег — и начните новую серию.</p>' +
    '<div class="jackpot-grid">' +
      bitoPicks.map(reward =>
        '<button class="jackpot-card" data-bito-reward="' + reward.id + '">' +
          '<span class="jackpot-icon">' + reward.icon + '</span>' +
          '<b>' + escapeHtml(reward.name) + '</b>' +
          '<span>' + escapeHtml(reward.desc) + '</span>' +
        '</button>'
      ).join('') +
    '</div>',
    { closable: false }
  );
}

function applyBitoReward(id) {
  if (!run) return;
  const reward = BITO_REWARDS.find(r => r.id === id);
  let toast = 'Джекпот получен.';
  if (id === 'hp') {
    run.maxHp += 6;
    const healed = healPlayer(6);
    toast = 'Максимум HP +6, восстановлено ' + healed + '.';
  } else if (id === 'coins') {
    addCoins(14);
    toast = '+14 монет.';
  } else if (id === 'trump') {
    if (run.upgrades.trumpBonus < 3) {
      run.upgrades.trumpBonus++;
      toast = 'Козыри стали сильнее.';
    } else {
      addCoins(8);
      toast = 'Козыри уже на максимуме: +8 монет.';
    }
  } else if (id === 'hand') {
    if (run.handSize < 8) {
      run.handSize++;
      syncMatchHandSize();
      toast = 'В руке теперь ' + run.handSize + ' карт.';
    } else {
      addCoins(8);
      toast = 'Рука уже максимальная: +8 монет.';
    }
  } else if (id === 'artifact') {
    const unowned = availableArtifacts().filter(a => !run.artifacts.includes(a.id));
    if (run.artifacts.length < MAX_ARTIFACTS && unowned.length) {
      const artifact = pick(unowned);
      run.artifacts.push(artifact.id);
      if (artifact.id === 'extra_card') syncMatchHandSize();
      toast = 'Получен артефакт: ' + artifact.name + '.';
    } else {
      addCoins(10);
      toast = 'Свободных слотов нет: +10 монет.';
    }
  } else if (id === 'armor' && match) {
    match.armor = Math.min(12, match.armor + 4);
    toast = '+4 брони.';
  }
  if (reward && match) logLine('Джекпот БИТО: ' + (reward.name || 'награда') + '.', 'gold');
  const resume = match ? match.jackpotReturn : null;
  run.bito = 0;
  bitoPicks = null;
  closeModal();
  if (match) {
    match.jackpotReturn = null;
    match.busy = false;
    renderMatch();
  }
  if (currentScreen === 'match') persistRun('match', run.stage);
  sfx('win');
  showToast(toast, 'good');
  if (resume === 'aiAttack' && match && !match.ended) {
    setTimeout(() => {
      if (match && !match.ended && !match.busy && match.phase === 'resolving') startAIAttack();
    }, 320);
  }
}

/* ---------- Sound ---------- */
function initAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      try { audioCtx = new Ctx(); } catch (e) { audioCtx = null; }
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
}
function tone(freq, dur, type = 'sine', gain = 0.035, slideTo = null, delay = 0) {
  if (!audioCtx || !soundOn) return;
  const t0 = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(audioCtx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}
function sfx(name) {
  if (!soundOn) return;
  initAudio();
  if (!audioCtx) return;
  switch (name) {
    case 'select': tone(520, 0.04, 'sine', 0.018, 620); break;
    case 'card': tone(240, 0.05, 'triangle', 0.025, 170); break;
    case 'defend': tone(330, 0.08, 'triangle', 0.028, 250); break;
    case 'damage': tone(110, 0.2, 'sawtooth', 0.035, 55); break;
    case 'coin': tone(880, 0.06, 'sine', 0.025); tone(1320, 0.08, 'sine', 0.018, null, 0.05); break;
    case 'heal': tone(440, 0.12, 'sine', 0.03, 660); break;
    case 'error': tone(140, 0.08, 'square', 0.02, 110); break;
    case 'bito':
      tone(660, 0.08, 'square', 0.025);
      tone(880, 0.1, 'square', 0.022, null, 0.08);
      tone(1320, 0.16, 'triangle', 0.028, null, 0.16);
      break;
    case 'win':
      tone(523, 0.16, 'triangle', 0.035);
      tone(659, 0.18, 'triangle', 0.03, null, 0.1);
      tone(784, 0.28, 'triangle', 0.035, null, 0.2);
      break;
    case 'lose':
      tone(330, 0.18, 'sawtooth', 0.03, 262);
      tone(262, 0.22, 'sawtooth', 0.025, 196, 0.15);
      tone(196, 0.3, 'sawtooth', 0.02, 130, 0.3);
      break;
    default: break;
  }
}

/* ---------- Screens & run ---------- */
function updateSoundButtons() {
  const icon = soundOn ? '♪' : '×';
  if (dom.hudMute) {
    dom.hudMute.classList.toggle('off', !soundOn);
    dom.hudMute.textContent = icon;
  }
  if (dom.menuSoundBtn) {
    dom.menuSoundBtn.classList.toggle('off', !soundOn);
    dom.menuSoundBtn.textContent = icon;
    dom.menuSoundBtn.title = soundOn ? 'Выключить звук' : 'Включить звук';
  }
}

function renderMenu() {
  const save = readSave();
  const rec = readRecords();

  if (dom.continueBtn) {
    dom.continueBtn.hidden = !save;
    if (save) {
      dom.continueMeta.textContent =
        saveScreenLabel(save) + ' · ' + Math.max(0, save.run.hp) + ' / ' + save.run.maxHp + ' HP · ' + save.run.coins + ' ◉';
      dom.startBtn.classList.remove('btn-primary');
      dom.startBtn.classList.add('btn-secondary');
      dom.startBtn.title = 'Сохранённый забег будет перезаписан';
    } else {
      dom.startBtn.classList.add('btn-primary');
      dom.startBtn.classList.remove('btn-secondary');
      dom.startBtn.title = '';
    }
  }

  if (dom.menuSaveInfo) {
    if (save) {
      dom.menuSaveInfo.innerHTML =
        'Сохранён забег: <b>' + saveScreenLabel(save) + '</b> · ' +
        save.run.artifacts.length + ' ' + plural(save.run.artifacts.length, 'артефакт', 'артефакта', 'артефактов') +
        ' · ' + save.run.coins + ' ◉';
    } else {
      dom.menuSaveInfo.textContent = 'Одна жизнь. Шесть столов. Новый забег начинается с чистого листа.';
    }
  }

  if (dom.menuRecords) {
    const bestStage = rec.bestStage ? rec.bestStage + ' / ' + OPPONENTS.length : '—';
    dom.menuRecords.innerHTML =
      '<div class="menu-records-head"><span>Рекорды</span><span class="menu-records-kicker">за всё время</span></div>' +
      '<div class="menu-records-grid">' +
        '<div><b>' + bestStage + '</b><span>лучший стол</span></div>' +
        '<div><b>' + rec.wins + '</b><span>' + plural(rec.wins, 'победа', 'победы', 'побед') + '</span></div>' +
        '<div><b>' + rec.bestDamage + '</b><span>лучший урон</span></div>' +
      '</div>' +
      '<div class="menu-records-foot">' +
        (rec.runs
          ? 'Забегов: ' + rec.runs + ' · Монет за лучший: ' + rec.bestCoins + ' ◉'
          : 'Забегов пока нет. Первый — ваш.') +
      '</div>';
  }

  updateSoundButtons();
}

function showScreen(name) {
  currentScreen = name;
  $$('.screen').forEach(el => el.classList.remove('active'));
  const screen = $('#screen-' + name);
  if (screen) screen.classList.add('active');
  if (name === 'match' || name === 'shop' || name === 'interlude') dom.hud.classList.remove('hidden');
  else dom.hud.classList.add('hidden');
  if (name === 'start') renderMenu();
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

function startRun() {
  initAudio();
  const rec = readRecords();
  rec.runs++;
  writeRecords(rec);
  interlude = null;
  shop = null;
  const character = getActiveCharacter();
  run = {
    hp: character.hp,
    maxHp: character.hp,
    coins: character.coins,
    handSize: character.handSize,
    artifacts: [],
    deck: makeFullDeck(),
    stage: 0,
    wins: 0,
    runId: generateRunId(),
    bito: 0,
    upgrades: { suitBonus: [0, 0, 0, 0], trumpBonus: 0 },
    stats: { damageDealt: 0, damageTaken: 0, coinsEarned: 0, defenses: 0, takes: 0 },
    recorded: false,
  };
  startMatch(0);
}

function startMatch(index) {
  const def = OPPONENTS[index];
  if (!def) return;
  run.stage = index;
  shop = null;
  interlude = null;
  persistRun('match', index);
  tableSeq = 0;
  const opponent = {
    ...def,
    hp: def.hp,
    maxHp: def.hp,
    handSize: def.handSize,
    cheatUsed: false,
  };
  const deck = shuffle(run.deck.map(c => ({ ...c })));
  const trump = rnd(4);
  match = {
    opponent,
    deck,
    discard: [],
    trump,
    trumpIndicator: makeCard(trump, pick(RANKS)),
    playerHand: [],
    aiHand: [],
    table: [],
    handSize: Math.min(9, run.handSize + (hasArtifact('extra_card') ? 1 : 0)),
    armor: 0,
    rageBonus: 0,
    defenseStreak: 0,
    moonshineUsed: false,
    phase: 'playerAttack',
    busy: true,
    selected: new Set(),
    targetId: null,
    bout: freshBout(),
    log: [],
    dealNo: 1,
    ended: false,
    stats: { damageDealt: 0, damageTaken: 0, defenses: 0, takes: 0 },
  };
  dealOpening();
  showScreen('match');
  logLine(opponent.intro, 'sys');
  if (def.boss) logLine('БОСС. ' + def.passiveName + ': ' + def.passiveDesc, 'bad');
  renderMatch();
  setTimeout(() => {
    if (!match || match.ended) return;
    match.busy = false;
    logLine('Вы ходите первым. Выберите карту или несколько карт одного достоинства.', 'sys');
    renderMatch();
    if (run.bito >= BITO_MAX) {
      match.jackpotReturn = 'player';
      setTimeout(checkBitoJackpot, 650);
    }
  }, 550);
}

function dealOpening() {
  for (let i = 0; i < match.handSize; i++) {
    if (match.deck.length) match.playerHand.push(match.deck.pop());
  }
  for (let i = 0; i < match.opponent.handSize; i++) {
    if (match.deck.length) match.aiHand.push(match.deck.pop());
  }
  sortHand(match.playerHand);
  sortHand(match.aiHand);
}

function refillHands() {
  if (!match) return;
  while (match.playerHand.length < match.handSize && match.deck.length) {
    match.playerHand.push(match.deck.pop());
  }
  while (match.aiHand.length < match.opponent.handSize && match.deck.length) {
    match.aiHand.push(match.deck.pop());
  }
  sortHand(match.playerHand);
  sortHand(match.aiHand);
}

function discardTable() {
  for (const entry of match.table) {
    match.discard.push(entry.attack);
    if (entry.defense) match.discard.push(entry.defense);
  }
  match.table = [];
}

function nextTableId() {
  tableSeq++;
  return 't' + tableSeq;
}

/* ============================================================
   RENDER
   ============================================================ */

function updateHud() {
  if (!run) return;
  dom.hudHp.textContent = Math.max(0, run.hp) + ' / ' + run.maxHp;
  dom.hudCoins.textContent = run.coins;
  dom.hudStage.textContent = currentScreen === 'interlude'
    ? 'Переулок'
    : currentScreen === 'shop'
      ? 'Стол ' + (run.stage + 1) + ' пройден'
      : 'Стол ' + (run.stage + 1) + ' / ' + OPPONENTS.length;
  updateSoundButtons();
}

function renderMatch() {
  if (!match) return;
  updateHud();
  renderOpponent();
  renderDeck();
  renderBattlefield();
  renderTableFooter();
  renderActionBar();
  renderHand();
  renderArtifacts();
  renderStagePath();
  renderLog();
}

function renderOpponent() {
  const o = match.opponent;
  const pct = clamp((o.hp / o.maxHp) * 100, 0, 100);
  const backs = [];
  const shown = Math.min(match.aiHand.length, 9);
  for (let i = 0; i < shown; i++) {
    backs.push('<div class="card card-back" style="transform:rotate(' + ((i - (shown - 1) / 2) * 3) + 'deg)"></div>');
  }
  dom.opponentPanel.className = 'opponent-panel' + (o.boss ? ' boss' : '');
  dom.opponentPanel.innerHTML =
    '<div class="avatar' + (o.boss ? ' boss' : '') + '">' + o.avatar + '</div>' +
    '<div class="opponent-main">' +
      '<div class="opponent-name">' + escapeHtml(o.name) + (o.boss ? '<span class="badge-boss">БОСС</span>' : '') + '</div>' +
      '<div class="opponent-title">' + escapeHtml(o.title) + '</div>' +
      '<div class="passive"><b>' + escapeHtml(o.passiveName) + ':</b> ' + escapeHtml(o.passiveDesc) + '</div>' +
    '</div>' +
    '<div class="opponent-side">' +
      '<div class="hp-row"><span class="hp-ico">♥</span><div class="hp-bar"><i style="width:' + pct + '%"></i></div><span class="hp-num">' + Math.max(0, o.hp) + ' / ' + o.maxHp + '</span></div>' +
      '<div class="opponent-hand">' + backs.join('') + '<span class="hand-count">' + match.aiHand.length + '</span></div>' +
    '</div>';
}

function renderDeck() {
  const count = match.deck.length;
  dom.deckWidget.innerHTML =
    '<div class="deck-stack' + (count ? '' : ' empty') + '">' +
      '<div class="card card-back"></div><div class="card card-back"></div><div class="card card-back"></div>' +
    '</div>' +
    '<div class="deck-meta"><b>' + count + '</b>' + (count ? 'в колоде' : 'колода пуста') + '</div>';
  dom.trumpWidget.innerHTML =
    cardHTML(match.trumpIndicator, { deck: true }) +
    '<div class="trump-meta"><b>Козырь ' + SUITS[match.trump].sym + '</b><span>' + SUITS[match.trump].name + '</span></div>';
}

function renderBattlefield() {
  if (!match.table.length) {
    let text = 'Ваш ход';
    if (match.phase === 'playerDefending') text = 'Соперник атакует';
    else if (match.phase === 'aiAttacking') text = 'Соперник ходит';
    else if (match.phase === 'resolving') text = 'Считаем взятку';
    dom.battlefield.innerHTML =
      '<div class="empty-table"><div class="ghost-card">♠</div><span>' + text + '</span></div>';
    return;
  }
  const parts = [];
  for (const entry of match.table) {
    const target = match.phase === 'playerDefending' && !entry.defense && entry.id === match.targetId;
    const clickable = match.phase === 'playerDefending' && !entry.defense && !match.busy;
    const attackOwner = entry.attacker || ((match.phase === 'playerDefending' || match.phase === 'aiAttacking') ? 'ai' : 'player');
    parts.push(
      '<div class="table-pair" data-pair-id="' + entry.id + '">' +
        cardHTML(entry.attack, {
          table: true,
          attackId: entry.id,
          target,
          clickable,
          role: clickable,
          showBonus: attackOwner === 'player',
          className: 'table-attack' + (clickable ? ' clickable' : ''),
        }) +
        (entry.defense
          ? cardHTML(entry.defense, { table: true, className: 'table-defense', showBonus: attackOwner === 'ai' })
          : '<div class="defense-slot">?</div>') +
        (entry.defense ? '<div class="pair-badge">✓</div>' : '') +
      '</div>'
    );
  }
  dom.battlefield.innerHTML = parts.join('');
}

function renderTableFooter() {
  if (match.phase === 'playerDefending') {
    const take = takePreview();
    const bits = [];
    if (take.capped) bits.push('предел ' + take.cap);
    if (take.bossBonus) bits.push((match.opponent.passive === 'heartLaw' ? 'червы +' : 'бубны +') + take.bossBonus);
    if (take.absorbed) bits.push('броня −' + take.absorbed);
    dom.tableFooter.innerHTML =
      '<div class="combo-preview"><span>Если возьмёте</span><b>−' + take.dmg + '</b><span class="mult">HP</span></div>' +
      '<div class="combo-hint">' + (bits.length ? bits.join(' · ') + '. ' : '') +
        'Броня: ' + match.armor + ' / 12. Успешная защита добавляет броню и монету.</div>';
    return;
  }
  const selectedNow = selectedCardsInHand();
  if (match.phase === 'playerThrowIn' && !selectedNow.length) {
    dom.tableFooter.innerHTML =
      '<div class="combo-hint">Заход отбит. Подкиньте карту того же достоинства — или скажите «Бито» и передайте ход.</div>';
    return;
  }
  const cards = match.table.map(t => t.attack);
  if (match.phase === 'playerAttack' || match.phase === 'playerThrowIn') cards.push(...selectedNow);
  if (!cards.length) {
    dom.tableFooter.innerHTML =
      '<div class="combo-hint">Атакуйте картой. Соперник должен отбиться старшей картой той же масти или козырем.</div>';
    return;
  }
  const base = sum(cards.map(attackPower));
  const mult = computeMultiplier(cards);
  const flat = computeFlatBonuses(cards, { preview: true });
  const dmg = Math.round(base * mult) + flat;
  const bits = [];
  const counts = {};
  cards.forEach(c => { counts[c.rank] = (counts[c.rank] || 0) + 1; });
  const pairRanks = Object.keys(counts).filter(r => counts[r] >= 2);
  if (pairRanks.length) bits.push('пара');
  const trumps = cards.filter(isTrump).length;
  if (trumps) bits.push('козыри ×' + trumps);
  if (match.bout.aiDefenses) bits.push('защиты +' + (match.bout.aiDefenses * 0.25).toFixed(2));
  if (run.bito) bits.push('БИТО +' + (run.bito * 0.05).toFixed(2));
  if (match.rageBonus) bits.push('кураж +' + match.rageBonus);
  dom.tableFooter.innerHTML =
    '<div class="combo-preview"><span>Если возьмёт</span><b>' + dmg + '</b><span class="mult">' + base + ' × ' + mult.toFixed(2) + (flat ? ' + ' + flat : '') + '</span></div>' +
    '<div class="combo-hint">' + (bits.length ? bits.join(' · ') : 'Пара и козыри усиливают удар.') + '</div>';
}

function renderActionBar() {
  if (!match) return;
  if (match.phase === 'over') {
    dom.actionBar.innerHTML = '';
    return;
  }
  if (match.busy) {
    let text = 'Секунду…';
    if (match.phase === 'aiDefending') text = 'Соперник отбивается…';
    else if (match.phase === 'aiAttacking') text = 'Соперник ходит…';
    else if (match.phase === 'resolving') text = 'Считаем взятку…';
    dom.actionBar.innerHTML = '<div class="action-hint busy"><span class="spinner"></span>' + text + '</div>';
    return;
  }
  if (match.phase === 'playerAttack' || match.phase === 'playerThrowIn') {
    const selected = selectedCardsInHand();
    const canAttack = selected.length > 0;
    const canPass = match.table.length > 0 && match.table.every(t => t.defense);
    const throwingIn = match.phase === 'playerThrowIn';
    let hint;
    if (throwingIn) {
      hint = 'Соперник отбился. Можно подкинуть карту того же достоинства — или сказать «Бито» и передать ему ход.';
    } else {
      hint = 'Выберите одну или несколько карт одного достоинства и атакуйте.';
    }
    dom.actionBar.innerHTML =
      '<div class="action-hint">' + hint + '</div>' +
      '<div class="action-buttons">' +
        '<button class="btn ' + (throwingIn ? 'btn-ghost' : 'btn-primary') + '" id="attackBtn"' + (canAttack ? '' : ' disabled') + '>' +
          (throwingIn ? 'Подкинуть' : 'Атаковать') + (selected.length ? ' · ' + selected.length : '') +
        '</button>' +
        '<button class="btn ' + (throwingIn ? 'btn-primary' : 'btn-ghost') + '" id="passBtn"' + (canPass ? '' : ' disabled') + '>' +
          (throwingIn ? 'Бито — передать ход' : 'Бито') +
        '</button>' +
      '</div>';
    return;
  }
  if (match.phase === 'playerDefending') {
    const target = getTargetAttack();
    const canBeat = target ? match.playerHand.some(c => beats(c, target.attack, 'player')) : false;
    const hint = target
      ? 'Бейте <b>' + cardLabel(target.attack) + '</b>' + (canBeat ? ' или выберите другую атаку.' : ' — нечем. Забирайте карты.')
      : 'Отбейте все карты или заберите.';
    dom.actionBar.innerHTML =
      '<div class="action-hint">' + hint + '</div>' +
      '<div class="action-buttons"><button class="btn btn-danger" id="takeBtn">Взять карты</button></div>';
    return;
  }
  dom.actionBar.innerHTML = '<div class="action-hint busy"><span class="spinner"></span>Секунду…</div>';
}

function renderHand() {
  const n = match.playerHand.length;
  const selected = selectedCardsInHand();
  const selectedRank = selected.length ? selected[0].rank : null;
  const ranks = tableRanks();
  const target = match.phase === 'playerDefending' ? getTargetAttack() : null;
  const atLimit = match.table.length + match.selected.size >= 6;
  const mid = (n - 1) / 2;
  const cards = [];

  for (let i = 0; i < n; i++) {
    const card = match.playerHand[i];
    const isSel = match.selected.has(card.id);
    let playable = false;
    let dim = false;
    if (match.phase === 'playerAttack' || match.phase === 'playerThrowIn') {
      if (isSel) {
        playable = true;
      } else if (match.busy) {
        dim = true;
      } else if (selected.length && card.rank !== selectedRank) {
        dim = true;
      } else if (!selected.length && match.table.length && !ranks.has(card.rank)) {
        dim = true;
      } else if (atLimit) {
        dim = true;
      } else {
        playable = true;
      }
    } else if (match.phase === 'playerDefending' && !match.busy) {
      if (target) {
        playable = beats(card, target.attack, 'player');
        dim = !playable;
      }
    } else {
      dim = true;
    }
    const rot = clamp((i - mid) * 3.4, -11, 11);
    const lift = Math.abs(i - mid) * 0.8;
    cards.push(cardHTML(card, {
      selected: isSel,
      playable,
      dim,
      cardId: true,
      role: true,
      showBonus: true,
      style: '--rot:' + rot.toFixed(1) + 'deg;--lift:' + lift.toFixed(1) + 'px',
    }));
  }

  const armor = match.armor ? '<span class="badge-pill armor">🛡 Броня ' + match.armor + '</span>' : '';
  const rage = match.rageBonus ? '<span class="badge-pill rage">🔥 Кураж +' + match.rageBonus + '</span>' : '';
  const bitoPips = Array.from({ length: BITO_MAX }, (_, i) =>
    '<i class="bito-pip' + (i < run.bito ? ' on' : '') + ' suit-' + (i % 4) + '"></i>'
  ).join('');
  const bitoBadge =
    '<span class="badge-pill bito-meter' + (run.bito >= BITO_MAX ? ' full' : '') + '" title="БИТО-серия: ' + run.bito + ' из ' + BITO_MAX + '. Чистый заход или оборона дают фишку, взятые карты сбрасывают серию. Пять фишек — джекпот.">' +
      '<span class="bito-label">БИТО</span><span class="bito-pips">' + bitoPips + '</span>' +
    '</span>';
  dom.handHeader.innerHTML =
    '<div class="hand-title">Ваша рука · <b>' + n + '</b> ' + cardsWord(n) + '</div>' +
    '<span class="hand-keys">1–9 · A атака · P бито · T взять</span>' +
    '<div class="hand-badges">' + bitoBadge + armor + rage + '</div>';
  dom.playerHand.innerHTML = n
    ? cards.join('')
    : '<div class="hand-empty">Рука пуста. ' + (match.deck.length ? 'Сейчас доберёте.' : 'Колода пуста — держитесь.') + '</div>';
}

function renderArtifacts() {
  if (!run) return;
  dom.artifactCount.textContent = run.artifacts.length + ' / ' + MAX_ARTIFACTS;
  if (!run.artifacts.length) {
    dom.artifactsList.innerHTML = '<div class="artifact-empty">Пока пусто. Загляните в лавку после стола.</div>';
    return;
  }
  dom.artifactsList.innerHTML = run.artifacts.map(id => {
    const a = ARTIFACT_MAP[id];
    if (!a) return '';
    return '<div class="artifact" title="' + escapeHtml(a.desc) + '">' +
      '<div class="artifact-icon">' + a.icon + '</div>' +
      '<div><div class="artifact-name">' + escapeHtml(a.name) + '</div><div class="artifact-desc">' + escapeHtml(a.desc) + '</div></div>' +
    '</div>';
  }).join('');
}

function renderStagePath() {
  if (!run) return;
  dom.stagePath.innerHTML = OPPONENTS.map((o, i) => {
    const done = i < run.stage;
    const current = i === run.stage;
    return '<div class="stage-node' + (o.boss ? ' boss' : '') + (done ? ' done' : '') + (current ? ' current' : '') + '">' +
      '<div class="stage-avatar">' + o.avatar + '</div>' +
      '<div><b>' + escapeHtml(o.name) + '</b><small>' + escapeHtml(o.title) + '</small>' +
        (o.boss ? '<span class="stage-boss">БОСС</span>' : '') +
      '</div>' +
      (done ? '<span class="stage-check">✓</span>' : '') +
    '</div>';
  }).join('');
}

function renderLog() {
  if (!match) return;
  dom.logList.innerHTML = match.log.map(entry =>
    '<div class="log-entry ' + (entry.cls || '') + '">' + escapeHtml(entry.text) + '</div>'
  ).join('');
  dom.logList.scrollTop = dom.logList.scrollHeight;
}

function logLine(text, cls = '') {
  if (!match) return;
  match.log.push({ text, cls });
  if (match.log.length > 80) match.log.shift();
  if (dom.logLive) dom.logLive.textContent = text;
  if (currentScreen === 'match') renderLog();
}

function cardHTML(card, opts = {}) {
  if (!card) return '';
  if (opts.back) {
    return '<div class="card card-back ' + (opts.className || '') + '" style="' + (opts.style || '') + '"></div>';
  }
  const suit = SUITS[card.suit];
  const classes = ['card', suit.color, 'suit-' + card.suit];
  if (match && card.suit === match.trump) classes.push('is-trump');
  if (opts.table) classes.push('table-card');
  if (opts.deck) classes.push('deck-card');
  if (opts.selected) classes.push('selected');
  if (opts.dim) classes.push('dim');
  if (opts.playable) classes.push('playable');
  if (opts.target) classes.push('target');
  if (opts.clickable) classes.push('clickable');
  if (opts.className) classes.push(opts.className);
  const attrs = [];
  if (opts.style) attrs.push('style="' + opts.style + '"');
  if (opts.cardId) attrs.push('data-card-id="' + card.id + '"');
  if (opts.attackId) attrs.push('data-attack-id="' + opts.attackId + '"');
  if (opts.role) {
    attrs.push('role="button" tabindex="0"');
    attrs.push('aria-label="' + escapeHtml(cardLabel(card)) + (match && card.suit === match.trump ? ', козырь' : '') + '"');
  }
  attrs.push('title="' + escapeHtml(cardLabel(card)) + (match && card.suit === match.trump ? ' · козырь' : '') + '"');
  const shownBonus = opts.showBonus
    ? (card.bonus || 0) + (run?.upgrades?.suitBonus?.[card.suit] || 0)
    : 0;
  return '<div class="' + classes.join(' ') + '" ' + attrs.join(' ') + '>' +
    '<div class="corner top"><span class="rank">' + RANK_LABEL[card.rank] + '</span><span class="suit">' + suit.sym + '</span></div>' +
    '<div class="center-suit">' + suit.sym + '</div>' +
    '<div class="corner bottom"><span class="rank">' + RANK_LABEL[card.rank] + '</span><span class="suit">' + suit.sym + '</span></div>' +
    (shownBonus ? '<div class="card-bonus">+' + shownBonus + '</div>' : '') +
  '</div>';
}

/* ---------- Selection helpers ---------- */
function focusEl(el) {
  if (!el || typeof el.focus !== 'function') return false;
  try { el.focus({ preventScroll: true }); } catch (e) {
    try { el.focus(); } catch (e2) { return false; }
  }
  return true;
}
function focusCardById(cardId) {
  return focusEl(dom.playerHand.querySelector('[data-card-id="' + cardId + '"]'));
}
function focusAttackById(attackId) {
  return focusEl(dom.battlefield.querySelector('[data-attack-id="' + attackId + '"]'));
}
function focusDefenseFallback() {
  if (!match) return;
  const target = getTargetAttack();
  const next = target ? match.playerHand.find(c => beats(c, target.attack, 'player')) : null;
  if (next && focusCardById(next.id)) return;
  focusEl($('#takeBtn'));
}
function selectedCardsInHand() {
  if (!match) return [];
  return match.playerHand.filter(c => match.selected.has(c.id));
}
function tableRanks() {
  const set = new Set();
  if (!match) return set;
  for (const entry of match.table) {
    set.add(entry.attack.rank);
    if (entry.defense) set.add(entry.defense.rank);
  }
  return set;
}
function getTargetAttack() {
  if (!match) return null;
  let entry = match.table.find(t => t.id === match.targetId && !t.defense);
  if (!entry) entry = match.table.find(t => !t.defense);
  if (entry) match.targetId = entry.id;
  return entry || null;
}
function hasAnyLegalDefense() {
  if (!match) return false;
  return match.table.some(t => !t.defense && match.playerHand.some(c => beats(c, t.attack, 'player')));
}
function takeDamageCap() {
  return Math.max(8, Math.ceil((run ? run.maxHp : 30) * 0.75));
}
function takePreview() {
  if (!match) return { attacks: [], raw: 0, cap: 0, capped: false, bossBonus: 0, absorbed: 0, dmg: 0 };
  const attacks = match.table.map(t => t.attack);
  const diamonds = attacks.filter(c => c.suit === 2).length;
  const hearts = attacks.filter(c => c.suit === 1).length;
  let raw = Math.ceil(sum(attacks.map(c => effRank(c, 'ai'))) / 2);
  const bossBonus = match.opponent.passive === 'diamondLaw' ? diamonds * 3
    : match.opponent.passive === 'heartLaw' ? hearts * 3 : 0;
  raw += bossBonus;
  const cap = takeDamageCap();
  const capped = raw > cap;
  if (capped) raw = cap;
  if (hasArtifact('sturdy')) raw = Math.max(1, raw - 2);
  const absorbed = Math.min(match.armor, raw);
  return { attacks, raw, cap, capped, bossBonus, absorbed, dmg: raw - absorbed };
}

/* ---------- Damage math ---------- */
function attackPower(card) {
  let power = card.rank + (card.bonus || 0) + (run?.upgrades?.suitBonus?.[card.suit] || 0);
  if (match && card.suit === match.trump) power += run.upgrades.trumpBonus || 0;
  return power;
}
function computeMultiplier(cards) {
  const counts = {};
  for (const c of cards) counts[c.rank] = (counts[c.rank] || 0) + 1;
  let pairBonus = 0;
  for (const r in counts) {
    if (counts[r] >= 2) pairBonus += (counts[r] - 1) * 0.5;
  }
  if (hasArtifact('pair_parade')) pairBonus *= 2;
  const defenseBonus = match.bout.aiDefenses * 0.25;
  const bitoBonus = (run?.bito || 0) * 0.05;
  return 1 + pairBonus + defenseBonus + bitoBonus;
}
function computeFlatBonuses(cards, opts = {}) {
  let flat = 0;
  if (hasArtifact('glass')) flat += 4;
  if (hasArtifact('first_blood')) {
    const first = opts.preview ? match.bout.playerVolleys === 0 : match.bout.playerVolleys === 1;
    if (first) flat += 4;
  }
  if (hasArtifact('trump_ace')) flat += cards.filter(isTrump).length * 2;
  if (hasArtifact('red_shirt')) flat += cards.filter(c => c.suit === 1).length;
  if (hasArtifact('black_shirt')) flat += cards.filter(c => c.suit === 0).length;
  flat += match.rageBonus || 0;
  return flat;
}

/* ============================================================
   PLAYER ACTIONS
   ============================================================ */

function onPlayerCardClick(cardId) {
  if (!match || match.busy || match.phase === 'over') return;
  const card = match.playerHand.find(c => c.id === cardId);
  if (!card) return;

  if (match.phase === 'playerAttack' || match.phase === 'playerThrowIn') {
    if (match.selected.has(cardId)) {
      match.selected.delete(cardId);
      sfx('select');
      renderMatch();
      focusCardById(cardId);
      return;
    }
    if (match.table.length >= 6) {
      showToast('На столе уже 6 атакующих карт.', 'error');
      return;
    }
    const selected = selectedCardsInHand();
    if (selected.length) {
      if (card.rank !== selected[0].rank) {
        showToast('Атаковать можно только картами одного достоинства.', 'error');
        return;
      }
    } else if (match.table.length) {
      if (!tableRanks().has(card.rank)) {
        showToast('Подкидывать можно только карты достоинств, которые уже на столе.', 'error');
        return;
      }
    }
    if (match.table.length + match.selected.size >= 6) {
      showToast('На столе максимум 6 атакующих карт.', 'error');
      return;
    }
    match.selected.add(cardId);
    sfx('select');
    renderMatch();
    focusCardById(cardId);
    return;
  }

  if (match.phase === 'playerDefending') {
    tryDefend(card);
  }
}

function onAttackClick(attackId) {
  if (!match || match.busy || match.phase !== 'playerDefending') return;
  const entry = match.table.find(t => t.id === attackId);
  if (!entry || entry.defense) return;
  match.targetId = attackId;
  sfx('select');
  renderMatch();
  focusAttackById(attackId);
}

function playerAttack() {
  if (!match || match.busy || (match.phase !== 'playerAttack' && match.phase !== 'playerThrowIn')) return;
  const cards = selectedCardsInHand();
  if (!cards.length) return;
  if (match.table.length + cards.length > 6) {
    showToast('На столе максимум 6 атакующих карт.', 'error');
    return;
  }
  if (cards.some(c => c.rank !== cards[0].rank)) {
    showToast('Нужны карты одного достоинства.', 'error');
    return;
  }
  if (match.table.length && !cards.every(c => tableRanks().has(c.rank))) {
    showToast('Можно подкидывать только карты достоинств со стола.', 'error');
    return;
  }

  match.busy = true;
  match.phase = 'aiDefending';
  match.bout.playerVolleys++;
  match.bout.attackCount += cards.length;

  for (const card of cards) {
    removeCard(match.playerHand, card.id);
    match.table.push({ id: nextTableId(), attack: card, defense: null, attacker: 'player' });
    if (card.rank === 6 && hasArtifact('six_coin')) addCoins(1, { float: false });
  }
  match.selected.clear();
  match.targetId = null;
  sortHand(match.playerHand);
  sfx('card');
  logLine('Вы ходите: ' + cards.map(cardLabel).join(' ') + '.', 'good');
  renderMatch();
  setTimeout(() => aiRespondToAttack(), 420);
}

function tryDefend(card) {
  if (!match || match.busy || match.phase !== 'playerDefending') return;
  const target = getTargetAttack();
  if (!target) return;
  if (!beats(card, target.attack, 'player')) {
    showToast('Эта карта не бьёт ' + cardLabel(target.attack) + '.', 'error');
    sfx('error');
    return;
  }
  removeCard(match.playerHand, card.id);
  target.defense = card;
  match.bout.playerDefenses++;
  match.stats.defenses++;

  const armorGain = 1 + (hasArtifact('mother_in_law') ? 1 : 0);
  match.armor = Math.min(12, match.armor + armorGain);
  let coins = 1;
  if (card.rank === 6 && hasArtifact('six_coin')) coins++;
  addCoins(coins, { float: false });

  if (hasArtifact('rage')) {
    match.defenseStreak++;
    if (match.defenseStreak % 3 === 0) {
      match.rageBonus += 2;
      logLine('Кураж: +2 к следующему урону.', 'gold');
      floatText('Кураж +2', 'buff', dom.handHeader);
    }
  }

  logLine('Вы бьёте ' + cardLabel(target.attack) + ' → ' + cardLabel(card) + '. +' + armorGain + ' брони, +' + coins + ' ◉.', 'good');
  sfx('defend');
  match.targetId = match.table.find(t => !t.defense)?.id || null;
  renderMatch();

  if (!match.table.some(t => !t.defense)) {
    match.busy = true;
    setTimeout(() => afterPlayerDefendsAll(), 420);
  } else {
    focusDefenseFallback();
  }
}

async function playerTake() {
  if (!match || match.busy || match.phase !== 'playerDefending' || match.ended) return;
  match.busy = true;
  match.phase = 'resolving';
  const take = takePreview();
  const attacks = take.attacks;
  const { raw, bossBonus, absorbed, dmg } = take;
  match.armor -= absorbed;
  breakBito('вы забрали карты');
  run.hp -= dmg;
  match.stats.damageTaken += dmg;
  match.stats.takes++;

  const bits = [raw + ' урона'];
  if (take.capped) bits.push('предел ' + take.cap);
  if (bossBonus) bits.push((match.opponent.passive === 'heartLaw' ? 'червы +' : 'бубны +') + bossBonus);
  if (absorbed) bits.push('броня −' + absorbed);
  logLine('Вы забираете ' + attacks.length + ' ' + cardsAccusative(attacks.length) + ': ' + bits.join(', ') + '. HP −' + dmg + '.', 'bad');

  if (dmg > 0) {
    floatText('−' + dmg, 'damage', dom.handHeader);
    shakeScreen();
    sfx('damage');
  } else {
    logLine('Броня выдержала удар.', 'good');
  }

  for (const entry of match.table) {
    match.playerHand.push(entry.attack);
    if (entry.defense) match.playerHand.push(entry.defense);
  }
  match.table = [];
  resetBout();
  sortHand(match.playerHand);

  if (hasArtifact('moonshine') && !match.moonshineUsed) {
    match.moonshineUsed = true;
    const healed = healPlayer(6);
    if (healed > 0) {
      logLine('Самогон: +' + healed + ' HP. Жить можно.', 'good');
      sfx('heal');
    }
  }

  renderMatch();
  await sleep(820);
  if (!match || match.ended) return;
  if (run.hp <= 0) {
    endMatch(false);
    return;
  }

  if (hasArtifact('blood')) {
    match.opponent.hp -= 2;
    match.stats.damageDealt += 2;
    logLine('Кровная месть: соперник получает 2 урона.', 'gold');
    floatText('−2', 'damage', dom.opponentPanel);
    renderMatch();
    await sleep(350);
    const death = resolveOpponentDeath();
    if (death === 'ended') return;
    if (death === 'cheat') await sleep(550);
  }

  refillHands();
  if (checkDealWin()) return;
  startAIAttack();
}

function playerPass() {
  if (!match || match.busy || (match.phase !== 'playerAttack' && match.phase !== 'playerThrowIn')) return;
  if (!match.table.length || match.table.some(t => !t.defense)) return;
  passToAI();
}

async function passToAI() {
  if (!match || match.ended) return;
  match.busy = true;
  match.phase = 'resolving';
  discardTable();
  logLine('Бито. Ход переходит к сопернику.', 'sys');
  awardBito('Соперник отбился, но заход остался за вами.');
  resetBout();
  renderMatch();
  await sleep(420);
  if (!match || match.ended) return;
  refillHands();
  if (checkDealWin()) return;
  if (run.bito >= BITO_MAX) {
    match.jackpotReturn = 'aiAttack';
    if (checkBitoJackpot()) return;
    match.jackpotReturn = null;
  }
  startAIAttack();
}

async function passToPlayer() {
  if (!match || match.ended) return;
  match.busy = true;
  match.phase = 'resolving';
  discardTable();
  logLine('Соперник говорит «Бито». Ход переходит к вам.', 'sys');
  awardBito('Оборона выдержала заход.');
  resetBout();
  renderMatch();
  await sleep(420);
  if (!match || match.ended) return;
  refillHands();
  if (checkDealWin()) return;
  startPlayerAttack();
}

function startPlayerAttack() {
  if (!match || match.ended) return;
  match.phase = 'playerAttack';
  match.busy = false;
  match.selected.clear();
  match.targetId = null;
  renderMatch();
  if (run.bito >= BITO_MAX) {
    match.jackpotReturn = 'player';
    setTimeout(checkBitoJackpot, 420);
  }
}

/* ============================================================
   AI ACTIONS
   ============================================================ */

function chooseAIVolley() {
  const hand = match.aiHand;
  if (!hand.length) return [];
  const groups = {};
  for (const c of hand) {
    if (!groups[c.rank]) groups[c.rank] = [];
    groups[c.rank].push(c);
  }
  const pairRanks = Object.keys(groups).filter(r => groups[r].length >= 2).map(Number);
  const lowest = pool => pool.slice().sort((a, b) => a.rank - b.rank)[0];
  const nonTrumps = hand.filter(c => !isTrump(c));
  const trumps = hand.filter(isTrump);

  if (match.opponent.passive === 'doubleFirst' && match.bout.aiVolleys === 0 && pairRanks.length) {
    const rank = pick(pairRanks);
    return groups[rank].slice(0, 2);
  }

  if (match.opponent.passive === 'diamondLaw') {
    const diamonds = hand.filter(c => c.suit === 2);
    if (diamonds.length && Math.random() < 0.65) {
      const dg = {};
      for (const c of diamonds) {
        if (!dg[c.rank]) dg[c.rank] = [];
        dg[c.rank].push(c);
      }
      const dp = Object.keys(dg).filter(r => dg[r].length >= 2).map(Number);
      if (dp.length && Math.random() < 0.55) {
        const rank = pick(dp);
        return dg[rank].slice(0, 2);
      }
      return [lowest(diamonds)];
    }
  }

  if (match.opponent.passive === 'heartLaw') {
    const hearts = hand.filter(c => c.suit === 1);
    if (hearts.length && Math.random() < 0.65) {
      const hg = {};
      for (const c of hearts) {
        if (!hg[c.rank]) hg[c.rank] = [];
        hg[c.rank].push(c);
      }
      const hp = Object.keys(hg).filter(r => hg[r].length >= 2).map(Number);
      if (hp.length && Math.random() < 0.5) {
        const rank = pick(hp);
        return hg[rank].slice(0, 2);
      }
      return [lowest(hearts)];
    }
  }

  if (match.opponent.passive === 'sharpTrump' && trumps.length && Math.random() < 0.3) {
    return [lowest(trumps)];
  }

  if (pairRanks.length && Math.random() < 0.45) {
    const rank = pick(pairRanks);
    return groups[rank].slice(0, 2);
  }

  const pool = nonTrumps.length ? nonTrumps : hand;
  return [lowest(pool)];
}

async function startAIAttack() {
  if (!match || match.ended) return;
  match.phase = 'aiAttacking';
  match.busy = true;
  match.selected.clear();
  match.targetId = null;
  renderMatch();
  await sleep(450);
  if (!match || match.ended) return;

  if (!match.aiHand.length) {
    refillHands();
    if (!match.aiHand.length) {
      startPlayerAttack();
      return;
    }
  }

  const volley = chooseAIVolley();
  if (!volley.length) {
    startPlayerAttack();
    return;
  }

  for (const card of volley) {
    removeCard(match.aiHand, card.id);
    match.table.push({ id: nextTableId(), attack: card, defense: null, attacker: 'ai' });
    match.bout.attackCount++;
    sfx('card');
    renderMatch();
    await sleep(280);
  }

  match.bout.aiVolleys++;
  match.phase = 'playerDefending';
  match.busy = false;
  match.targetId = match.table.find(t => !t.defense)?.id || null;
  logLine(match.opponent.name + ' ходит: ' + volley.map(cardLabel).join(' ') + '.', 'bad');
  if (match.opponent.taunt && Math.random() < 0.16) logLine('«' + match.opponent.taunt + '»', 'sys');
  renderMatch();
  if (!hasAnyLegalDefense()) showToast('Нечем бить — забирайте карты', 'error');
}

function aiDefenseSort(a, b) {
  const at = isTrump(a) ? 1 : 0;
  const bt = isTrump(b) ? 1 : 0;
  if (at !== bt) return at - bt;
  return effRank(a, 'ai') - effRank(b, 'ai');
}

function shouldAITake(entry, choice) {
  if (match.opponent.hp <= 10) return false;
  if (isTrump(choice) && choice.rank >= 13 && entry.attack.rank <= 8 && Math.random() < 0.15) return true;
  return false;
}

async function aiRespondToAttack() {
  if (!match || match.ended || match.phase !== 'aiDefending') return;
  const targets = match.table.filter(t => !t.defense);
  for (const entry of targets) {
    await sleep(320);
    if (!match || match.ended || match.phase !== 'aiDefending') return;
    const options = match.aiHand.filter(c => beats(c, entry.attack, 'ai')).sort(aiDefenseSort);
    if (!options.length || shouldAITake(entry, options[0])) {
      await aiTakes();
      return;
    }
    const choice = options[0];
    removeCard(match.aiHand, choice.id);
    entry.defense = choice;
    match.bout.aiDefenses++;

    let chip = match.bout.aiDefenses === 1 ? 2 : 1;
    if (hasArtifact('mirror') && !match.bout.mirrorUsed) {
      chip += 1;
      match.bout.mirrorUsed = true;
    }
    match.opponent.hp -= chip;
    match.stats.damageDealt += chip;
    logLine(match.opponent.name + ' бьёт ' + cardLabel(entry.attack) + ' → ' + cardLabel(choice) + '. Давление: −' + chip + ' HP.', '');
    floatText('−' + chip, 'damage', dom.opponentPanel);
    sfx('defend');
    renderMatch();

    const death = resolveOpponentDeath();
    if (death === 'ended') return;
    if (death === 'cheat') await sleep(650);
  }

  if (!match || match.ended) return;

  if (match.opponent.passive === 'heartLaw' && match.opponent.hp < match.opponent.maxHp) {
    const healed = Math.min(3, match.opponent.maxHp - match.opponent.hp);
    match.opponent.hp += healed;
    logLine(match.opponent.name + ' отбилась и восстановила ' + healed + ' HP.', 'bad');
    floatText('+' + healed, 'heal', dom.opponentPanel);
  }

  const canThrowIn = match.table.length < 6 && match.playerHand.some(c => tableRanks().has(c.rank));
  if (!canThrowIn) {
    match.phase = 'resolving';
    match.busy = true;
    match.targetId = null;
    logLine(match.opponent.name + ' ' + opponentVerb('отбился', 'отбилась') + '. Подкидывать нечем — бито.', 'sys');
    renderMatch();
    setTimeout(() => {
      if (match && !match.ended && match.phase === 'resolving') passToAI();
    }, 720);
    return;
  }

  match.phase = 'playerThrowIn';
  match.busy = false;
  match.targetId = null;
  logLine(match.opponent.name + ' ' + opponentVerb('отбился', 'отбилась') + '. Можно подкинуть карту того же достоинства или сказать «Бито».', 'sys');
  renderMatch();
}

async function aiTakes() {
  if (!match || match.ended) return;
  match.phase = 'resolving';
  match.busy = true;
  const attacks = match.table.map(t => t.attack);
  const base = sum(attacks.map(attackPower));
  const mult = computeMultiplier(attacks);
  const flat = computeFlatBonuses(attacks, { preview: false });
  const dmg = Math.round(base * mult) + flat;
  match.opponent.hp -= dmg;
  match.stats.damageDealt += dmg;
  match.rageBonus = 0;
  addCoins(2, { float: false });
  logLine(
    match.opponent.name + ' забирает ' + attacks.length + ' ' + cardsAccusative(attacks.length) + ': ' +
    base + ' × ' + mult.toFixed(2) + (flat ? ' + ' + flat : '') + ' = ' + dmg + ' урона.',
    'gold'
  );
  floatText('−' + dmg, 'damage', dom.opponentPanel);
  shakeScreen();
  sfx('damage');
  awardBito('Атака осталась без ответа.');

  for (const entry of match.table) {
    match.aiHand.push(entry.attack);
    if (entry.defense) match.aiHand.push(entry.defense);
  }
  match.table = [];
  resetBout();
  renderMatch();
  await sleep(850);
  if (!match || match.ended) return;
  const death = resolveOpponentDeath();
  if (death === 'ended') return;
  if (death === 'cheat') await sleep(550);
  refillHands();
  if (checkDealWin()) return;
  startPlayerAttack();
}

async function afterPlayerDefendsAll() {
  if (!match || match.ended || match.phase !== 'playerDefending') return;
  match.busy = true;
  renderMatch();
  await sleep(380);
  if (!match || match.ended) return;

  const ranks = tableRanks();
  const options = match.aiHand.filter(c => ranks.has(c.rank));
  let chance = 0.55;
  if (match.playerHand.length <= 1) chance = 0.78;
  const canThrow = match.table.length < 6 && options.length > 0 && Math.random() < chance;

  if (canThrow) {
    const choice = options.sort((a, b) => {
      const at = isTrump(a) ? 1 : 0;
      const bt = isTrump(b) ? 1 : 0;
      if (at !== bt) return at - bt;
      return a.rank - b.rank;
    })[0];
    removeCard(match.aiHand, choice.id);
    const entry = { id: nextTableId(), attack: choice, defense: null, attacker: 'ai' };
    match.table.push(entry);
    match.bout.attackCount++;
    match.targetId = entry.id;
    match.phase = 'playerDefending';
    match.busy = false;
    logLine(match.opponent.name + ' подкидывает ' + cardLabel(choice) + '.', 'bad');
    sfx('card');
    renderMatch();
    if (!hasAnyLegalDefense()) showToast('Нечем бить — забирайте карты', 'error');
    return;
  }

  passToPlayer();
}

/* ============================================================
   BOUT / DEAL / MATCH RESOLUTION
   ============================================================ */

function checkDealWin() {
  if (!match || match.ended) return false;
  if (match.deck.length > 0) return false;
  const playerEmpty = match.playerHand.length === 0;
  const aiEmpty = match.aiHand.length === 0;
  if (!playerEmpty && !aiEmpty) return false;

  if (playerEmpty && aiEmpty) {
    logLine('Оба без карт. Новая раздача.', 'sys');
    scheduleNewDeal(800);
    return true;
  }

  if (playerEmpty && !aiEmpty) {
    const dmg = 8;
    match.opponent.hp -= dmg;
    match.stats.damageDealt += dmg;
    logLine('Вы оставили соперника в дураках! −' + dmg + ' HP.', 'gold');
    floatText('−' + dmg, 'damage', dom.opponentPanel);
    shakeScreen();
    sfx('damage');
    renderMatch();
    const death = resolveOpponentDeath();
    if (death === 'cheat') {
      scheduleNewDeal(1100);
    } else if (death !== 'ended') {
      scheduleNewDeal(900);
    }
    return true;
  }

  const dmg = 8;
  run.hp -= dmg;
  match.stats.damageTaken += dmg;
  logLine(match.opponent.name + ' ' + opponentVerb('оставил', 'оставила') + ' вас в дураках! HP −' + dmg + '.', 'bad');
  floatText('−' + dmg, 'damage', dom.handHeader);
  shakeScreen();
  sfx('damage');
  renderMatch();
  if (run.hp <= 0) {
    setTimeout(() => endMatch(false), 500);
  } else {
    scheduleNewDeal(900);
  }
  return true;
}

function scheduleNewDeal(delay) {
  if (!match || match.ended) return;
  match.busy = true;
  match.phase = 'resolving';
  renderMatch();
  setTimeout(() => beginNewDeal(), delay);
}

async function beginNewDeal() {
  if (!match || match.ended) return;
  match.busy = true;
  match.phase = 'resolving';
  const all = [];
  all.push(...match.playerHand, ...match.aiHand);
  for (const entry of match.table) {
    all.push(entry.attack);
    if (entry.defense) all.push(entry.defense);
  }
  all.push(...match.discard, ...match.deck);
  const unique = [];
  const seen = new Set();
  for (const card of all) {
    if (!seen.has(card.id)) {
      seen.add(card.id);
      unique.push(card);
    }
  }
  shuffle(unique);
  match.deck = unique;
  match.playerHand = [];
  match.aiHand = [];
  match.table = [];
  match.discard = [];
  match.trump = rnd(4);
  match.trumpIndicator = makeCard(match.trump, pick(RANKS));
  match.dealNo++;
  match.bout = freshBout();
  match.selected.clear();
  match.targetId = null;
  dealOpening();
  logLine('Новая раздача. Козырь: ' + SUITS[match.trump].sym + ' ' + SUITS[match.trump].name + '.', 'sys');
  renderMatch();
  await sleep(850);
  if (!match || match.ended) return;
  startPlayerAttack();
}

function healPlayer(amount) {
  if (!run) return 0;
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + amount);
  const healed = run.hp - before;
  if (healed > 0) {
    floatText('+' + healed, 'heal', dom.hudHp);
    updateHud();
  }
  return healed;
}

function resolveOpponentDeath() {
  if (!match || match.ended || match.opponent.hp > 0) return false;
  const o = match.opponent;
  if (o.boss && o.passive === 'sharpTrump' && !o.cheatUsed) {
    o.cheatUsed = true;
    o.hp = 1;
    logLine(o.name + ' достаёт туза из рукава: «Не так быстро!» 1 HP.', 'bad');
    floatText('Туз в рукаве!', 'buff', dom.opponentPanel);
    sfx('card');
    renderMatch();
    return 'cheat';
  }
  endMatch(true);
  return 'ended';
}

function endMatch(win) {
  if (!match || match.ended) return;
  match.ended = true;
  match.phase = 'over';
  match.busy = true;
  const reward = 8 + run.stage * 2;

  run.stats.damageDealt += match.stats.damageDealt;
  run.stats.damageTaken += match.stats.damageTaken;
  run.stats.defenses += match.stats.defenses;
  run.stats.takes += match.stats.takes;

  if (win) {
    run.wins++;
    addCoins(reward);
    if (hasArtifact('heal_win')) {
      const healed = healPlayer(5);
      if (healed > 0) logLine('Победная чарка: +' + healed + ' HP.', 'good');
    }
    logLine('Стол пройден. ' + match.opponent.name + ' ' + opponentVerb('остался', 'осталась') + ' в дураках. +' + reward + ' ◉.', 'gold');
    if (run.stage >= OPPONENTS.length - 1) {
      clearSave();
      awardRunTokens(run);
    } else {
      persistRun('result', run.stage);
    }
    sfx('win');
    renderMatch();
    setTimeout(() => {
      if (!match) return;
      if (run.stage >= OPPONENTS.length - 1) showEndScreen(true);
      else openMatchResult(reward);
    }, 750);
  } else {
    clearSave();
    awardRunTokens(run);
    logLine('Вы проиграли. ' + match.opponent.name + ' ' + opponentVerb('оставил', 'оставила') + ' вас в дураках.', 'bad');
    sfx('lose');
    renderMatch();
    setTimeout(() => showEndScreen(false), 850);
  }
}

function shakeScreen() {
  if (motionReduced()) return;
  const app = $('#app');
  app.classList.remove('shake');
  void app.offsetWidth;
  app.classList.add('shake');
  setTimeout(() => app.classList.remove('shake'), 360);
}

function floatText(text, cls, anchor) {
  if (motionReduced() || !dom.floaters) return;
  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  if (anchor && anchor.getBoundingClientRect) {
    const rect = anchor.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  }
  x = clamp(x, 40, window.innerWidth - 40);
  y = clamp(y, 50, window.innerHeight - 40);
  const el = document.createElement('div');
  el.className = 'floater ' + (cls || '');
  el.textContent = text;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  dom.floaters.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}

function showToast(text, type = '') {
  dom.toast.textContent = text;
  dom.toast.className = 'toast show ' + type;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    dom.toast.classList.remove('show');
  }, 2200);
}

/* ============================================================
   INTERLUDES
   ============================================================ */

function createShellGame() {
  return {
    type: 'shell', round: 0, rounds: 3, wins: 0,
    phase: 'idle', busy: true, cards: [], target: 0, picked: null,
    done: false, note: '', token: 0,
  };
}

function createBlackjackGame() {
  const deck = shuffle(makeFullDeck());
  return {
    type: 'blackjack', deck, hand: [deck.pop(), deck.pop()],
    phase: 'player', busy: false, done: false, note: '', token: 0,
  };
}

function bjValue(cards) {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    if (card.rank === 14) { total += 11; aces++; }
    else if (card.rank >= 11) total += 10;
    else total += card.rank;
  }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return total;
}

function openInterlude() {
  if (!run) return;
  if (!INTERLUDE_AFTER.has(run.stage)) { openShop(); return; }
  const type = run.stage === 0 ? 'shell' : run.stage === 2 ? 'blackjack' : pick(['shell', 'blackjack']);
  match = null;
  interlude = type === 'shell' ? createShellGame() : createBlackjackGame();
  closeModal();
  showScreen('interlude');
  renderInterlude();
  if (type === 'shell') startShellRound();
}

function resumeInterlude(save) {
  if (!run) return;
  if (!INTERLUDE_AFTER.has(run.stage)) { openShop(); return; }
  const g = restoreInterlude(save && save.interlude);
  if (!g) { openInterlude(); return; }
  match = null;
  interlude = g;
  closeModal();
  showScreen('interlude');
  if (g.type === 'shell') {
    if (g.done) { g.busy = false; renderInterlude(); return; }
    if (g.phase === 'pick') { g.busy = false; renderInterlude(); return; }
    if (g.phase === 'peek') {
      // Show the saved peek once more, then go straight to the pick. Re-running
      // startShellRound would reroll the layout and enable save-scumming.
      g.round = Math.max(1, g.round);
      g.busy = true;
      g.note = 'Запомните, где лежит туз.';
      renderInterlude();
      const token = ++g.token;
      setTimeout(() => {
        if (interlude !== g || g.token !== token || g.done) return;
        g.phase = 'pick';
        g.busy = false;
        g.note = 'Где туз?';
        renderInterlude();
      }, motionReduced() ? 800 : 1050);
      return;
    }
    if (g.phase === 'shuffling') {
      // Don't replay the shuffle on resume: it would reroll the layout and let
      // players save-scum the shell game. Continue from the saved positions.
      g.round = Math.max(1, g.round);
      g.phase = 'pick';
      g.busy = false;
      g.picked = null;
      g.note = 'Где туз?';
      renderInterlude();
      return;
    }
    if (g.phase === 'reveal') {
      g.busy = true;
      renderInterlude();
      const token = ++g.token;
      setTimeout(() => {
        if (interlude !== g || g.token !== token || g.done) return;
        if (g.round < g.rounds) startShellRound();
        else finishShell();
      }, 1250);
      return;
    }
    startShellRound({ resume: g.round >= 1 });
    return;
  }
  g.busy = false;
  renderInterlude();
}

function animateShellSwap(a, b) {
  if (motionReduced()) return Promise.resolve();
  const slots = $$('.shell-slot', dom.interludeStage);
  const slotA = slots[a];
  const slotB = slots[b];
  if (!slotA || !slotB) return Promise.resolve();
  const aRect = slotA.getBoundingClientRect();
  const bRect = slotB.getBoundingClientRect();
  const dx = bRect.left - aRect.left;
  slotA.style.zIndex = '4';
  slotB.style.zIndex = '3';
  const animA = slotA.animate(
    [{ transform: 'translateX(0)' }, { transform: 'translateX(' + dx + 'px)' }],
    { duration: 430, easing: 'steps(6, end)' }
  );
  const animB = slotB.animate(
    [{ transform: 'translateX(0)' }, { transform: 'translateX(' + (-dx) + 'px)' }],
    { duration: 430, easing: 'steps(6, end)' }
  );
  return Promise.all([animA.finished, animB.finished]).catch(() => {});
}

function commitShellSwap(a, b) {
  const g = interlude;
  if (!g) return;
  const slots = $$('.shell-slot', dom.interludeStage);
  const slotA = slots[a];
  const slotB = slots[b];
  if (slotA && slotB) {
    const parent = slotA.parentNode;
    const order = [...parent.children];
    const ia = order.indexOf(slotA);
    const ib = order.indexOf(slotB);
    [order[ia], order[ib]] = [order[ib], order[ia]];
    order.forEach(el => parent.appendChild(el));
    slots.forEach(el => el.getAnimations().forEach(anim => anim.cancel()));
  }
  [g.cards[a], g.cards[b]] = [g.cards[b], g.cards[a]];
  if (g.target === a) g.target = b;
  else if (g.target === b) g.target = a;
}

async function startShellRound(options = {}) {
  const g = interlude;
  if (!g || g.type !== 'shell' || g.done) return;
  if (!options.resume) g.round++;
  if (g.round < 1) g.round = 1;
  g.phase = 'peek';
  g.busy = true;
  g.picked = null;
  g.note = 'Запомните, где лежит туз.';
  g.target = rnd(3);
  g.cards = [0, 1, 2].map(() => makeCard(rnd(4), pick(RANKS.filter(r => r < 14))));
  g.cards[g.target] = makeCard(rnd(4), 14);
  const token = ++g.token;
  renderInterlude();
  sfx('card');

  await sleep(motionReduced() ? 800 : 1050);
  if (interlude !== g || g.token !== token || g.done) return;
  g.phase = 'shuffling';
  g.busy = true;
  g.note = 'Шулер тасует. Следите за тузом.';
  renderInterlude();
  sfx('card');

  const pairs = [[0, 1], [1, 2], [0, 2]];
  for (let i = 0; i < 3; i++) {
    if (interlude !== g || g.token !== token || g.done) return;
    let pair;
    let guard = 0;
    do {
      pair = pick(pairs);
      guard++;
    } while (guard < 8 && i > 0 && pair[0] === g.lastSwap?.[0] && pair[1] === g.lastSwap?.[1]);
    g.lastSwap = pair.slice();
    animateShellSwap(pair[0], pair[1]);
    sfx('card');
    await sleep(motionReduced() ? 180 : 470);
    if (interlude !== g || g.token !== token || g.done) return;
    commitShellSwap(pair[0], pair[1]);
    renderInterlude();
    await sleep(motionReduced() ? 30 : 90);
  }

  if (interlude !== g || g.token !== token || g.done) return;
  g.phase = 'pick';
  g.busy = false;
  g.note = 'Где туз?';
  renderInterlude();
}

function pickShell(index) {
  const g = interlude;
  if (!g || g.type !== 'shell' || g.phase !== 'pick' || g.busy) return;
  g.picked = index;
  g.phase = 'reveal';
  g.busy = true;
  const hit = index === g.target;
  if (hit) {
    g.wins++;
    addCoins(4);
    g.note = 'Туз! +4 ◉.';
    sfx('coin');
  } else {
    g.note = 'Мимо. Туз был в другом месте.';
    sfx('error');
  }
  renderInterlude();
  const token = ++g.token;
  setTimeout(() => {
    if (interlude !== g || g.token !== token) return;
    if (g.round < g.rounds) startShellRound();
    else finishShell();
  }, 1250);
}

function finishShell() {
  const g = interlude;
  if (!g || g.type !== 'shell') return;
  g.done = true;
  g.phase = 'done';
  g.busy = false;
  if (g.wins === g.rounds) {
    addCoins(3);
    awardBito('Напёрстки без промаха.');
    g.note = 'Идеально! +3 ◉ и фишка БИТО.';
  } else if (g.wins > 0) {
    g.note = 'Угадано ' + g.wins + ' из ' + g.rounds + '. Неплохо.';
  } else {
    g.note = 'Ни одного попадания. Шулер доволен.';
  }
  renderInterlude();
  sfx(g.wins === g.rounds ? 'win' : 'card');
}

function blackjackHit() {
  const g = interlude;
  if (!g || g.type !== 'blackjack' || g.done) return;
  g.hand.push(g.deck.pop());
  const total = bjValue(g.hand);
  if (total > 21) finishBlackjack('bust');
  else if (total === 21) finishBlackjack('21');
  else {
    g.note = 'Ещё карту или хватит?';
    renderInterlude();
    sfx('card');
  }
}

function blackjackStand() {
  const g = interlude;
  if (!g || g.type !== 'blackjack' || g.done) return;
  finishBlackjack('stand');
}

function finishBlackjack(reason) {
  const g = interlude;
  if (!g || g.type !== 'blackjack') return;
  g.done = true;
  g.phase = 'done';
  const total = bjValue(g.hand);
  let coins = 0;
  if (reason === 'bust') {
    g.note = 'Перебор: ' + total + '. Ставка сгорела.';
    sfx('error');
  } else if (total === 21) {
    coins = 8;
    g.note = 'Очко! +8 ◉ и фишка БИТО.';
    awardBito('Очко в переулке.');
    sfx('win');
  } else if (total >= 19) {
    coins = 5;
    g.note = 'Близко к очку: +5 ◉.';
    sfx('coin');
  } else if (total >= 17) {
    coins = 2;
    g.note = 'Неплохо: +2 ◉.';
    sfx('coin');
  } else {
    coins = 1;
    g.note = 'Маловато: +1 ◉ за старание.';
    sfx('card');
  }
  if (coins) addCoins(coins);
  renderInterlude();
}

function renderInterlude() {
  if (!run || !interlude) return;
  updateHud();
  const g = interlude;
  const isShell = g.type === 'shell';
  dom.interludeTitle.textContent = isShell ? 'Напёрстки' : 'Очко';
  dom.interludeSubtitle.textContent = isShell
    ? 'Три карты. Один туз. Три раунда. Шулер уже тасует.'
    : 'Наберите ближе к 21, но не больше. Одна рука, одна ставка.';
  dom.interludeCoins.textContent = run.coins;
  dom.interludeBito.textContent = run.bito + ' / ' + BITO_MAX;
  dom.interludeTable.dataset.game = g.type;
  dom.interludeNote.textContent = g.note || '';

  if (isShell) {
    const showFace = (i) => g.phase === 'reveal' || g.phase === 'done' || (g.phase === 'peek' && i === g.target);
    const canPick = g.phase === 'pick' && !g.busy;
    dom.interludeStage.innerHTML =
      '<div class="shell-board">' +
        '<div class="shell-rounds">Раунд <b>' + Math.min(g.round, g.rounds) + '</b> / ' + g.rounds + ' · попаданий: <b>' + g.wins + '</b></div>' +
        '<div class="shell-row">' +
          g.cards.map((card, i) => {
            const face = showFace(i);
            const reveal = g.phase === 'reveal' || g.phase === 'done';
            const isTarget = reveal && i === g.target;
            const isPicked = reveal && i === g.picked;
            return '<button class="shell-slot' + (canPick ? ' pickable' : '') + (isTarget ? ' target' : '') + (isPicked ? ' picked' : '') + '"' +
              (canPick ? ' data-shell-pick="' + i + '"' : '') + ' aria-label="Карта ' + (i + 1) + '">' +
              (face ? cardHTML(card, { showBonus: false }) : '<div class="card card-back"></div>') +
              '<span class="shell-label">' + (i + 1) + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +
        '<div class="shell-tip">' + (g.phase === 'peek' ? 'Туз подсвечен. Запомните его место.' : g.phase === 'shuffling' ? 'Следите за тузом…' : g.done ? 'Раунд окончен.' : 'Выберите карту.') + '</div>' +
      '</div>';
    dom.interludeActions.innerHTML =
      '<div class="interlude-score"><span>Монеты</span><b>' + run.coins + ' ◉</b></div>' +
      '<div class="interlude-score"><span>БИТО</span><b>' + run.bito + ' / ' + BITO_MAX + '</b></div>';
  } else {
    const total = bjValue(g.hand);
    dom.interludeStage.innerHTML =
      '<div class="bj-board">' +
        '<div class="bj-head"><span>Ваша рука</span><b class="' + (total > 21 ? 'bust' : total === 21 ? 'perfect' : '') + '">' + total + '</b></div>' +
        '<div class="bj-hand">' + g.hand.map(card => cardHTML(card, { showBonus: false })).join('') + '</div>' +
        '<div class="bj-tip">' + (g.done ? 'Рука сыграна.' : total > 21 ? 'Перебор.' : total === 21 ? 'Очко!' : 'Ещё карту или хватит?') + '</div>' +
      '</div>';
    dom.interludeActions.innerHTML = g.done
      ? '<div class="interlude-score"><span>Итог</span><b>' + total + '</b></div>'
      : '<div class="action-buttons"><button class="btn btn-primary" id="interludeHit">Ещё карту</button>' +
        '<button class="btn btn-ghost" id="interludeStand">Хватит</button></div>';
  }

  dom.interludeSkip.hidden = g.done;
  dom.interludeNext.hidden = !g.done;
  persistRun('interlude', run.stage, { interlude: serializeInterlude() });
}

function skipInterlude() {
  interlude = null;
  openShop();
}

/* ============================================================
   SHOP
   ============================================================ */

function openShop(restoredShop) {
  if (!run) return;
  closeModal();
  shop = restoredShop || generateShop();
  showScreen('shop');
  renderShop();
}

function generateShop() {
  const unowned = shuffle(availableArtifacts().filter(a => !run.artifacts.includes(a.id)));
  const artifacts = unowned.slice(0, 3).map(a => ({ ...a, sold: false }));
  return {
    artifacts,
    services: generateServices(),
    rerolls: 0,
  };
}

function generateServices() {
  const candidates = [];
  if (run.hp < run.maxHp) {
    candidates.push({ id: 'heal', kind: 'heal', name: 'Самогон и закуска', icon: '🍶', desc: 'Восстановить 8 HP.', price: 4 });
  }
  candidates.push({ id: 'maxhp', kind: 'maxhp', name: 'Крепкий сон', icon: '🛏️', desc: '+5 к максимуму HP и восстановить 5.', price: 6 });
  if (run.handSize < 8) {
    candidates.push({ id: 'hand', kind: 'hand', name: 'Широкая ладонь', icon: '🖐️', desc: '+1 карта в руке (максимум 8).', price: 8 });
  }
  for (let suit = 0; suit < 4; suit++) {
    if (run.upgrades.suitBonus[suit] < 3) {
      candidates.push({
        id: 'sharpen_' + suit,
        kind: 'sharpen',
        suit,
        name: 'Заточка: ' + SUITS[suit].name,
        icon: SUITS[suit].sym,
        desc: '+1 к урону ваших карт масти ' + SUITS[suit].name + '.',
        price: 5,
      });
    }
  }
  if (run.upgrades.trumpBonus < 3) {
    candidates.push({ id: 'trump_lacquer', kind: 'trump_lacquer', name: 'Козырный лак', icon: '♛', desc: '+1 к урону вашими козырями.', price: 5 });
  }
  if (run.deck.some(c => c.rank === 6) && run.deck.length > 20) {
    candidates.push({ id: 'remove_sixes', kind: 'remove_sixes', name: 'Чистка колоды', icon: '✂️', desc: 'Убрать все шестёрки из колоды.', price: 3 });
  }
  if (run.deck.length < 40) {
    candidates.push({ id: 'add_ace', kind: 'add_ace', name: 'Туз в рукав', icon: '🂡', desc: 'Добавить случайного туза в колоду.', price: 5 });
  }

  const shuffled = shuffle(candidates.slice());
  const picked = shuffled.slice(0, 3);
  const hasRecovery = picked.some(s => s.kind === 'heal' || s.kind === 'maxhp');
  if (!hasRecovery && run.hp < run.maxHp * 0.55) {
    const recovery = candidates.find(s => s.kind === 'heal') || candidates.find(s => s.kind === 'maxhp');
    if (recovery && !picked.includes(recovery)) {
      if (picked.length >= 3) picked[picked.length - 1] = recovery;
      else picked.push(recovery);
    }
  }
  return picked.map(s => ({ ...s, sold: false }));
}

function renderShop() {
  if (!run || !shop) return;
  persistRun('shop', run.stage, { shop: serializeShop() });
  updateHud();
  dom.shopCoins.textContent = run.coins;
  const next = OPPONENTS[run.stage + 1];
  dom.shopSubtitle.textContent =
    'Стол ' + (run.stage + 1) + ' из ' + OPPONENTS.length + ' пройден. ' +
    'В лавке пахнет чифиром и краплёными картами. У вас ' + run.coins + ' ' + coinsWord(run.coins) + '.';

  if (!shop.artifacts.length) {
    dom.shopArtifacts.innerHTML = '<div class="inv-empty">Все артефакты уже у вас. Неплохо для дурака.</div>';
  } else {
    dom.shopArtifacts.innerHTML = shop.artifacts.map((a, i) => {
      const full = run.artifacts.length >= MAX_ARTIFACTS;
      const poor = run.coins < a.price;
      const disabled = a.sold || full || poor;
      const label = a.sold ? 'Куплено' : full ? 'Нет места' : poor ? 'Дорого' : 'Купить';
      const rarityClass = a.rarity === 'rare' ? ' rare' : a.rarity === 'epic' ? ' epic' : '';
      const rarityLabel = a.rarity === 'rare' ? 'редкий' : a.rarity === 'epic' ? 'эпический' : 'обычный';
      return '<div class="shop-item' + rarityClass + (a.sold ? ' sold' : '') + '">' +
        '<div class="shop-item-top"><div class="shop-icon">' + a.icon + '</div>' +
          '<div><h4>' + escapeHtml(a.name) + '</h4><div class="rarity">' + rarityLabel + '</div></div></div>' +
        '<p>' + escapeHtml(a.desc) + '</p>' +
        '<div class="shop-buy"><span class="shop-price">' + a.price + ' ◉</span>' +
          '<button class="btn btn-ghost" data-buy-artifact="' + i + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button></div>' +
      '</div>';
    }).join('');
  }

  dom.shopServices.innerHTML = shop.services.map((s, i) => {
    const poor = run.coins < s.price;
    const disabled = s.sold || poor;
    const label = s.sold ? 'Куплено' : poor ? 'Дорого' : 'Взять';
    return '<div class="shop-item' + (s.sold ? ' sold' : '') + '">' +
      '<div class="shop-item-top"><div class="shop-icon">' + s.icon + '</div>' +
        '<div><h4>' + escapeHtml(s.name) + '</h4><div class="rarity">услуга</div></div></div>' +
      '<p>' + escapeHtml(s.desc) + '</p>' +
      '<div class="shop-buy"><span class="shop-price">' + s.price + ' ◉</span>' +
        '<button class="btn btn-ghost" data-buy-service="' + i + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button></div>' +
    '</div>';
  }).join('');

  if (!run.artifacts.length) {
    dom.shopInventory.innerHTML = '<div class="inv-empty">Инвентарь пуст. Самое время это исправить.</div>';
  } else {
    dom.shopInventory.innerHTML = run.artifacts.map(id => {
      const a = ARTIFACT_MAP[id];
      if (!a) return '';
      return '<div class="inv-chip" title="' + escapeHtml(a.desc) + '">' +
        '<span class="ico">' + a.icon + '</span><b>' + escapeHtml(a.name) + '</b>' +
        '<button class="inv-sell" data-sell-artifact="' + a.id + '">+2 ◉</button>' +
      '</div>';
    }).join('');
  }

  dom.shopNext.innerHTML = next
    ? 'Следующий стол: <b>' + escapeHtml(next.name) + '</b> — ' + escapeHtml(next.title) + '.<br>' + escapeHtml(next.passiveName) + ': ' + escapeHtml(next.passiveDesc)
    : 'Впереди только Король. И его бубны.';
  const rerollCost = 2 + (shop.rerolls || 0);
  dom.rerollBtn.disabled = run.coins < rerollCost;
  dom.rerollBtn.textContent = 'Реролл · ' + rerollCost + ' ◉';
  dom.nextStageBtn.textContent = next ? 'К следующему столу →' : 'К финалу →';
}

function buyArtifact(index) {
  if (!shop || !run) return;
  const offer = shop.artifacts[index];
  if (!offer || offer.sold) return;
  if (run.artifacts.length >= MAX_ARTIFACTS) {
    showToast('Все 6 слотов заняты. Продайте что-нибудь.', 'error');
    return;
  }
  if (run.coins < offer.price) {
    showToast('Не хватает монет.', 'error');
    sfx('error');
    return;
  }
  run.coins -= offer.price;
  run.artifacts.push(offer.id);
  offer.sold = true;
  sfx('coin');
  showToast('Куплено: ' + offer.name, 'good');
  renderShop();
}

function buyService(index) {
  if (!shop || !run) return;
  const offer = shop.services[index];
  if (!offer || offer.sold) return;
  if (run.coins < offer.price) {
    showToast('Не хватает монет.', 'error');
    sfx('error');
    return;
  }
  run.coins -= offer.price;
  offer.sold = true;

  if (offer.kind === 'heal') {
    const healed = healPlayer(8);
    showToast('Восстановлено ' + healed + ' HP.', 'good');
  } else if (offer.kind === 'maxhp') {
    run.maxHp += 5;
    const healed = healPlayer(5);
    showToast('Максимум HP +5. Восстановлено ' + healed + '.', 'good');
  } else if (offer.kind === 'hand') {
    run.handSize = Math.min(8, run.handSize + 1);
    showToast('Теперь в руке ' + run.handSize + ' карт.', 'good');
  } else if (offer.kind === 'sharpen') {
    run.upgrades.suitBonus[offer.suit]++;
    showToast('Ваши карты масти ' + SUITS[offer.suit].name + ' заточены.', 'good');
  } else if (offer.kind === 'trump_lacquer') {
    run.upgrades.trumpBonus++;
    showToast('Козыри стали сильнее.', 'good');
  } else if (offer.kind === 'remove_sixes') {
    const before = run.deck.length;
    run.deck = run.deck.filter(c => c.rank !== 6);
    showToast('Из колоды убрано ' + (before - run.deck.length) + ' шестёрок.', 'good');
  } else if (offer.kind === 'add_ace') {
    const suit = rnd(4);
    run.deck.push(makeCard(suit, 14));
    showToast('В колоде появился туз ' + SUITS[suit].sym + '.', 'good');
  }
  sfx('coin');
  renderShop();
}

function sellArtifact(id) {
  if (!run) return;
  const idx = run.artifacts.indexOf(id);
  if (idx < 0) return;
  const artifact = ARTIFACT_MAP[id];
  run.artifacts.splice(idx, 1);
  run.coins += 2;
  run.stats.coinsEarned += 2;
  sfx('coin');
  showToast('Продано: ' + (artifact ? artifact.name : 'артефакт') + '. +2 ◉', 'good');
  renderShop();
}

function rerollShop() {
  if (!run || !shop) return;
  const cost = 2 + (shop.rerolls || 0);
  if (run.coins < cost) {
    showToast('Реролл стоит ' + cost + ' ◉.', 'error');
    sfx('error');
    return;
  }
  run.coins -= cost;
  const rerolls = (shop.rerolls || 0) + 1;
  shop = generateShop();
  shop.rerolls = rerolls;
  sfx('card');
  renderShop();
}

function nextStage() {
  if (!run) return;
  const next = run.stage + 1;
  if (next >= OPPONENTS.length) {
    showEndScreen(true);
    return;
  }
  startMatch(next);
}

/* ============================================================
   MODALS / END SCREEN
   ============================================================ */

const MODAL_FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function focusModalStart() {
  const items = $$(MODAL_FOCUSABLE, dom.modalBox);
  const target = items.find(el => !el.classList.contains('modal-close')) || items[0] || dom.modalBox;
  if (!target || typeof target.focus !== 'function') return;
  try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
}
function openModal(html, opts = {}) {
  const closable = opts.closable !== false;
  const wasOpen = !dom.modalRoot.classList.contains('hidden');
  if (!wasOpen) modalReturnFocus = document.activeElement;
  dom.modalBox.innerHTML =
    (closable ? '<button class="modal-close" data-close-modal aria-label="Закрыть">×</button>' : '') + html;
  dom.modalRoot.classList.remove('hidden');
  dom.modalRoot.setAttribute('aria-hidden', 'false');
  dom.modalRoot.dataset.locked = closable ? '' : '1';
  document.body.style.overflow = 'hidden';
  focusModalStart();
}

function closeModal() {
  const wasOpen = !dom.modalRoot.classList.contains('hidden');
  const returnTo = wasOpen ? modalReturnFocus : null;
  if (wasOpen) modalReturnFocus = null;
  dom.modalRoot.classList.add('hidden');
  dom.modalRoot.setAttribute('aria-hidden', 'true');
  dom.modalRoot.dataset.locked = '';
  dom.modalBox.innerHTML = '';
  document.body.style.overflow = '';
  if (returnTo && document.contains(returnTo) && typeof returnTo.focus === 'function') {
    try { returnTo.focus({ preventScroll: true }); } catch (e) { returnTo.focus(); }
  }
}

function showRules() {
  openModal(
    '<h2>Как играть</h2>' +
    '<p>«БИТО» — это дурак, пересобранный в рогалик. Шесть столов, три босса, переулки с азартными играми и серия БИТО. Одна жизнь, одна колода, один шанс не оказаться дураком.</p>' +
    '<div class="rules-grid">' +
      '<div class="rules-card"><b>Атака</b><span>Выберите одну или несколько карт одного достоинства. Соперник должен отбиться картой старше той же масти или козырем.</span></div>' +
      '<div class="rules-card"><b>Защита</b><span>Бейте карту старшей той же масти или козырем. Не можете — забирайте карты и теряйте HP, но не больше трёх четвертей запаса.</span></div>' +
      '<div class="rules-card"><b>Броня</b><span>Каждая успешная защита даёт 1 броню (до 12). Броня съедает урон, когда вы забираете карты.</span></div>' +
      '<div class="rules-card"><b>Давление</b><span>Первая успешная защита соперника за заход наносит ему 2 урона, каждая следующая — 1. Даже если он отбился, ему больно.</span></div>' +
      '<div class="rules-card"><b>БИТО-серия</b><span>Чистый заход или чистая оборона без взятых карт дают фишку. Каждая фишка усиливает ваши атаки на 5%, а пять фишек открывают джекпот. Взяли карты — серия сгорела.</span></div>' +
      '<div class="rules-card"><b>Переулки</b><span>После 1-го, 3-го и 5-го стола — передышка: напёрстки или очко. Победа приносит монеты и фишку БИТО.</span></div>' +
    '</div>' +
    '<h3>Урон и комбо</h3>' +
    '<ul>' +
      '<li>Когда соперник забирает карты, он получает урон, равный сумме ваших атакующих карт.</li>' +
      '<li>Пара, тройка и козыри усиливают удар. Каждая защита соперника в розыгрыше добавляет +0.25 к множителю.</li>' +
      '<li>Когда вы забираете, теряете половину суммы атак, но не больше трёх четвертей максимума HP. Броня и артефакты могут смягчить удар.</li>' +
    '</ul>' +
    '<h3>Дурак</h3>' +
    '<ul>' +
      '<li>Если колода опустела и у соперника после розыгрыша не осталось карт — он дурак и получает 8 урона. Если у вас — наоборот.</li>' +
      '<li>После этого идёт новая раздача. Здоровье и артефакты сохраняются.</li>' +
    '</ul>' +
    '<h3>Боссы</h3>' +
    '<ul>' +
      '<li><b>Лёха Шулер</b> — краплёные козыри и один туз в рукаве: первый смертельный удар он переживает с 1 HP.</li>' +
      '<li><b>Королева Червей</b> — червы бьют больнее, а после отбитого захода она лечится.</li>' +
      '<li><b>Король Бубей</b> — каждая бубна в его атаке усиливает урон. Финальный экзамен.</li>' +
    '</ul>' +
    '<h3>Лавка</h3>' +
    '<ul>' +
      '<li>После каждого стола открывается лавка. Артефакты дают пассивные бонусы, услуги улучшают колоду и здоровье.</li>' +
      '<li>Заточка масти добавляет +1 к урону ваших карт этой масти. Соперник бонус не получает.</li>' +
      '<li>Монеты дают успешные защиты, карты, забранные соперником, и победы. Артефакты можно продавать.</li>' +
    '</ul>' +
    '<h3>Управление</h3>' +
    '<p>Клик по карте — выбрать или отбить. <b>1–9</b> — выбрать карту, <b>A</b> — атаковать, <b>P</b> — бито, <b>T</b> — взять. <b>Esc</b> — закрыть окно.</p>' +
    '<div class="modal-actions"><button class="btn btn-primary" data-close-modal>Понятно</button></div>',
    { closable: true }
  );
}

function requestNewRun() {
  const save = readSave();
  if (save && currentScreen === 'start') {
    openModal(
      '<h2>Начать новый забег?</h2>' +
      '<p>Сохранённый забег (' + saveScreenLabel(save) + ', ' + save.run.hp + ' HP) будет перезаписан. Артефакты и монеты сгорят.</p>' +
      '<div class="modal-actions">' +
        '<button class="btn btn-ghost" data-close-modal>Отмена</button>' +
        '<button class="btn btn-danger" id="confirmNewRunBtn">Начать заново</button>' +
      '</div>',
      { closable: true }
    );
    return;
  }
  startRun();
}

function continueRun() {
  const save = readSave();
  if (!save) {
    renderMenu();
    return;
  }
  loadMeta();
  const restored = hydrateRun(save);
  if (!restored) {
    clearSave();
    renderMenu();
    showToast('Сохранение повреждено. Начните новый забег.', 'error');
    return;
  }
  initAudio();
  run = restored;
  if (!run.runId) run.runId = generateRunId();
  match = null;
  shop = null;
  interlude = null;
  tableSeq = 0;
  if (save.screen === 'shop') {
    openShop(restoreShop(save.shop));
    return;
  }
  if (save.screen === 'interlude') {
    resumeInterlude(save);
    return;
  }
  if (save.screen === 'result') {
    if (run.stage >= OPPONENTS.length - 1) showEndScreen(true);
    else if (INTERLUDE_AFTER.has(run.stage)) openInterlude();
    else openShop();
    return;
  }
  startMatch(save.stage);
}

function recordRunEnd(win) {
  if (!run || run.recorded) return;
  run.recorded = true;
  const rec = readRecords();
  if (win) rec.wins++;
  rec.bestStage = Math.max(rec.bestStage, Math.min(OPPONENTS.length, run.stage + 1));
  rec.bestDamage = Math.max(rec.bestDamage, run.stats.damageDealt);
  rec.bestCoins = Math.max(rec.bestCoins, run.stats.coinsEarned);
  writeRecords(rec);
}

function exitToMenu() {
  if (run && run.hp > 0) {
    if (currentScreen === 'shop' && shop) {
      persistRun('shop', run.stage, { shop: serializeShop() });
    } else if (currentScreen === 'interlude' && interlude) {
      persistRun('interlude', run.stage, { interlude: serializeInterlude() });
    } else if (match && match.ended && match.phase === 'over') {
      if (run.stage < OPPONENTS.length - 1) persistRun('result', run.stage);
    } else {
      persistRun('match', run.stage);
    }
  }
  goMenu();
}

function openPauseMenu() {
  if (!run || (currentScreen !== 'match' && currentScreen !== 'shop' && currentScreen !== 'interlude')) return;
  const onBreak = currentScreen === 'shop' || currentScreen === 'interlude';
  openModal(
    '<h2>Меню</h2>' +
    '<p>Стол ' + (run.stage + 1) + ' из ' + OPPONENTS.length + '. ' +
      (onBreak
        ? 'Перерыв не вечен. Следующий стол уже ждёт.'
        : 'Забег можно сохранить и вернуться к нему из главного меню. Незаконченный стол начнётся с новой раздачи.') +
    '</p>' +
    '<div class="pause-actions">' +
      '<button class="btn btn-primary" id="pauseResumeBtn">Продолжить</button>' +
      '<button class="btn btn-ghost" id="pauseRulesBtn">Правила</button>' +
      '<button class="btn btn-ghost" id="pauseSettingsBtn">Настройки</button>' +
      '<button class="btn btn-ghost" id="pauseMenuBtn">В главное меню</button>' +
    '</div>',
    { closable: true }
  );
}

function showSettings() {
  const save = readSave();
  const rec = readRecords();
  const canResetSave = currentScreen === 'start';
  openModal(
    '<h2>Настройки</h2>' +
    '<p>Звук, движение и сохранённые данные. Всё хранится только в этом браузере.</p>' +
    '<div class="settings-list">' +
      '<div class="settings-row"><div><b>Звук</b><span>Клики, карты, монеты и победы.</span></div>' +
        '<button class="btn btn-ghost" id="settingsSoundBtn">' + (soundOn ? 'Включён' : 'Выключен') + '</button></div>' +
      '<div class="settings-row"><div><b>Анимации</b><span>Тряска экрана, полёт карт и конфетти. Системная настройка тоже учитывается.</span></div>' +
        '<button class="btn btn-ghost" id="settingsMotionBtn">' + motionLabel() + '</button></div>' +
    '</div>' +
    '<div class="settings-danger">' +
      '<h3>Данные</h3>' +
      '<div class="settings-list">' +
        '<div class="settings-row"><div><b>Сохранённый забег</b><span>' +
          (save
            ? (canResetSave ? saveScreenLabel(save) + ' · ' + save.run.hp + ' HP · ' + save.run.coins + ' ◉' : 'Обновляется автоматически во время забега')
            : 'Нет сохранения') +
        '</span></div><button class="btn btn-ghost" id="resetSaveBtn"' + (save && canResetSave ? '' : ' disabled') + '>Удалить</button></div>' +
        '<div class="settings-row"><div><b>Рекорды</b><span>' + rec.runs + ' ' + plural(rec.runs, 'забег', 'забега', 'забегов') + ' · ' + rec.wins + ' ' + plural(rec.wins, 'победа', 'победы', 'побед') + '</span></div>' +
          '<button class="btn btn-ghost" id="resetRecordsBtn"' + (rec.runs || rec.wins ? '' : ' disabled') + '>Сбросить</button></div>' +
      '</div>' +
    '</div>' +
    '<div class="modal-actions"><button class="btn btn-primary" data-close-modal>Готово</button></div>',
    { closable: true }
  );
}

function showRecords() {
  const rec = readRecords();
  openModal(
    '<h2>Рекорды</h2>' +
    '<p>Лучшие результаты за всё время. Рекорды не зависят от сохранённого забега.</p>' +
    '<div class="result-stats">' +
      '<div class="result-stat"><b>' + (rec.bestStage ? rec.bestStage + ' / ' + OPPONENTS.length : '—') + '</b><span>лучший стол</span></div>' +
      '<div class="result-stat"><b>' + rec.wins + '</b><span>' + plural(rec.wins, 'победа', 'победы', 'побед') + '</span></div>' +
      '<div class="result-stat"><b>' + rec.runs + '</b><span>' + plural(rec.runs, 'забег', 'забега', 'забегов') + '</span></div>' +
      '<div class="result-stat"><b>' + rec.bestDamage + '</b><span>лучший урон</span></div>' +
      '<div class="result-stat"><b>' + rec.bestCoins + ' ◉</b><span>лучшие монеты</span></div>' +
      '<div class="result-stat"><b>' + OPPONENTS.length + '</b><span>столов в забеге</span></div>' +
    '</div>' +
    '<div class="modal-actions"><button class="btn btn-primary" data-close-modal>Закрыть</button></div>',
    { closable: true }
  );
}

function showAbout() {
  openModal(
    '<h2>Об игре</h2>' +
    '<p>«БИТО» — короткий карточный рогалик, собранный из русского дурака и любви к рискованным множителям. Шесть соперников, тридцать шесть карт, пятнадцать артефактов и одна жизнь.</p>' +
    '<div class="about-quote">«Дурак — это не приговор. Это стартовая позиция.»<small>Петрович, пенсионер со стажем</small></div>' +
    '<div class="rules-grid">' +
      '<div class="rules-card"><b>Дурак + рогалик</b><span>Классические атаки, защиты и «бито» превращаются в короткие дуэли на HP.</span></div>' +
      '<div class="rules-card"><b>Стол за столом</b><span>После победы — лавка. Артефакты и улучшения остаются до конца забега.</span></div>' +
      '<div class="rules-card"><b>Без установки</b><span>Ни сборки, ни зависимостей. Открывается прямо в браузере, даже без интернета.</span></div>' +
      '<div class="rules-card"><b>Вдохновение</b><span>Balatro, дурак и немного чифира в лавке Шулера.</span></div>' +
    '</div>' +
    '<div class="modal-actions"><button class="btn btn-primary" data-close-modal>Понятно</button></div>',
    { closable: true }
  );
}

function toggleMotion() {
  reduceMotion = !reduceMotion;
  applyMotionClass();
  savePrefs();
}

function confirmRestart() {
  openModal(
    '<h2>Начать заново?</h2>' +
    '<p>Текущий забег, артефакты и монеты сгорят. Колода перемешается, Петрович снова будет щуриться.</p>' +
    '<div class="modal-actions">' +
      '<button class="btn btn-ghost" id="cancelRestartBtn">Отмена</button>' +
      '<button class="btn btn-danger" id="confirmRestartBtn">Сжечь забег</button>' +
    '</div>',
    { closable: true }
  );
}

function openMatchResult(reward) {
  if (!match) return;
  const o = match.opponent;
  const hasInterlude = INTERLUDE_AFTER.has(run.stage);
  openModal(
    '<h2>' + (o.boss ? 'Босс повержен' : 'Стол пройден') + '</h2>' +
    '<p>' + escapeHtml(o.name) + ' ' + (o.female ? 'осталась' : 'остался') + ' в дураках. ' +
      (hasInterlude ? 'Впереди короткая передышка в переулке — и лавка Шулера.' : 'Самое время заглянуть в лавку Шулера.') + '</p>' +
    '<div class="result-stats">' +
      '<div class="result-stat"><b>' + match.stats.damageDealt + '</b><span>нанесено</span></div>' +
      '<div class="result-stat"><b>' + match.stats.damageTaken + '</b><span>получено</span></div>' +
      '<div class="result-stat"><b>+' + reward + ' ◉</b><span>награда</span></div>' +
    '</div>' +
    '<div class="modal-actions"><button class="btn btn-primary" id="' + (hasInterlude ? 'toInterludeBtn' : 'toShopBtn') + '">' +
      (hasInterlude ? 'В переулок →' : 'В лавку →') +
    '</button></div>',
    { closable: false }
  );
}

function showEndScreen(win) {
  closeModal();
  if (!run) return;
  clearSave();
  recordRunEnd(win);
  showScreen('end');
  dom.endIcon.textContent = win ? '👑' : '🃏';
  dom.endKicker.textContent = win ? 'Забег пройден' : 'Забег окончен';
  dom.endTitle.textContent = win ? 'Вы не дурак' : 'Вас оставили в дураках';
  dom.endText.textContent = win
    ? 'Пять столов, тридцать шесть карт и один Король Бубей. Вы вышли из-за стола с короной.'
    : (match?.opponent?.name || 'Соперник') + ' ' + (match?.opponent?.female ? 'оказалась' : 'оказался') + ' крепче. Колода уже ждёт новую партию.';
  dom.endStats.innerHTML =
    '<div class="end-stat"><b>' + run.wins + ' / ' + OPPONENTS.length + '</b><span>столов</span></div>' +
    '<div class="end-stat"><b>' + run.stats.damageDealt + '</b><span>урона нанесено</span></div>' +
    '<div class="end-stat"><b>' + run.stats.damageTaken + '</b><span>урона получено</span></div>' +
    '<div class="end-stat"><b>' + run.stats.coinsEarned + '</b><span>монет собрано</span></div>';

  if (win) {
    if (motionReduced()) {
      dom.endConfetti.innerHTML = '';
    } else {
      const colors = ['#e8c56a', '#f4ead2', '#6fcf8b', '#c9463d', '#6aa7d8'];
      const pieces = [];
      for (let i = 0; i < 55; i++) {
        const color = pick(colors);
        const left = Math.random() * 100;
        const dur = 2.8 + Math.random() * 2.6;
        const delay = Math.random() * 2.2;
        const size = 5 + Math.random() * 7;
        pieces.push('<i style="left:' + left + '%;background:' + color + ';--dur:' + dur.toFixed(2) + 's;--delay:' + delay.toFixed(2) + 's;width:' + size.toFixed(1) + 'px;height:' + (size * 1.7).toFixed(1) + 'px"></i>');
      }
      dom.endConfetti.innerHTML = pieces.join('');
    }
    sfx('win');
  } else {
    dom.endConfetti.innerHTML = '';
    sfx('lose');
  }
}

function goMenu() {
  closeModal();
  match = null;
  run = null;
  shop = null;
  interlude = null;
  showScreen('start');
  renderMenu();
}

/* ============================================================
   EVENTS / INIT
   ============================================================ */

function toggleSound() {
  soundOn = !soundOn;
  updateSoundButtons();
  savePrefs();
  if (soundOn) {
    initAudio();
    sfx('select');
  }
}

function onKeyDown(e) {
  if (!dom.modalRoot.classList.contains('hidden')) {
    if (e.key === 'Escape' && !dom.modalRoot.dataset.locked) closeModal();
    return;
  }
  if (e.key === 'Escape' && (currentScreen === 'match' || currentScreen === 'shop' || currentScreen === 'interlude')) {
    e.preventDefault();
    openPauseMenu();
    return;
  }
  if (currentScreen !== 'match' || !match || match.busy || match.ended) return;
  const cardEl = e.target && e.target.closest
    ? e.target.closest('[data-card-id], [data-attack-id]')
    : null;
  if (cardEl && (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar')) {
    e.preventDefault();
    if (cardEl.dataset.cardId) onPlayerCardClick(cardEl.dataset.cardId);
    else onAttackClick(cardEl.dataset.attackId);
    return;
  }
  if (/^[1-9]$/.test(e.key)) {
    const idx = Number(e.key) - 1;
    if (match.playerHand[idx]) {
      e.preventDefault();
      onPlayerCardClick(match.playerHand[idx].id);
    }
    return;
  }
  const key = e.key.toLowerCase();
  if (key === 'a' || key === 'ф') {
    e.preventDefault();
    playerAttack();
  } else if (key === 'p' || key === 'з') {
    e.preventDefault();
    playerPass();
  } else if (key === 't' || key === 'е') {
    e.preventDefault();
    playerTake();
  }
}

function bindEvents() {
  $('#startBtn').addEventListener('click', requestNewRun);
  $('#continueBtn').addEventListener('click', continueRun);
  $('#rulesBtnStart').addEventListener('click', showRules);
  $('#developmentBtn').addEventListener('click', showDevelopment);
  $('#settingsBtn').addEventListener('click', showSettings);
  $('#recordsBtn').addEventListener('click', showRecords);
  $('#aboutBtn').addEventListener('click', showAbout);
  $('#menuSoundBtn').addEventListener('click', toggleSound);
  $('#hudMenu').addEventListener('click', openPauseMenu);
  $('#hudRules').addEventListener('click', showRules);
  $('#hudMute').addEventListener('click', toggleSound);
  $('#hudRestart').addEventListener('click', confirmRestart);

  dom.playerHand.addEventListener('click', e => {
    const card = e.target.closest('[data-card-id]');
    if (card) onPlayerCardClick(card.dataset.cardId);
  });

  dom.battlefield.addEventListener('click', e => {
    const attack = e.target.closest('[data-attack-id]');
    if (attack) onAttackClick(attack.dataset.attackId);
  });

  dom.actionBar.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.id === 'attackBtn') playerAttack();
    else if (btn.id === 'passBtn') playerPass();
    else if (btn.id === 'takeBtn') playerTake();
  });

  dom.interludeStage.addEventListener('click', e => {
    const pickBtn = e.target.closest('[data-shell-pick]');
    if (pickBtn) pickShell(Number(pickBtn.dataset.shellPick));
  });
  dom.interludeActions.addEventListener('click', e => {
    if (e.target.closest('#interludeHit')) blackjackHit();
    else if (e.target.closest('#interludeStand')) blackjackStand();
  });
  dom.interludeSkip.addEventListener('click', skipInterlude);
  dom.interludeNext.addEventListener('click', skipInterlude);

  dom.shopArtifacts.addEventListener('click', e => {
    const btn = e.target.closest('[data-buy-artifact]');
    if (btn) buyArtifact(Number(btn.dataset.buyArtifact));
  });
  dom.shopServices.addEventListener('click', e => {
    const btn = e.target.closest('[data-buy-service]');
    if (btn) buyService(Number(btn.dataset.buyService));
  });
  dom.shopInventory.addEventListener('click', e => {
    const btn = e.target.closest('[data-sell-artifact]');
    if (btn) sellArtifact(btn.dataset.sellArtifact);
  });
  dom.rerollBtn.addEventListener('click', rerollShop);
  dom.nextStageBtn.addEventListener('click', nextStage);

  dom.modalRoot.addEventListener('click', e => {
    if (e.target.closest('[data-close-modal]') && !dom.modalRoot.dataset.locked) {
      closeModal();
      return;
    }
    if (e.target.closest('[data-select-character]')) {
      selectMetaCharacter(e.target.closest('[data-select-character]').dataset.selectCharacter);
      return;
    }
    if (e.target.closest('[data-buy-character]')) {
      buyMetaCharacter(e.target.closest('[data-buy-character]').dataset.buyCharacter);
      return;
    }
    if (e.target.closest('[data-buy-artifact]')) {
      buyMetaArtifact(e.target.closest('[data-buy-artifact]').dataset.buyArtifact);
      return;
    }
    if (e.target.closest('#toShopBtn')) {
      closeModal();
      openShop();
      return;
    }
    if (e.target.closest('#toInterludeBtn')) {
      closeModal();
      openInterlude();
      return;
    }
    if (e.target.closest('[data-bito-reward]')) {
      applyBitoReward(e.target.closest('[data-bito-reward]').dataset.bitoReward);
      return;
    }
    if (e.target.closest('#confirmRestartBtn')) {
      closeModal();
      startRun();
      return;
    }
    if (e.target.closest('#cancelRestartBtn')) {
      closeModal();
      return;
    }
    if (e.target.closest('#confirmNewRunBtn')) {
      closeModal();
      startRun();
      return;
    }
    if (e.target.closest('#pauseResumeBtn')) {
      closeModal();
      return;
    }
    if (e.target.closest('#pauseRulesBtn')) {
      showRules();
      return;
    }
    if (e.target.closest('#pauseSettingsBtn')) {
      showSettings();
      return;
    }
    if (e.target.closest('#pauseMenuBtn')) {
      closeModal();
      exitToMenu();
      return;
    }
    if (e.target.closest('#settingsSoundBtn')) {
      toggleSound();
      showSettings();
      return;
    }
    if (e.target.closest('#settingsMotionBtn')) {
      toggleMotion();
      showSettings();
      return;
    }
    if (e.target.closest('#resetSaveBtn')) {
      clearSave();
      renderMenu();
      showSettings();
      showToast('Сохранённый забег удалён.', 'good');
      return;
    }
    if (e.target.closest('#resetRecordsBtn')) {
      writeRecords(emptyRecords());
      renderMenu();
      showSettings();
      showToast('Рекорды сброшены.', 'good');
      return;
    }
  });

  $('#newRunBtn').addEventListener('click', startRun);
  $('#endMenuBtn').addEventListener('click', goMenu);
  document.addEventListener('keydown', onKeyDown);
}

cacheDom();
loadPrefs();
applyMotionClass();
if (motionQuery) {
  const onMotionPreference = () => applyMotionClass();
  if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionPreference);
  else if (motionQuery.addListener) motionQuery.addListener(onMotionPreference);
}
bindEvents();
showScreen('start');
renderMenu();

/* === META PROGRESSION === */

const META_KEY = 'bito_meta_v1';
let meta = null;

const META_CHARACTERS = {
  classic: {
    name: 'Классик',
    icon: '♠',
    desc: 'Надёжный старт: ровный баланс здоровья, карт и монет.',
    hp: 30, handSize: 6, coins: 6, cost: 0,
  },
  trickster: {
    name: 'Плут',
    icon: '🎭',
    desc: 'Ловкий малый: меньше здоровья, зато больше карт и монет на старте.',
    hp: 24, handSize: 7, coins: 8, cost: 25,
  },
};
const META_ARTIFACT_COSTS = { six_coin: 10 };

function generateRunId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch (e) { /* ниже — запасной вариант для file:// */ }
  return 'run_' + Date.now() + '_' + Math.random().toString(36).slice(2);
}

function defaultMeta() {
  return {
    tokens: 0,
    unlockedCharacters: ['classic'],
    unlockedArtifacts: [],
    selectedCharacter: 'classic',
    processedRunIds: [],
  };
}

function sanitizeMeta(data) {
  const base = defaultMeta();
  if (!data || typeof data !== 'object') return base;
  base.tokens = Math.max(0, Math.floor(Number(data.tokens) || 0));
  if (Array.isArray(data.unlockedCharacters)) {
    base.unlockedCharacters = data.unlockedCharacters.filter(id => typeof id === 'string');
  }
  if (!base.unlockedCharacters.includes('classic')) base.unlockedCharacters.unshift('classic');
  if (Array.isArray(data.unlockedArtifacts)) {
    base.unlockedArtifacts = data.unlockedArtifacts.filter(id => typeof id === 'string');
  }
  if (typeof data.selectedCharacter === 'string' && base.unlockedCharacters.includes(data.selectedCharacter)) {
    base.selectedCharacter = data.selectedCharacter;
  }
  if (Array.isArray(data.processedRunIds)) {
    base.processedRunIds = data.processedRunIds.filter(id => typeof id === 'string').slice(-100);
  }
  return base;
}

function loadMeta() {
  let raw = null;
  try {
    raw = localStorage.getItem(META_KEY);
  } catch (e) {
    meta = defaultMeta();
    return meta;
  }
  if (!raw) {
    meta = defaultMeta();
    saveMeta(meta);
    return meta;
  }
  try {
    meta = sanitizeMeta(JSON.parse(raw));
  } catch (e) {
    meta = defaultMeta();
  }
  saveMeta(meta);
  return meta;
}

function saveMeta(nextMeta) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(nextMeta));
    meta = nextMeta;
    return true;
  } catch (e) {
    return false;
  }
}

function isArtifactUnlocked(id) {
  if (!META_ARTIFACT_COSTS[id]) return true;
  if (!meta) loadMeta();
  return meta.unlockedArtifacts.includes(id);
}

function availableArtifacts() {
  return ARTIFACTS.filter(a => isArtifactUnlocked(a.id));
}

function getActiveCharacter() {
  if (!meta) loadMeta();
  const id = meta.selectedCharacter;
  if (Object.prototype.hasOwnProperty.call(META_CHARACTERS, id) && meta.unlockedCharacters.includes(id)) {
    return { id, ...META_CHARACTERS[id] };
  }
  return { id: 'classic', ...META_CHARACTERS.classic };
}

function showDevelopment() {
  if (!meta) loadMeta();
  const tokens = meta.tokens;
  const tokenWord = plural(tokens, 'жетон', 'жетона', 'жетонов');
  const characterCard = (id, def) => {
    const owned = id === 'classic' || meta.unlockedCharacters.includes(id);
    const selected = owned && meta.selectedCharacter === id;
    let action;
    if (selected) {
      action = '<span class="development-owned">Выбран</span>';
    } else if (!owned) {
      const disabled = tokens < def.cost ? ' disabled' : '';
      action = '<button class="btn btn-ghost" data-buy-character="' + id + '"' + disabled + '>Открыть · ' + def.cost + ' жетонов</button>';
    } else {
      action = '<button class="btn btn-ghost" data-select-character="' + id + '">Выбрать</button>';
    }
    return '<article class="development-card">' +
      '<div class="development-icon">' + def.icon + '</div>' +
      '<div class="development-body">' +
        '<div class="development-head"><b>' + escapeHtml(def.name) + '</b><span class="development-tag">персонаж</span></div>' +
        '<p>' + escapeHtml(def.desc) + '</p>' +
        '<div class="development-stats">' +
          '<span><b>' + def.hp + '</b> HP</span>' +
          '<span><b>' + def.handSize + '</b> карт</span>' +
          '<span><b>' + def.coins + '</b> монет</span>' +
        '</div>' +
      '</div>' +
      '<div class="development-buy">' + action + '</div>' +
    '</article>';
  };
  const sixCoin = ARTIFACT_MAP.six_coin;
  const hasSixCoin = meta.unlockedArtifacts.includes('six_coin');
  const artifactAction = hasSixCoin
    ? '<span class="development-owned">Открыто</span>'
    : '<button class="btn btn-ghost" data-buy-artifact="six_coin"' + (tokens < META_ARTIFACT_COSTS.six_coin ? ' disabled' : '') + '>Открыть · ' + META_ARTIFACT_COSTS.six_coin + ' жетонов</button>';
  openModal(
    '<h2>Развитие</h2>' +
    '<p>Жетоны начисляются за завершённые забеги. Покупки сохраняются навсегда. Выбранный персонаж действует в новых забегах.</p>' +
    '<div class="development-balance"><span>В кошельке</span><b>' + tokens + '</b><small>' + tokenWord + '</small></div>' +
    '<h3>Персонажи</h3>' +
    '<div class="development-list">' +
      characterCard('classic', META_CHARACTERS.classic) +
      characterCard('trickster', META_CHARACTERS.trickster) +
    '</div>' +
    '<h3>Артефакты</h3>' +
    '<div class="development-list">' +
      '<article class="development-card">' +
        '<div class="development-icon">' + sixCoin.icon + '</div>' +
        '<div class="development-body">' +
          '<div class="development-head"><b>' + escapeHtml(sixCoin.name) + '</b><span class="development-tag">артефакт</span></div>' +
          '<p>' + escapeHtml(sixCoin.desc) + ' После открытия может выпасть в лавке и в награде БИТО.</p>' +
        '</div>' +
        '<div class="development-buy">' + artifactAction + '</div>' +
      '</article>' +
    '</div>' +
    '<div class="modal-actions"><button class="btn btn-primary" data-close-modal>Закрыть</button></div>',
    { closable: true }
  );
}

function buyMetaCharacter(id) {
  if (!meta) loadMeta();
  const def = META_CHARACTERS[id];
  if (!def || !(def.cost > 0)) {
    showToast('Этот персонаж уже доступен.', 'error');
    return false;
  }
  if (meta.unlockedCharacters.includes(id)) {
    showToast('Персонаж уже открыт.', 'error');
    return false;
  }
  if (!(meta.tokens >= def.cost)) {
    showToast('Не хватает жетонов.', 'error');
    return false;
  }
  const previous = meta;
  const next = {
    ...meta,
    tokens: meta.tokens - def.cost,
    unlockedCharacters: meta.unlockedCharacters.concat(id),
  };
  if (!saveMeta(next)) {
    meta = previous;
    showToast('Не удалось сохранить покупку.', 'error');
    return false;
  }
  showToast('Персонаж «' + def.name + '» открыт.', 'good');
  showDevelopment();
  return true;
}

function buyMetaArtifact(id) {
  if (!meta) loadMeta();
  const artifact = ARTIFACT_MAP[id];
  const cost = META_ARTIFACT_COSTS[id];
  if (!artifact || !(cost > 0)) {
    showToast('Этот артефакт уже доступен.', 'error');
    return false;
  }
  if (meta.unlockedArtifacts.includes(id)) {
    showToast('Артефакт уже открыт.', 'error');
    return false;
  }
  if (!(meta.tokens >= cost)) {
    showToast('Не хватает жетонов.', 'error');
    return false;
  }
  const previous = meta;
  const next = {
    ...meta,
    tokens: meta.tokens - cost,
    unlockedArtifacts: meta.unlockedArtifacts.concat(id),
  };
  if (!saveMeta(next)) {
    meta = previous;
    showToast('Не удалось сохранить покупку.', 'error');
    return false;
  }
  showToast('Артефакт «' + artifact.name + '» открыт.', 'good');
  showDevelopment();
  return true;
}

function selectMetaCharacter(id) {
  if (!meta) loadMeta();
  if (!Object.prototype.hasOwnProperty.call(META_CHARACTERS, id)) {
    showToast('Неизвестный персонаж.', 'error');
    return false;
  }
  const def = META_CHARACTERS[id];
  if (!meta.unlockedCharacters.includes(id)) {
    showToast('Персонаж ещё не открыт.', 'error');
    return false;
  }
  if (meta.selectedCharacter === id) return true;
  const previous = meta;
  const next = { ...meta, selectedCharacter: id };
  if (!saveMeta(next)) {
    meta = previous;
    showToast('Не удалось сохранить выбор.', 'error');
    return false;
  }
  showToast('Персонаж «' + def.name + '» выбран.', 'good');
  showDevelopment();
  return true;
}

function calculateRunTokens(run) {
  const stagesCompleted = Math.max(0, Math.min(OPPONENTS.length, Math.floor(Number(run && run.wins) || 0)));
  const bossesDefeated = OPPONENTS.slice(0, stagesCompleted).filter(o => o.boss).length;
  return 2 * stagesCompleted + 3 * bossesDefeated + 5;
}

function awardRunTokens(run) {
  if (!run || typeof run.runId !== 'string' || !run.runId) return 0;
  if (!meta) loadMeta();
  if (meta.processedRunIds.includes(run.runId)) return 0;
  const tokensEarned = calculateRunTokens(run);
  const nextMeta = {
    ...meta,
    tokens: meta.tokens + tokensEarned,
    processedRunIds: meta.processedRunIds.concat(run.runId).slice(-100),
  };
  if (!saveMeta(nextMeta)) return 0;
  showToast('Жетоны: +' + tokensEarned + ' (всего: ' + meta.tokens + ')', 'good');
  return tokensEarned;
}

loadMeta();




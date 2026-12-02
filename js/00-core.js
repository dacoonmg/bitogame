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
const SAVE_BACKUP_KEY = 'bito_save_v1_backup';
const META_BACKUP_KEY = 'bito_meta_v1_backup';
const SAVE_VERSION = 2;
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
let matchEpoch = 0;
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
let rngSeed = 1;
let rngState = 1;

function generateSeed() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const values = new Uint32Array(1);
      crypto.getRandomValues(values);
      return values[0] >>> 0;
    }
  } catch (e) { /* file:// и старые браузеры */ }
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}

function setSeed(seed) {
  const value = Number(seed);
  rngSeed = Number.isFinite(value) ? (value >>> 0) : 1;
  rngState = rngSeed;
}

// mulberry32: маленький детерминированный генератор для колоды, лавки и переулков.
function nextRandom() {
  rngState = (rngState + 0x6D2B79F5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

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
    const j = Math.floor(nextRandom() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function pick(arr) { return arr[Math.floor(nextRandom() * arr.length)]; }
function rnd(n) { return Math.floor(nextRandom() * n); }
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

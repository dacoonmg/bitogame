'use strict';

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
function readRawStorage(key) {
  try { return localStorage.getItem(key); }
  catch (e) { return null; }
}
function parseSave(raw) {
  if (!raw) return null;
  let data;
  try { data = JSON.parse(raw); }
  catch (e) { return null; }
  if (!data || typeof data !== 'object' || !data.run || !Array.isArray(data.run.deck)) return null;
  if (!Array.isArray(data.run.artifacts)) return null;
  const ended = data.ended === true;
  const hp = Number(data.run.hp);
  const maxHp = Number(data.run.maxHp);
  if (!Number.isFinite(hp) || hp < (ended ? 0 : 1)) return null;
  if (!Number.isFinite(maxHp) || maxHp < 10) return null;
  const stage = Number(data.stage);
  if (!Number.isInteger(stage) || stage < 0 || stage >= OPPONENTS.length) return null;
  const sourceVersion = Number(data.version) || Number(data.v) || 1;
  const screen = sourceVersion >= 2 && SAVE_SCREENS.has(data.screen) ? data.screen : 'match';
  const rawNext = Number(data.nextStage);
  const nextStage = clamp(Number.isInteger(rawNext) ? rawNext : stage + 1, 0, OPPONENTS.length - 1);
  return {
    ...data,
    version: SAVE_VERSION,
    v: SAVE_VERSION,
    versionMigratedFrom: sourceVersion < SAVE_VERSION ? sourceVersion : undefined,
    ended,
    screen,
    stage,
    nextStage,
  };
}
function readSave() {
  return parseSave(readRawStorage(SAVE_KEY));
}
function writeSaveData(data) {
  try {
    const raw = JSON.stringify(data);
    const current = localStorage.getItem(SAVE_KEY);
    if (current && current !== raw) {
      try { localStorage.setItem(SAVE_BACKUP_KEY, current); }
      catch (e) { /* резервная копия не должна блокировать запись */ }
    }
    localStorage.setItem(SAVE_KEY, raw);
    return true;
  } catch (e) { return false; }
}
function hasSaveBackup() {
  return !!readRawStorage(SAVE_BACKUP_KEY);
}
function hasMetaBackup() {
  return !!readRawStorage(META_BACKUP_KEY);
}
function restoreSaveBackup() {
  const raw = readRawStorage(SAVE_BACKUP_KEY);
  const data = parseSave(raw);
  if (!data) {
    showToast('Резервное сохранение не найдено или повреждено.', 'error');
    return false;
  }
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (e) {
    showToast('Не удалось восстановить сохранение.', 'error');
    return false;
  }
  renderMenu();
  showSettings();
  showToast('Сохранение восстановлено из резервной копии.', 'good');
  return true;
}
function hydrateRun(save) {
  if (!save || !save.run) return null;
  const src = save.run;
  const suitBonus = [0, 1, 2, 3].map(i => clamp(Math.floor(Number(src.upgrades?.suitBonus?.[i]) || 0), 0, 3));
  const deck = [];
  for (const card of src.deck) {
    if (!card || !Number.isInteger(card.suit) || !SUITS[card.suit] || !RANKS.includes(card.rank)) continue;
    // Старые сохранения записывали заточку прямо в карты. Теперь она живёт
    // в run.upgrades.suitBonus и действует только на карты игрока.
    const legacyBonus = suitBonus[card.suit] > 0 ? 0 : (Number(card.bonus) || 0);
    deck.push(makeCard(card.suit, card.rank, legacyBonus));
  }
  if (deck.length < 6) return null;
  const artifacts = Array.from(new Set((Array.isArray(src.artifacts) ? src.artifacts : [])
    .filter(id => !!ARTIFACT_MAP[id] && isArtifactUnlocked(id))))
    .slice(0, MAX_ARTIFACTS);
  const maxHp = clamp(Math.floor(Number(src.maxHp) || 30), 10, 99);
  const minHp = save.ended ? 0 : 1;
  const maxWins = Math.min(OPPONENTS.length, save.stage + 1);
  return {
    hp: clamp(Math.floor(Number(src.hp) || 0), minHp, maxHp),
    maxHp,
    coins: Math.max(0, Math.floor(Number(src.coins) || 0)),
    handSize: clamp(Math.floor(Number(src.handSize) || 6), 6, 8),
    artifacts,
    deck,
    stage: save.stage,
    wins: clamp(Math.floor(Number(src.wins) || 0), 0, maxWins),
    runId: typeof src.runId === 'string' && src.runId ? src.runId : null,
    seed: Number.isInteger(src.seed) ? src.seed >>> 0 : null,
    rngState: Number.isInteger(src.rngState) ? src.rngState >>> 0 : null,
    bito: clamp(Math.floor(Number(src.bito) || 0), 0, BITO_MAX),
    upgrades: {
      suitBonus,
      trumpBonus: clamp(Math.floor(Number(src.upgrades?.trumpBonus) || 0), 0, 3),
    },
    stats: {
      damageDealt: Math.max(0, Math.floor(Number(src.stats?.damageDealt) || 0)),
      damageTaken: Math.max(0, Math.floor(Number(src.stats?.damageTaken) || 0)),
      coinsEarned: Math.max(0, Math.floor(Number(src.stats?.coinsEarned) || 0)),
      defenses: Math.max(0, Math.floor(Number(src.stats?.defenses) || 0)),
      takes: Math.max(0, Math.floor(Number(src.stats?.takes) || 0)),
    },
    recorded: !!src.recorded,
  };
}
function persistRun(screen = 'match', stage = null, extra = {}) {
  if (!run) return false;
  if (run.hp <= 0 && !extra.ended) return false;
  const savedStage = clamp(Number.isInteger(stage) ? stage : run.stage, 0, OPPONENTS.length - 1);
  const safeScreen = SAVE_SCREENS.has(screen) ? screen : 'match';
  const data = {
    version: SAVE_VERSION,
    v: SAVE_VERSION,
    savedAt: Date.now(),
    ...extra,
    screen: safeScreen,
    stage: savedStage,
    nextStage: Math.min(savedStage + 1, OPPONENTS.length - 1),
    run: {
      hp: Math.max(0, Math.floor(Number(run.hp) || 0)),
      maxHp: clamp(Math.floor(Number(run.maxHp) || 30), 10, 99),
      coins: Math.max(0, Math.floor(Number(run.coins) || 0)),
      handSize: clamp(Math.floor(Number(run.handSize) || 6), 6, 8),
      artifacts: run.artifacts.slice(),
      deck: run.deck.map(card => ({ suit: card.suit, rank: card.rank, bonus: card.bonus || 0 })),
      stage: savedStage,
      wins: clamp(Math.floor(Number(run.wins) || 0), 0, OPPONENTS.length),
      runId: run.runId || null,
      seed: Number.isInteger(run.seed) ? run.seed >>> 0 : null,
      rngState: rngState >>> 0,
      bito: clamp(Math.floor(Number(run.bito) || 0), 0, BITO_MAX),
      upgrades: JSON.parse(JSON.stringify(run.upgrades)),
      stats: { ...run.stats },
      recorded: !!run.recorded,
    },
  };
  return writeSaveData(data);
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
    if (base && isArtifactUnlocked(offer.id)) artifacts.push({ ...base, sold: !!offer.sold });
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
  try {
    const current = localStorage.getItem(SAVE_KEY);
    if (current) {
      try { localStorage.setItem(SAVE_BACKUP_KEY, current); }
      catch (e) { /* ignore */ }
    }
    localStorage.removeItem(SAVE_KEY);
  } catch (e) { /* ignore */ }
}
function saveScreenLabel(save) {
  if (!save) return '';
  if (save.screen === 'result') return 'Итоги стола ' + (save.stage + 1);
  if (save.screen === 'interlude') return 'Переулок после стола ' + (save.stage + 1);
  if (save.screen === 'shop') return 'Лавка после стола ' + (save.stage + 1);
  return 'Стол ' + (save.stage + 1);
}
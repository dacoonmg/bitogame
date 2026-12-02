'use strict';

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
  return 'run_' + Date.now() + '_' + nextRandom().toString(36).slice(2);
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
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    // Повреждённую мету не затираем: она остаётся в localStorage для ручного восстановления.
    meta = defaultMeta();
    return meta;
  }
  meta = sanitizeMeta(parsed);
  saveMeta(meta);
  return meta;
}

function saveMeta(nextMeta) {
  try {
    const raw = JSON.stringify(nextMeta);
    const current = localStorage.getItem(META_KEY);
    if (current && current !== raw) {
      try { localStorage.setItem(META_BACKUP_KEY, current); }
      catch (e) { /* резервная копия не должна блокировать запись */ }
    }
    localStorage.setItem(META_KEY, raw);
    meta = nextMeta;
    return true;
  } catch (e) {
    return false;
  }
}

function restoreMetaBackup() {
  const raw = readRawStorage(META_BACKUP_KEY);
  if (!raw) {
    showToast('Резервная мета не найдена.', 'error');
    return false;
  }
  let parsed;
  try { parsed = JSON.parse(raw); }
  catch (e) {
    showToast('Резервная мета повреждена.', 'error');
    return false;
  }
  const next = sanitizeMeta(parsed);
  try {
    localStorage.setItem(META_KEY, JSON.stringify(next));
    meta = next;
  } catch (e) {
    showToast('Не удалось восстановить мету.', 'error');
    return false;
  }
  renderMenu();
  showSettings();
  showToast('Мета-прогресс восстановлен из резервной копии.', 'good');
  return true;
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
  if (!run || typeof run.runId !== 'string' || !run.runId) {
    return { ok: false, duplicate: false, tokens: 0, reason: 'no-run-id' };
  }
  if (!meta) loadMeta();
  if (meta.processedRunIds.includes(run.runId)) {
    return { ok: true, duplicate: true, tokens: 0, reason: 'already-awarded' };
  }
  const tokensEarned = calculateRunTokens(run);
  const nextMeta = {
    ...meta,
    tokens: meta.tokens + tokensEarned,
    processedRunIds: meta.processedRunIds.concat(run.runId).slice(-100),
  };
  if (!saveMeta(nextMeta)) {
    return { ok: false, duplicate: false, tokens: 0, reason: 'save-failed' };
  }
  showToast('Жетоны: +' + tokensEarned + ' (всего: ' + meta.tokens + ')', 'good');
  return { ok: true, duplicate: false, tokens: tokensEarned, reason: 'awarded' };
}
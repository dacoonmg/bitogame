'use strict';

cacheDom();
loadPrefs();
applyMotionClass();
if (motionQuery) {
  const onMotionPreference = () => applyMotionClass();
  if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionPreference);
  else if (motionQuery.addListener) motionQuery.addListener(onMotionPreference);
}

loadMeta();
bindEvents();
showScreen('start');
renderMenu();

/*
 * Публичное пространство имён. Классические script-файлы используют общую
 * глобальную область, поэтому это фасад для отладки, dev-режима и будущих
 * модулей, а не ES-модуль.
 */
window.BITO = {
  version: '1.3-dev',
  data: {
    SUITS,
    RANKS,
    RANK_LABEL,
    ARTIFACTS,
    ARTIFACT_MAP,
    OPPONENTS,
    BITO_MAX,
    BITO_REWARDS,
  },
  state: {
    get run() { return run; },
    get match() { return match; },
    get shop() { return shop; },
    get interlude() { return interlude; },
    get meta() { return meta; },
    get screen() { return currentScreen; },
  },
  persistence: {
    readSave,
    parseSave,
    persistRun,
    hydrateRun,
    clearSave,
    restoreSaveBackup,
    hasSaveBackup,
    readRecords,
    writeRecords,
  },
  rules: {
    cardLabel,
    beats,
    attackPower,
    computeMultiplier,
    takePreview,
    playerAttack,
    tryDefend,
    playerTake,
    playerPass,
  },
  ai: {
    chooseAIVolley,
    startAIAttack,
    aiRespondToAttack,
    aiTakes,
  },
  shop: {
    openShop,
    generateShop,
    buyArtifact,
    buyService,
    sellArtifact,
    rerollShop,
    openInterlude,
  },
  ui: {
    showScreen,
    renderMenu,
    renderMatch,
    showRunInfo,
    openModal,
    closeModal,
    showToast,
  },
  meta: {
    loadMeta,
    saveMeta,
    getActiveCharacter,
    selectMetaCharacter,
    buyMetaCharacter,
    buyMetaArtifact,
    calculateRunTokens,
    awardRunTokens,
  },
  rng: {
    get seed() { return rngSeed; },
    get state() { return rngState; },
    next: nextRandom,
    set: setSeed,
  },
  dev: null,
};

function devQuery(name) {
  try { return new URLSearchParams(window.location.search).get(name); }
  catch (e) { return null; }
}

function devNextStage() {
  if (!run) { startRun(window.BITO.devSeed); return; }
  if (run.stage >= OPPONENTS.length - 1) {
    completeRun(true, 0);
    return;
  }
  startMatch(run.stage + 1);
}

function devAddCoins() {
  if (!run) startRun(window.BITO.devSeed);
  addCoins(100);
  if (currentScreen === 'shop') renderShop();
  else if (currentScreen === 'interlude') renderInterlude();
  else if (match) {
    renderMatch();
    persistRun('match', run.stage);
  }
}

function devGiveArtifact() {
  if (!run) startRun(window.BITO.devSeed);
  const available = availableArtifacts().filter(a => !run.artifacts.includes(a.id));
  if (!available.length || run.artifacts.length >= MAX_ARTIFACTS) {
    showToast('Нет свободного артефакта или слота.', 'error');
    return;
  }
  const artifact = pick(available);
  run.artifacts.push(artifact.id);
  if (artifact.id === 'extra_card') syncMatchHandSize();
  showToast('Выдан артефакт: ' + artifact.name + '.', 'good');
  if (currentScreen === 'shop') renderShop();
  else if (match) {
    renderMatch();
    persistRun('match', run.stage);
  }
}

function showDevPanel() {
  if (document.querySelector('#devPanel')) return;
  const panel = document.createElement('div');
  panel.id = 'devPanel';
  panel.className = 'dev-panel';
  panel.innerHTML =
    '<div class="dev-title">DEV <span>seed: ' + (window.BITO.devSeed ?? rngSeed) + '</span></div>' +
    '<div class="dev-actions">' +
      '<button class="btn btn-ghost" data-dev="new">Новый забег</button>' +
      '<button class="btn btn-ghost" data-dev="next">Следующий стол</button>' +
      '<button class="btn btn-ghost" data-dev="coins">+100 ◉</button>' +
      '<button class="btn btn-ghost" data-dev="artifact">Артефакт</button>' +
      '<button class="btn btn-ghost" data-dev="seed">Показать seed</button>' +
      '<button class="btn btn-ghost" data-dev="close">×</button>' +
    '</div>';
  panel.addEventListener('click', e => {
    const action = e.target.closest('[data-dev]')?.dataset.dev;
    if (!action) return;
    if (action === 'new') startRun(window.BITO.devSeed);
    else if (action === 'next') devNextStage();
    else if (action === 'coins') devAddCoins();
    else if (action === 'artifact') devGiveArtifact();
    else if (action === 'seed') showToast('Seed: ' + (run?.seed ?? rngSeed), 'good');
    else if (action === 'close') panel.remove();
  });
  document.body.appendChild(panel);
}

const seedParam = devQuery('seed');
if (seedParam !== null && Number.isFinite(Number(seedParam))) {
  window.BITO.devSeed = Number(seedParam) >>> 0;
}
window.BITO.dev = {
  show: showDevPanel,
  next: devNextStage,
  coins: devAddCoins,
  artifact: devGiveArtifact,
  seed: () => run?.seed ?? rngSeed,
};
if (devQuery('dev') === '1') {
  setTimeout(showDevPanel, 0);
}

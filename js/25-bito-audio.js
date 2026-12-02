'use strict';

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
  const epoch = match ? match.epoch : null;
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
      if (match && !match.ended && match.epoch === epoch && !match.busy && match.phase === 'resolving') startAIAttack();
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

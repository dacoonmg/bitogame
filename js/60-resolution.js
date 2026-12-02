'use strict';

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
  const epoch = match.epoch;
  match.busy = true;
  match.phase = 'resolving';
  renderMatch();
  setTimeout(() => {
    if (!match || match.ended || match.epoch !== epoch) return;
    beginNewDeal();
  }, delay);
}

async function beginNewDeal() {
  if (!match || match.ended) return;
  const epoch = match.epoch;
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
  if (!match || match.ended || match.epoch !== epoch) return;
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

function completeRun(win, delay = 750) {
  if (!run) return;
  const finishedRunId = run.runId;
  recordRunEnd(win);
  const saved = persistRun('result', run.stage, { ended: true, win, recorded: run.recorded });
  const award = awardRunTokens(run);
  if (!saved) {
    showToast('Не удалось сохранить завершение забега.', 'error');
  }
  if (!award.ok) {
    showToast('Не удалось начислить жетоны. Забег сохранён — попробуйте ещё раз.', 'error');
  }
  setTimeout(() => {
    if (!run || run.runId !== finishedRunId) return;
    showEndScreen(win, { keepSave: !award.ok });
  }, delay);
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
      completeRun(true, 750);
    } else if (!persistRun('result', run.stage)) {
      showToast('Не удалось сохранить забег.', 'error');
    }
    sfx('win');
    renderMatch();
    if (run.stage < OPPONENTS.length - 1) {
      const finishedRunId = run.runId;
      setTimeout(() => {
        if (!run || run.runId !== finishedRunId) return;
        openMatchResult(reward);
      }, 750);
    }
  } else {
    logLine('Вы проиграли. ' + match.opponent.name + ' ' + opponentVerb('оставил', 'оставила') + ' вас в дураках.', 'bad');
    sfx('lose');
    renderMatch();
    completeRun(false, 850);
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
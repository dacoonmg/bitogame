'use strict';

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
  const epoch = match.epoch;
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
  if (!match || match.ended || match.epoch !== epoch) return;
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
    if (!match || match.ended || match.epoch !== epoch) return;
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
  const epoch = match.epoch;
  match.busy = true;
  match.phase = 'resolving';
  discardTable();
  logLine('Бито. Ход переходит к сопернику.', 'sys');
  awardBito('Соперник отбился, но заход остался за вами.');
  resetBout();
  renderMatch();
  await sleep(420);
  if (!match || match.ended || match.epoch !== epoch) return;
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
  const epoch = match.epoch;
  match.busy = true;
  match.phase = 'resolving';
  discardTable();
  logLine('Соперник говорит «Бито». Ход переходит к вам.', 'sys');
  awardBito('Оборона выдержала заход.');
  resetBout();
  renderMatch();
  await sleep(420);
  if (!match || match.ended || match.epoch !== epoch) return;
  refillHands();
  if (checkDealWin()) return;
  startPlayerAttack();
}

function startPlayerAttack() {
  if (!match || match.ended) return;
  const epoch = match.epoch;
  match.phase = 'playerAttack';
  match.busy = false;
  match.selected.clear();
  match.targetId = null;
  renderMatch();
  if (run.bito >= BITO_MAX) {
    match.jackpotReturn = 'player';
    setTimeout(() => {
      if (!match || match.ended || match.epoch !== epoch) return;
      checkBitoJackpot();
    }, 420);
  }
}
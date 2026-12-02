'use strict';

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
    if (diamonds.length && nextRandom() < 0.65) {
      const dg = {};
      for (const c of diamonds) {
        if (!dg[c.rank]) dg[c.rank] = [];
        dg[c.rank].push(c);
      }
      const dp = Object.keys(dg).filter(r => dg[r].length >= 2).map(Number);
      if (dp.length && nextRandom() < 0.55) {
        const rank = pick(dp);
        return dg[rank].slice(0, 2);
      }
      return [lowest(diamonds)];
    }
  }

  if (match.opponent.passive === 'heartLaw') {
    const hearts = hand.filter(c => c.suit === 1);
    if (hearts.length && nextRandom() < 0.65) {
      const hg = {};
      for (const c of hearts) {
        if (!hg[c.rank]) hg[c.rank] = [];
        hg[c.rank].push(c);
      }
      const hp = Object.keys(hg).filter(r => hg[r].length >= 2).map(Number);
      if (hp.length && nextRandom() < 0.5) {
        const rank = pick(hp);
        return hg[rank].slice(0, 2);
      }
      return [lowest(hearts)];
    }
  }

  if (match.opponent.passive === 'sharpTrump' && trumps.length && nextRandom() < 0.3) {
    return [lowest(trumps)];
  }

  if (pairRanks.length && nextRandom() < 0.45) {
    const rank = pick(pairRanks);
    return groups[rank].slice(0, 2);
  }

  const pool = nonTrumps.length ? nonTrumps : hand;
  return [lowest(pool)];
}

async function startAIAttack() {
  if (!match || match.ended) return;
  const epoch = match.epoch;
  match.phase = 'aiAttacking';
  match.busy = true;
  match.selected.clear();
  match.targetId = null;
  renderMatch();
  await sleep(450);
  if (!match || match.ended || match.epoch !== epoch) return;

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
    if (!match || match.ended || match.epoch !== epoch) return;
  }

  match.bout.aiVolleys++;
  match.phase = 'playerDefending';
  match.busy = false;
  match.targetId = match.table.find(t => !t.defense)?.id || null;
  logLine(match.opponent.name + ' ходит: ' + volley.map(cardLabel).join(' ') + '.', 'bad');
  if (match.opponent.taunt && nextRandom() < 0.16) logLine('«' + match.opponent.taunt + '»', 'sys');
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
  if (isTrump(choice) && choice.rank >= 13 && entry.attack.rank <= 8 && nextRandom() < 0.15) return true;
  return false;
}

async function aiRespondToAttack() {
  if (!match || match.ended || match.phase !== 'aiDefending') return;
  const epoch = match.epoch;
  const targets = match.table.filter(t => !t.defense);
  for (const entry of targets) {
    await sleep(320);
    if (!match || match.ended || match.phase !== 'aiDefending' || match.epoch !== epoch) return;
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
    if (!match || match.ended || match.epoch !== epoch) return;
  }

  if (!match || match.ended || match.epoch !== epoch) return;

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
  const epoch = match.epoch;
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
  if (!match || match.ended || match.epoch !== epoch) return;
  const death = resolveOpponentDeath();
  if (death === 'ended') return;
  if (death === 'cheat') await sleep(550);
  if (!match || match.ended || match.epoch !== epoch) return;
  refillHands();
  if (checkDealWin()) return;
  startPlayerAttack();
}

async function afterPlayerDefendsAll() {
  if (!match || match.ended || match.phase !== 'playerDefending') return;
  const epoch = match.epoch;
  match.busy = true;
  renderMatch();
  await sleep(380);
  if (!match || match.ended || match.phase !== 'playerDefending' || match.epoch !== epoch) return;

  const ranks = tableRanks();
  const options = match.aiHand.filter(c => ranks.has(c.rank));
  let chance = 0.55;
  if (match.playerHand.length <= 1) chance = 0.78;
  const canThrow = match.table.length < 6 && options.length > 0 && nextRandom() < chance;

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
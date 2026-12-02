'use strict';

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
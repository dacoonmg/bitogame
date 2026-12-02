'use strict';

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

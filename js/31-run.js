'use strict';

function startRun(seedOverride) {
  initAudio();
  const requestedSeed = Number(seedOverride);
  const seed = seedOverride !== undefined && seedOverride !== null && Number.isFinite(requestedSeed)
    ? requestedSeed >>> 0
    : generateSeed();
  setSeed(seed);
  const rec = readRecords();
  rec.runs++;
  writeRecords(rec);
  interlude = null;
  shop = null;
  const character = getActiveCharacter();
  run = {
    hp: character.hp,
    maxHp: character.hp,
    coins: character.coins,
    handSize: character.handSize,
    artifacts: [],
    deck: makeFullDeck(),
    stage: 0,
    wins: 0,
    runId: generateRunId(),
    seed,
    bito: 0,
    upgrades: { suitBonus: [0, 0, 0, 0], trumpBonus: 0 },
    stats: { damageDealt: 0, damageTaken: 0, coinsEarned: 0, defenses: 0, takes: 0 },
    recorded: false,
  };
  startMatch(0);
}

function startMatch(index) {
  const def = OPPONENTS[index];
  if (!def) return;
  const epoch = ++matchEpoch;
  run.stage = index;
  shop = null;
  interlude = null;
  persistRun('match', index);
  tableSeq = 0;
  const opponent = {
    ...def,
    hp: def.hp,
    maxHp: def.hp,
    handSize: def.handSize,
    cheatUsed: false,
  };
  const deck = shuffle(run.deck.map(c => ({ ...c })));
  const trump = rnd(4);
  match = {
    opponent,
    deck,
    discard: [],
    trump,
    trumpIndicator: makeCard(trump, pick(RANKS)),
    playerHand: [],
    aiHand: [],
    table: [],
    handSize: Math.min(9, run.handSize + (hasArtifact('extra_card') ? 1 : 0)),
    armor: 0,
    rageBonus: 0,
    defenseStreak: 0,
    moonshineUsed: false,
    phase: 'playerAttack',
    busy: true,
    selected: new Set(),
    targetId: null,
    bout: freshBout(),
    log: [],
    dealNo: 1,
    ended: false,
    epoch,
    stats: { damageDealt: 0, damageTaken: 0, defenses: 0, takes: 0 },
  };
  dealOpening();
  showScreen('match');
  logLine(opponent.intro, 'sys');
  if (def.boss) logLine('БОСС. ' + def.passiveName + ': ' + def.passiveDesc, 'bad');
  renderMatch();
  setTimeout(() => {
    if (!match || match.ended || match.epoch !== epoch) return;
    match.busy = false;
    logLine('Вы ходите первым. Выберите карту или несколько карт одного достоинства.', 'sys');
    renderMatch();
    if (run.bito >= BITO_MAX) {
      match.jackpotReturn = 'player';
      setTimeout(() => {
        if (!match || match.ended || match.epoch !== epoch) return;
        checkBitoJackpot();
      }, 650);
    }
  }, 550);
}

function dealOpening() {
  for (let i = 0; i < match.handSize; i++) {
    if (match.deck.length) match.playerHand.push(match.deck.pop());
  }
  for (let i = 0; i < match.opponent.handSize; i++) {
    if (match.deck.length) match.aiHand.push(match.deck.pop());
  }
  sortHand(match.playerHand);
  sortHand(match.aiHand);
}

function refillHands() {
  if (!match) return;
  while (match.playerHand.length < match.handSize && match.deck.length) {
    match.playerHand.push(match.deck.pop());
  }
  while (match.aiHand.length < match.opponent.handSize && match.deck.length) {
    match.aiHand.push(match.deck.pop());
  }
  sortHand(match.playerHand);
  sortHand(match.aiHand);
}

function discardTable() {
  for (const entry of match.table) {
    match.discard.push(entry.attack);
    if (entry.defense) match.discard.push(entry.defense);
  }
  match.table = [];
}

function nextTableId() {
  tableSeq++;
  return 't' + tableSeq;
}

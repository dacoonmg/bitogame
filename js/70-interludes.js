'use strict';

/* ============================================================
   INTERLUDES
   ============================================================ */

function createShellGame() {
  return {
    type: 'shell', round: 0, rounds: 3, wins: 0,
    phase: 'idle', busy: true, cards: [], target: 0, picked: null,
    done: false, note: '', token: 0,
  };
}

function createBlackjackGame() {
  const deck = shuffle(makeFullDeck());
  return {
    type: 'blackjack', deck, hand: [deck.pop(), deck.pop()],
    phase: 'player', busy: false, done: false, note: '', token: 0,
  };
}

function bjValue(cards) {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    if (card.rank === 14) { total += 11; aces++; }
    else if (card.rank >= 11) total += 10;
    else total += card.rank;
  }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return total;
}

function openInterlude() {
  if (!run) return;
  if (!INTERLUDE_AFTER.has(run.stage)) { openShop(); return; }
  const type = run.stage === 0 ? 'shell' : run.stage === 2 ? 'blackjack' : pick(['shell', 'blackjack']);
  match = null;
  interlude = type === 'shell' ? createShellGame() : createBlackjackGame();
  closeModal();
  showScreen('interlude');
  renderInterlude();
  if (type === 'shell') startShellRound();
}

function resumeInterlude(save) {
  if (!run) return;
  if (!INTERLUDE_AFTER.has(run.stage)) { openShop(); return; }
  const g = restoreInterlude(save && save.interlude);
  if (!g) { openInterlude(); return; }
  match = null;
  interlude = g;
  closeModal();
  showScreen('interlude');
  if (g.type === 'shell') {
    if (g.done) { g.busy = false; renderInterlude(); return; }
    if (g.phase === 'pick') { g.busy = false; renderInterlude(); return; }
    if (g.phase === 'peek') {
      // Show the saved peek once more, then go straight to the pick. Re-running
      // startShellRound would reroll the layout and enable save-scumming.
      g.round = Math.max(1, g.round);
      g.busy = true;
      g.note = 'Запомните, где лежит туз.';
      renderInterlude();
      const token = ++g.token;
      setTimeout(() => {
        if (interlude !== g || g.token !== token || g.done) return;
        g.phase = 'pick';
        g.busy = false;
        g.note = 'Где туз?';
        renderInterlude();
      }, motionReduced() ? 800 : 1050);
      return;
    }
    if (g.phase === 'shuffling') {
      // Don't replay the shuffle on resume: it would reroll the layout and let
      // players save-scum the shell game. Continue from the saved positions.
      g.round = Math.max(1, g.round);
      g.phase = 'pick';
      g.busy = false;
      g.picked = null;
      g.note = 'Где туз?';
      renderInterlude();
      return;
    }
    if (g.phase === 'reveal') {
      g.busy = true;
      renderInterlude();
      const token = ++g.token;
      setTimeout(() => {
        if (interlude !== g || g.token !== token || g.done) return;
        if (g.round < g.rounds) startShellRound();
        else finishShell();
      }, 1250);
      return;
    }
    startShellRound({ resume: g.round >= 1 });
    return;
  }
  g.busy = false;
  renderInterlude();
}

function animateShellSwap(a, b) {
  if (motionReduced()) return Promise.resolve();
  const slots = $$('.shell-slot', dom.interludeStage);
  const slotA = slots[a];
  const slotB = slots[b];
  if (!slotA || !slotB) return Promise.resolve();
  const aRect = slotA.getBoundingClientRect();
  const bRect = slotB.getBoundingClientRect();
  const dx = bRect.left - aRect.left;
  slotA.style.zIndex = '4';
  slotB.style.zIndex = '3';
  const animA = slotA.animate(
    [{ transform: 'translateX(0)' }, { transform: 'translateX(' + dx + 'px)' }],
    { duration: 430, easing: 'steps(6, end)' }
  );
  const animB = slotB.animate(
    [{ transform: 'translateX(0)' }, { transform: 'translateX(' + (-dx) + 'px)' }],
    { duration: 430, easing: 'steps(6, end)' }
  );
  return Promise.all([animA.finished, animB.finished]).catch(() => {});
}

function commitShellSwap(a, b) {
  const g = interlude;
  if (!g) return;
  const slots = $$('.shell-slot', dom.interludeStage);
  const slotA = slots[a];
  const slotB = slots[b];
  if (slotA && slotB) {
    const parent = slotA.parentNode;
    const order = [...parent.children];
    const ia = order.indexOf(slotA);
    const ib = order.indexOf(slotB);
    [order[ia], order[ib]] = [order[ib], order[ia]];
    order.forEach(el => parent.appendChild(el));
    slots.forEach(el => el.getAnimations().forEach(anim => anim.cancel()));
  }
  [g.cards[a], g.cards[b]] = [g.cards[b], g.cards[a]];
  if (g.target === a) g.target = b;
  else if (g.target === b) g.target = a;
}

async function startShellRound(options = {}) {
  const g = interlude;
  if (!g || g.type !== 'shell' || g.done) return;
  if (!options.resume) g.round++;
  if (g.round < 1) g.round = 1;
  g.phase = 'peek';
  g.busy = true;
  g.picked = null;
  g.note = 'Запомните, где лежит туз.';
  g.target = rnd(3);
  g.cards = [0, 1, 2].map(() => makeCard(rnd(4), pick(RANKS.filter(r => r < 14))));
  g.cards[g.target] = makeCard(rnd(4), 14);
  const token = ++g.token;
  renderInterlude();
  sfx('card');

  await sleep(motionReduced() ? 800 : 1050);
  if (interlude !== g || g.token !== token || g.done) return;
  g.phase = 'shuffling';
  g.busy = true;
  g.note = 'Шулер тасует. Следите за тузом.';
  renderInterlude();
  sfx('card');

  const pairs = [[0, 1], [1, 2], [0, 2]];
  for (let i = 0; i < 3; i++) {
    if (interlude !== g || g.token !== token || g.done) return;
    let pair;
    let guard = 0;
    do {
      pair = pick(pairs);
      guard++;
    } while (guard < 8 && i > 0 && pair[0] === g.lastSwap?.[0] && pair[1] === g.lastSwap?.[1]);
    g.lastSwap = pair.slice();
    animateShellSwap(pair[0], pair[1]);
    sfx('card');
    await sleep(motionReduced() ? 180 : 470);
    if (interlude !== g || g.token !== token || g.done) return;
    commitShellSwap(pair[0], pair[1]);
    renderInterlude();
    await sleep(motionReduced() ? 30 : 90);
  }

  if (interlude !== g || g.token !== token || g.done) return;
  g.phase = 'pick';
  g.busy = false;
  g.note = 'Где туз?';
  renderInterlude();
}

function pickShell(index) {
  const g = interlude;
  if (!g || g.type !== 'shell' || g.phase !== 'pick' || g.busy) return;
  g.picked = index;
  g.phase = 'reveal';
  g.busy = true;
  const hit = index === g.target;
  if (hit) {
    g.wins++;
    addCoins(4);
    g.note = 'Туз! +4 ◉.';
    sfx('coin');
  } else {
    g.note = 'Мимо. Туз был в другом месте.';
    sfx('error');
  }
  renderInterlude();
  const token = ++g.token;
  setTimeout(() => {
    if (interlude !== g || g.token !== token) return;
    if (g.round < g.rounds) startShellRound();
    else finishShell();
  }, 1250);
}

function finishShell() {
  const g = interlude;
  if (!g || g.type !== 'shell') return;
  g.done = true;
  g.phase = 'done';
  g.busy = false;
  if (g.wins === g.rounds) {
    addCoins(3);
    awardBito('Напёрстки без промаха.');
    g.note = 'Идеально! +3 ◉ и фишка БИТО.';
  } else if (g.wins > 0) {
    g.note = 'Угадано ' + g.wins + ' из ' + g.rounds + '. Неплохо.';
  } else {
    g.note = 'Ни одного попадания. Шулер доволен.';
  }
  renderInterlude();
  sfx(g.wins === g.rounds ? 'win' : 'card');
}

function blackjackHit() {
  const g = interlude;
  if (!g || g.type !== 'blackjack' || g.done) return;
  g.hand.push(g.deck.pop());
  const total = bjValue(g.hand);
  if (total > 21) finishBlackjack('bust');
  else if (total === 21) finishBlackjack('21');
  else {
    g.note = 'Ещё карту или хватит?';
    renderInterlude();
    sfx('card');
  }
}

function blackjackStand() {
  const g = interlude;
  if (!g || g.type !== 'blackjack' || g.done) return;
  finishBlackjack('stand');
}

function finishBlackjack(reason) {
  const g = interlude;
  if (!g || g.type !== 'blackjack') return;
  g.done = true;
  g.phase = 'done';
  const total = bjValue(g.hand);
  let coins = 0;
  if (reason === 'bust') {
    g.note = 'Перебор: ' + total + '. Ставка сгорела.';
    sfx('error');
  } else if (total === 21) {
    coins = 8;
    g.note = 'Очко! +8 ◉ и фишка БИТО.';
    awardBito('Очко в переулке.');
    sfx('win');
  } else if (total >= 19) {
    coins = 5;
    g.note = 'Близко к очку: +5 ◉.';
    sfx('coin');
  } else if (total >= 17) {
    coins = 2;
    g.note = 'Неплохо: +2 ◉.';
    sfx('coin');
  } else {
    coins = 1;
    g.note = 'Маловато: +1 ◉ за старание.';
    sfx('card');
  }
  if (coins) addCoins(coins);
  renderInterlude();
}

function renderInterlude() {
  if (!run || !interlude) return;
  updateHud();
  const g = interlude;
  const isShell = g.type === 'shell';
  dom.interludeTitle.textContent = isShell ? 'Напёрстки' : 'Очко';
  dom.interludeSubtitle.textContent = isShell
    ? 'Три карты. Один туз. Три раунда. Шулер уже тасует.'
    : 'Наберите ближе к 21, но не больше. Одна рука, одна ставка.';
  dom.interludeCoins.textContent = run.coins;
  dom.interludeBito.textContent = run.bito + ' / ' + BITO_MAX;
  dom.interludeTable.dataset.game = g.type;
  dom.interludeNote.textContent = g.note || '';

  if (isShell) {
    const showFace = (i) => g.phase === 'reveal' || g.phase === 'done' || (g.phase === 'peek' && i === g.target);
    const canPick = g.phase === 'pick' && !g.busy;
    dom.interludeStage.innerHTML =
      '<div class="shell-board">' +
        '<div class="shell-rounds">Раунд <b>' + Math.min(g.round, g.rounds) + '</b> / ' + g.rounds + ' · попаданий: <b>' + g.wins + '</b></div>' +
        '<div class="shell-row">' +
          g.cards.map((card, i) => {
            const face = showFace(i);
            const reveal = g.phase === 'reveal' || g.phase === 'done';
            const isTarget = reveal && i === g.target;
            const isPicked = reveal && i === g.picked;
            return '<button class="shell-slot' + (canPick ? ' pickable' : '') + (isTarget ? ' target' : '') + (isPicked ? ' picked' : '') + '"' +
              (canPick ? ' data-shell-pick="' + i + '"' : '') + ' aria-label="Карта ' + (i + 1) + '">' +
              (face ? cardHTML(card, { showBonus: false }) : '<div class="card card-back"></div>') +
              '<span class="shell-label">' + (i + 1) + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +
        '<div class="shell-tip">' + (g.phase === 'peek' ? 'Туз подсвечен. Запомните его место.' : g.phase === 'shuffling' ? 'Следите за тузом…' : g.done ? 'Раунд окончен.' : 'Выберите карту.') + '</div>' +
      '</div>';
    dom.interludeActions.innerHTML =
      '<div class="interlude-score"><span>Монеты</span><b>' + run.coins + ' ◉</b></div>' +
      '<div class="interlude-score"><span>БИТО</span><b>' + run.bito + ' / ' + BITO_MAX + '</b></div>';
  } else {
    const total = bjValue(g.hand);
    dom.interludeStage.innerHTML =
      '<div class="bj-board">' +
        '<div class="bj-head"><span>Ваша рука</span><b class="' + (total > 21 ? 'bust' : total === 21 ? 'perfect' : '') + '">' + total + '</b></div>' +
        '<div class="bj-hand">' + g.hand.map(card => cardHTML(card, { showBonus: false })).join('') + '</div>' +
        '<div class="bj-tip">' + (g.done ? 'Рука сыграна.' : total > 21 ? 'Перебор.' : total === 21 ? 'Очко!' : 'Ещё карту или хватит?') + '</div>' +
      '</div>';
    dom.interludeActions.innerHTML = g.done
      ? '<div class="interlude-score"><span>Итог</span><b>' + total + '</b></div>'
      : '<div class="action-buttons"><button class="btn btn-primary" id="interludeHit">Ещё карту</button>' +
        '<button class="btn btn-ghost" id="interludeStand">Хватит</button></div>';
  }

  dom.interludeSkip.hidden = g.done;
  dom.interludeNext.hidden = !g.done;
  persistRun('interlude', run.stage, { interlude: serializeInterlude() });
}

function skipInterlude() {
  interlude = null;
  openShop();
}
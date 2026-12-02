'use strict';

/* ============================================================
   RENDER
   ============================================================ */

function updateHud() {
  if (!run) return;
  dom.hudHp.textContent = Math.max(0, run.hp) + ' / ' + run.maxHp;
  dom.hudCoins.textContent = run.coins;
  dom.hudStage.textContent = currentScreen === 'interlude'
    ? 'Переулок'
    : currentScreen === 'shop'
      ? 'Стол ' + (run.stage + 1) + ' пройден'
      : 'Стол ' + (run.stage + 1) + ' / ' + OPPONENTS.length;
  updateSoundButtons();
}

function renderMatch() {
  if (!match) return;
  updateHud();
  renderOpponent();
  renderDeck();
  renderBattlefield();
  renderTableFooter();
  renderActionBar();
  renderHand();
  renderArtifacts();
  renderStagePath();
  renderLog();
}

function renderOpponent() {
  const o = match.opponent;
  const pct = clamp((o.hp / o.maxHp) * 100, 0, 100);
  const backs = [];
  const shown = Math.min(match.aiHand.length, 9);
  for (let i = 0; i < shown; i++) {
    backs.push('<div class="card card-back" style="transform:rotate(' + ((i - (shown - 1) / 2) * 3) + 'deg)"></div>');
  }
  dom.opponentPanel.className = 'opponent-panel' + (o.boss ? ' boss' : '');
  dom.opponentPanel.innerHTML =
    '<div class="avatar' + (o.boss ? ' boss' : '') + '">' + o.avatar + '</div>' +
    '<div class="opponent-main">' +
      '<div class="opponent-name">' + escapeHtml(o.name) + (o.boss ? '<span class="badge-boss">БОСС</span>' : '') + '</div>' +
      '<div class="opponent-title">' + escapeHtml(o.title) + '</div>' +
      '<div class="passive"><b>' + escapeHtml(o.passiveName) + ':</b> ' + escapeHtml(o.passiveDesc) + '</div>' +
    '</div>' +
    '<div class="opponent-side">' +
      '<div class="hp-row"><span class="hp-ico">♥</span><div class="hp-bar"><i style="width:' + pct + '%"></i></div><span class="hp-num">' + Math.max(0, o.hp) + ' / ' + o.maxHp + '</span></div>' +
      '<div class="opponent-hand">' + backs.join('') + '<span class="hand-count">' + match.aiHand.length + '</span></div>' +
    '</div>';
}

function renderDeck() {
  const count = match.deck.length;
  dom.deckWidget.innerHTML =
    '<div class="deck-stack' + (count ? '' : ' empty') + '">' +
      '<div class="card card-back"></div><div class="card card-back"></div><div class="card card-back"></div>' +
    '</div>' +
    '<div class="deck-meta"><b>' + count + '</b>' + (count ? 'в колоде' : 'колода пуста') + '</div>';
  dom.trumpWidget.innerHTML =
    cardHTML(match.trumpIndicator, { deck: true }) +
    '<div class="trump-meta"><b>Козырь ' + SUITS[match.trump].sym + '</b><span>' + SUITS[match.trump].name + '</span></div>';
}

function renderBattlefield() {
  if (!match.table.length) {
    let text = 'Ваш ход';
    if (match.phase === 'playerDefending') text = 'Соперник атакует';
    else if (match.phase === 'aiAttacking') text = 'Соперник ходит';
    else if (match.phase === 'resolving') text = 'Считаем взятку';
    dom.battlefield.innerHTML =
      '<div class="empty-table"><div class="ghost-card">♠</div><span>' + text + '</span></div>';
    return;
  }
  const parts = [];
  for (const entry of match.table) {
    const target = match.phase === 'playerDefending' && !entry.defense && entry.id === match.targetId;
    const clickable = match.phase === 'playerDefending' && !entry.defense && !match.busy;
    const attackOwner = entry.attacker || ((match.phase === 'playerDefending' || match.phase === 'aiAttacking') ? 'ai' : 'player');
    parts.push(
      '<div class="table-pair" data-pair-id="' + entry.id + '">' +
        cardHTML(entry.attack, {
          table: true,
          attackId: entry.id,
          target,
          clickable,
          role: clickable,
          showBonus: attackOwner === 'player',
          className: 'table-attack' + (clickable ? ' clickable' : ''),
        }) +
        (entry.defense
          ? cardHTML(entry.defense, { table: true, className: 'table-defense', showBonus: attackOwner === 'ai' })
          : '<div class="defense-slot">?</div>') +
        (entry.defense ? '<div class="pair-badge">✓</div>' : '') +
      '</div>'
    );
  }
  dom.battlefield.innerHTML = parts.join('');
}

function renderTableFooter() {
  if (match.phase === 'playerDefending') {
    const take = takePreview();
    const bits = [];
    if (take.capped) bits.push('предел ' + take.cap);
    if (take.bossBonus) bits.push((match.opponent.passive === 'heartLaw' ? 'червы +' : 'бубны +') + take.bossBonus);
    if (take.absorbed) bits.push('броня −' + take.absorbed);
    dom.tableFooter.innerHTML =
      '<div class="combo-preview"><span>Если возьмёте</span><b>−' + take.dmg + '</b><span class="mult">HP</span></div>' +
      '<div class="combo-hint">' + (bits.length ? bits.join(' · ') + '. ' : '') +
        'Броня: ' + match.armor + ' / 12. Успешная защита добавляет броню и монету.</div>';
    return;
  }
  const selectedNow = selectedCardsInHand();
  if (match.phase === 'playerThrowIn' && !selectedNow.length) {
    dom.tableFooter.innerHTML =
      '<div class="combo-hint">Заход отбит. Подкиньте карту того же достоинства — или скажите «Бито» и передайте ход.</div>';
    return;
  }
  const cards = match.table.map(t => t.attack);
  if (match.phase === 'playerAttack' || match.phase === 'playerThrowIn') cards.push(...selectedNow);
  if (!cards.length) {
    dom.tableFooter.innerHTML =
      '<div class="combo-hint">Атакуйте картой. Соперник должен отбиться старшей картой той же масти или козырем.</div>';
    return;
  }
  const base = sum(cards.map(attackPower));
  const mult = computeMultiplier(cards);
  const flat = computeFlatBonuses(cards, { preview: true });
  const dmg = Math.round(base * mult) + flat;
  const bits = [];
  const counts = {};
  cards.forEach(c => { counts[c.rank] = (counts[c.rank] || 0) + 1; });
  const pairRanks = Object.keys(counts).filter(r => counts[r] >= 2);
  if (pairRanks.length) bits.push('пара');
  const trumps = cards.filter(isTrump).length;
  if (trumps) bits.push('козыри ×' + trumps);
  if (match.bout.aiDefenses) bits.push('защиты +' + (match.bout.aiDefenses * 0.25).toFixed(2));
  if (run.bito) bits.push('БИТО +' + (run.bito * 0.05).toFixed(2));
  if (match.rageBonus) bits.push('кураж +' + match.rageBonus);
  dom.tableFooter.innerHTML =
    '<div class="combo-preview"><span>Если возьмёт</span><b>' + dmg + '</b><span class="mult">' + base + ' × ' + mult.toFixed(2) + (flat ? ' + ' + flat : '') + '</span></div>' +
    '<div class="combo-hint">' + (bits.length ? bits.join(' · ') : 'Пара и козыри усиливают удар.') + '</div>';
}

function renderActionBar() {
  if (!match) return;
  if (match.phase === 'over') {
    dom.actionBar.innerHTML = '';
    return;
  }
  if (match.busy) {
    let text = 'Секунду…';
    if (match.phase === 'aiDefending') text = 'Соперник отбивается…';
    else if (match.phase === 'aiAttacking') text = 'Соперник ходит…';
    else if (match.phase === 'resolving') text = 'Считаем взятку…';
    dom.actionBar.innerHTML = '<div class="action-hint busy"><span class="spinner"></span>' + text + '</div>';
    return;
  }
  if (match.phase === 'playerAttack' || match.phase === 'playerThrowIn') {
    const selected = selectedCardsInHand();
    const canAttack = selected.length > 0;
    const canPass = match.table.length > 0 && match.table.every(t => t.defense);
    const throwingIn = match.phase === 'playerThrowIn';
    let hint;
    if (throwingIn) {
      hint = 'Соперник отбился. Можно подкинуть карту того же достоинства — или сказать «Бито» и передать ему ход.';
    } else {
      hint = 'Выберите одну или несколько карт одного достоинства и атакуйте.';
    }
    dom.actionBar.innerHTML =
      '<div class="action-hint">' + hint + '</div>' +
      '<div class="action-buttons">' +
        '<button class="btn ' + (throwingIn ? 'btn-ghost' : 'btn-primary') + '" id="attackBtn"' + (canAttack ? '' : ' disabled') + '>' +
          (throwingIn ? 'Подкинуть' : 'Атаковать') + (selected.length ? ' · ' + selected.length : '') +
        '</button>' +
        '<button class="btn ' + (throwingIn ? 'btn-primary' : 'btn-ghost') + '" id="passBtn"' + (canPass ? '' : ' disabled') + '>' +
          (throwingIn ? 'Бито — передать ход' : 'Бито') +
        '</button>' +
      '</div>';
    return;
  }
  if (match.phase === 'playerDefending') {
    const target = getTargetAttack();
    const canBeat = target ? match.playerHand.some(c => beats(c, target.attack, 'player')) : false;
    const hint = target
      ? 'Бейте <b>' + cardLabel(target.attack) + '</b>' + (canBeat ? ' или выберите другую атаку.' : ' — нечем. Забирайте карты.')
      : 'Отбейте все карты или заберите.';
    dom.actionBar.innerHTML =
      '<div class="action-hint">' + hint + '</div>' +
      '<div class="action-buttons"><button class="btn btn-danger" id="takeBtn">Взять карты</button></div>';
    return;
  }
  dom.actionBar.innerHTML = '<div class="action-hint busy"><span class="spinner"></span>Секунду…</div>';
}

function renderHand() {
  const n = match.playerHand.length;
  const selected = selectedCardsInHand();
  const selectedRank = selected.length ? selected[0].rank : null;
  const ranks = tableRanks();
  const target = match.phase === 'playerDefending' ? getTargetAttack() : null;
  const atLimit = match.table.length + match.selected.size >= 6;
  const mid = (n - 1) / 2;
  const cards = [];

  for (let i = 0; i < n; i++) {
    const card = match.playerHand[i];
    const isSel = match.selected.has(card.id);
    let playable = false;
    let dim = false;
    if (match.phase === 'playerAttack' || match.phase === 'playerThrowIn') {
      if (isSel) {
        playable = true;
      } else if (match.busy) {
        dim = true;
      } else if (selected.length && card.rank !== selectedRank) {
        dim = true;
      } else if (!selected.length && match.table.length && !ranks.has(card.rank)) {
        dim = true;
      } else if (atLimit) {
        dim = true;
      } else {
        playable = true;
      }
    } else if (match.phase === 'playerDefending' && !match.busy) {
      if (target) {
        playable = beats(card, target.attack, 'player');
        dim = !playable;
      }
    } else {
      dim = true;
    }
    const rot = clamp((i - mid) * 3.4, -11, 11);
    const lift = Math.abs(i - mid) * 0.8;
    cards.push(cardHTML(card, {
      selected: isSel,
      playable,
      dim,
      cardId: true,
      role: true,
      showBonus: true,
      style: '--rot:' + rot.toFixed(1) + 'deg;--lift:' + lift.toFixed(1) + 'px',
    }));
  }

  const armor = match.armor ? '<span class="badge-pill armor">🛡 Броня ' + match.armor + '</span>' : '';
  const rage = match.rageBonus ? '<span class="badge-pill rage">🔥 Кураж +' + match.rageBonus + '</span>' : '';
  const bitoPips = Array.from({ length: BITO_MAX }, (_, i) =>
    '<i class="bito-pip' + (i < run.bito ? ' on' : '') + ' suit-' + (i % 4) + '"></i>'
  ).join('');
  const bitoBadge =
    '<span class="badge-pill bito-meter' + (run.bito >= BITO_MAX ? ' full' : '') + '" title="БИТО-серия: ' + run.bito + ' из ' + BITO_MAX + '. Чистый заход или оборона дают фишку, взятые карты сбрасывают серию. Пять фишек — джекпот.">' +
      '<span class="bito-label">БИТО</span><span class="bito-pips">' + bitoPips + '</span>' +
    '</span>';
  dom.handHeader.innerHTML =
    '<div class="hand-title">Ваша рука · <b>' + n + '</b> ' + cardsWord(n) + '</div>' +
    '<span class="hand-keys">1–9 · A атака · P бито · T взять</span>' +
    '<div class="hand-badges">' + bitoBadge + armor + rage + '</div>';
  dom.playerHand.innerHTML = n
    ? cards.join('')
    : '<div class="hand-empty">Рука пуста. ' + (match.deck.length ? 'Сейчас доберёте.' : 'Колода пуста — держитесь.') + '</div>';
}

function renderArtifacts() {
  if (!run) return;
  dom.artifactCount.textContent = run.artifacts.length + ' / ' + MAX_ARTIFACTS;
  if (!run.artifacts.length) {
    dom.artifactsList.innerHTML = '<div class="artifact-empty">Пока пусто. Загляните в лавку после стола.</div>';
    return;
  }
  dom.artifactsList.innerHTML = run.artifacts.map(id => {
    const a = ARTIFACT_MAP[id];
    if (!a) return '';
    return '<div class="artifact" title="' + escapeHtml(a.desc) + '">' +
      '<div class="artifact-icon">' + a.icon + '</div>' +
      '<div><div class="artifact-name">' + escapeHtml(a.name) + '</div><div class="artifact-desc">' + escapeHtml(a.desc) + '</div></div>' +
    '</div>';
  }).join('');
}

function renderStagePath() {
  if (!run) return;
  dom.stagePath.innerHTML = OPPONENTS.map((o, i) => {
    const done = i < run.stage;
    const current = i === run.stage;
    return '<div class="stage-node' + (o.boss ? ' boss' : '') + (done ? ' done' : '') + (current ? ' current' : '') + '">' +
      '<div class="stage-avatar">' + o.avatar + '</div>' +
      '<div><b>' + escapeHtml(o.name) + '</b><small>' + escapeHtml(o.title) + '</small>' +
        (o.boss ? '<span class="stage-boss">БОСС</span>' : '') +
      '</div>' +
      (done ? '<span class="stage-check">✓</span>' : '') +
    '</div>';
  }).join('');
}

function renderLog() {
  if (!match) return;
  dom.logList.innerHTML = match.log.map(entry =>
    '<div class="log-entry ' + (entry.cls || '') + '">' + escapeHtml(entry.text) + '</div>'
  ).join('');
  dom.logList.scrollTop = dom.logList.scrollHeight;
}

function logLine(text, cls = '') {
  if (!match) return;
  match.log.push({ text, cls });
  if (match.log.length > 80) match.log.shift();
  if (dom.logLive) dom.logLive.textContent = text;
  if (currentScreen === 'match') renderLog();
}

function cardHTML(card, opts = {}) {
  if (!card) return '';
  if (opts.back) {
    return '<div class="card card-back ' + (opts.className || '') + '" style="' + (opts.style || '') + '"></div>';
  }
  const suit = SUITS[card.suit];
  const classes = ['card', suit.color, 'suit-' + card.suit];
  if (match && card.suit === match.trump) classes.push('is-trump');
  if (opts.table) classes.push('table-card');
  if (opts.deck) classes.push('deck-card');
  if (opts.selected) classes.push('selected');
  if (opts.dim) classes.push('dim');
  if (opts.playable) classes.push('playable');
  if (opts.target) classes.push('target');
  if (opts.clickable) classes.push('clickable');
  if (opts.className) classes.push(opts.className);
  const attrs = [];
  if (opts.style) attrs.push('style="' + opts.style + '"');
  if (opts.cardId) attrs.push('data-card-id="' + card.id + '"');
  if (opts.attackId) attrs.push('data-attack-id="' + opts.attackId + '"');
  if (opts.role) {
    attrs.push('role="button" tabindex="0"');
    attrs.push('aria-label="' + escapeHtml(cardLabel(card)) + (match && card.suit === match.trump ? ', козырь' : '') + '"');
  }
  if (opts.cardId || opts.selected) {
    attrs.push('aria-pressed="' + (opts.selected ? 'true' : 'false') + '"');
  }
  if (opts.dim) attrs.push('aria-disabled="true"');
  attrs.push('title="' + escapeHtml(cardLabel(card)) + (match && card.suit === match.trump ? ' · козырь' : '') + '"');
  const shownBonus = opts.showBonus
    ? (card.bonus || 0) + (run?.upgrades?.suitBonus?.[card.suit] || 0)
    : 0;
  return '<div class="' + classes.join(' ') + '" ' + attrs.join(' ') + '>' +
    '<div class="corner top"><span class="rank">' + RANK_LABEL[card.rank] + '</span><span class="suit">' + suit.sym + '</span></div>' +
    '<div class="center-suit">' + suit.sym + '</div>' +
    '<div class="corner bottom"><span class="rank">' + RANK_LABEL[card.rank] + '</span><span class="suit">' + suit.sym + '</span></div>' +
    (shownBonus ? '<div class="card-bonus">+' + shownBonus + '</div>' : '') +
  '</div>';
}
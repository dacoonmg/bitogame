'use strict';

/* ============================================================
   SHOP
   ============================================================ */

function openShop(restoredShop) {
  if (!run) return;
  closeModal();
  shop = restoredShop || generateShop();
  showScreen('shop');
  renderShop();
}

function generateShop() {
  const unowned = shuffle(availableArtifacts().filter(a => !run.artifacts.includes(a.id)));
  const artifacts = unowned.slice(0, 3).map(a => ({ ...a, sold: false }));
  return {
    artifacts,
    services: generateServices(),
    rerolls: 0,
  };
}

function generateServices() {
  const candidates = [];
  if (run.hp < run.maxHp) {
    candidates.push({ id: 'heal', kind: 'heal', name: 'Самогон и закуска', icon: '🍶', desc: 'Восстановить 8 HP.', price: 4 });
  }
  candidates.push({ id: 'maxhp', kind: 'maxhp', name: 'Крепкий сон', icon: '🛏️', desc: '+5 к максимуму HP и восстановить 5.', price: 6 });
  if (run.handSize < 8) {
    candidates.push({ id: 'hand', kind: 'hand', name: 'Широкая ладонь', icon: '🖐️', desc: '+1 карта в руке (максимум 8).', price: 8 });
  }
  for (let suit = 0; suit < 4; suit++) {
    if (run.upgrades.suitBonus[suit] < 3) {
      candidates.push({
        id: 'sharpen_' + suit,
        kind: 'sharpen',
        suit,
        name: 'Заточка: ' + SUITS[suit].name,
        icon: SUITS[suit].sym,
        desc: '+1 к урону ваших карт масти ' + SUITS[suit].name + '.',
        price: 5,
      });
    }
  }
  if (run.upgrades.trumpBonus < 3) {
    candidates.push({ id: 'trump_lacquer', kind: 'trump_lacquer', name: 'Козырный лак', icon: '♛', desc: '+1 к урону вашими козырями.', price: 5 });
  }
  if (run.deck.some(c => c.rank === 6) && run.deck.length > 20) {
    candidates.push({ id: 'remove_sixes', kind: 'remove_sixes', name: 'Чистка колоды', icon: '✂️', desc: 'Убрать все шестёрки из колоды.', price: 3 });
  }
  if (run.deck.length < 40) {
    candidates.push({ id: 'add_ace', kind: 'add_ace', name: 'Туз в рукав', icon: '🂡', desc: 'Добавить случайного туза в колоду.', price: 5 });
  }

  const shuffled = shuffle(candidates.slice());
  const picked = shuffled.slice(0, 3);
  const hasRecovery = picked.some(s => s.kind === 'heal' || s.kind === 'maxhp');
  if (!hasRecovery && run.hp < run.maxHp * 0.55) {
    const recovery = candidates.find(s => s.kind === 'heal') || candidates.find(s => s.kind === 'maxhp');
    if (recovery && !picked.includes(recovery)) {
      if (picked.length >= 3) picked[picked.length - 1] = recovery;
      else picked.push(recovery);
    }
  }
  return picked.map(s => ({ ...s, sold: false }));
}

function renderShop() {
  if (!run || !shop) return;
  persistRun('shop', run.stage, { shop: serializeShop() });
  updateHud();
  dom.shopCoins.textContent = run.coins;
  const next = OPPONENTS[run.stage + 1];
  dom.shopSubtitle.textContent =
    'Стол ' + (run.stage + 1) + ' из ' + OPPONENTS.length + ' пройден. ' +
    'В лавке пахнет чифиром и краплёными картами. У вас ' + run.coins + ' ' + coinsWord(run.coins) + '.';

  if (!shop.artifacts.length) {
    dom.shopArtifacts.innerHTML = '<div class="inv-empty">Все артефакты уже у вас. Неплохо для дурака.</div>';
  } else {
    dom.shopArtifacts.innerHTML = shop.artifacts.map((a, i) => {
      const full = run.artifacts.length >= MAX_ARTIFACTS;
      const poor = run.coins < a.price;
      const disabled = a.sold || full || poor;
      const label = a.sold ? 'Куплено' : full ? 'Нет места' : poor ? 'Дорого' : 'Купить';
      const rarityClass = a.rarity === 'rare' ? ' rare' : a.rarity === 'epic' ? ' epic' : '';
      const rarityLabel = a.rarity === 'rare' ? 'редкий' : a.rarity === 'epic' ? 'эпический' : 'обычный';
      return '<div class="shop-item' + rarityClass + (a.sold ? ' sold' : '') + '">' +
        '<div class="shop-item-top"><div class="shop-icon">' + a.icon + '</div>' +
          '<div><h4>' + escapeHtml(a.name) + '</h4><div class="rarity">' + rarityLabel + '</div></div></div>' +
        '<p>' + escapeHtml(a.desc) + '</p>' +
        '<div class="shop-buy"><span class="shop-price">' + a.price + ' ◉</span>' +
          '<button class="btn btn-ghost" data-buy-artifact="' + i + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button></div>' +
      '</div>';
    }).join('');
  }

  dom.shopServices.innerHTML = shop.services.map((s, i) => {
    const poor = run.coins < s.price;
    const disabled = s.sold || poor;
    const label = s.sold ? 'Куплено' : poor ? 'Дорого' : 'Взять';
    return '<div class="shop-item' + (s.sold ? ' sold' : '') + '">' +
      '<div class="shop-item-top"><div class="shop-icon">' + s.icon + '</div>' +
        '<div><h4>' + escapeHtml(s.name) + '</h4><div class="rarity">услуга</div></div></div>' +
      '<p>' + escapeHtml(s.desc) + '</p>' +
      '<div class="shop-buy"><span class="shop-price">' + s.price + ' ◉</span>' +
        '<button class="btn btn-ghost" data-buy-service="' + i + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button></div>' +
    '</div>';
  }).join('');

  if (!run.artifacts.length) {
    dom.shopInventory.innerHTML = '<div class="inv-empty">Инвентарь пуст. Самое время это исправить.</div>';
  } else {
    dom.shopInventory.innerHTML = run.artifacts.map(id => {
      const a = ARTIFACT_MAP[id];
      if (!a) return '';
      return '<div class="inv-chip" title="' + escapeHtml(a.desc) + '">' +
        '<span class="ico">' + a.icon + '</span><b>' + escapeHtml(a.name) + '</b>' +
        '<button class="inv-sell" data-sell-artifact="' + a.id + '">+2 ◉</button>' +
      '</div>';
    }).join('');
  }

  dom.shopNext.innerHTML = next
    ? 'Следующий стол: <b>' + escapeHtml(next.name) + '</b> — ' + escapeHtml(next.title) + '.<br>' + escapeHtml(next.passiveName) + ': ' + escapeHtml(next.passiveDesc)
    : 'Впереди только Король. И его бубны.';
  const rerollCost = 2 + (shop.rerolls || 0);
  dom.rerollBtn.disabled = run.coins < rerollCost;
  dom.rerollBtn.textContent = 'Реролл · ' + rerollCost + ' ◉';
  dom.nextStageBtn.textContent = next ? 'К следующему столу →' : 'К финалу →';
}

function buyArtifact(index) {
  if (!shop || !run) return;
  const offer = shop.artifacts[index];
  if (!offer || offer.sold) return;
  if (run.artifacts.length >= MAX_ARTIFACTS) {
    showToast('Все 6 слотов заняты. Продайте что-нибудь.', 'error');
    return;
  }
  if (run.coins < offer.price) {
    showToast('Не хватает монет.', 'error');
    sfx('error');
    return;
  }
  run.coins -= offer.price;
  run.artifacts.push(offer.id);
  offer.sold = true;
  sfx('coin');
  showToast('Куплено: ' + offer.name, 'good');
  renderShop();
}

function buyService(index) {
  if (!shop || !run) return;
  const offer = shop.services[index];
  if (!offer || offer.sold) return;
  if (run.coins < offer.price) {
    showToast('Не хватает монет.', 'error');
    sfx('error');
    return;
  }
  run.coins -= offer.price;
  offer.sold = true;

  if (offer.kind === 'heal') {
    const healed = healPlayer(8);
    showToast('Восстановлено ' + healed + ' HP.', 'good');
  } else if (offer.kind === 'maxhp') {
    run.maxHp += 5;
    const healed = healPlayer(5);
    showToast('Максимум HP +5. Восстановлено ' + healed + '.', 'good');
  } else if (offer.kind === 'hand') {
    run.handSize = Math.min(8, run.handSize + 1);
    showToast('Теперь в руке ' + run.handSize + ' карт.', 'good');
  } else if (offer.kind === 'sharpen') {
    run.upgrades.suitBonus[offer.suit]++;
    showToast('Ваши карты масти ' + SUITS[offer.suit].name + ' заточены.', 'good');
  } else if (offer.kind === 'trump_lacquer') {
    run.upgrades.trumpBonus++;
    showToast('Козыри стали сильнее.', 'good');
  } else if (offer.kind === 'remove_sixes') {
    const before = run.deck.length;
    run.deck = run.deck.filter(c => c.rank !== 6);
    showToast('Из колоды убрано ' + (before - run.deck.length) + ' шестёрок.', 'good');
  } else if (offer.kind === 'add_ace') {
    const suit = rnd(4);
    run.deck.push(makeCard(suit, 14));
    showToast('В колоде появился туз ' + SUITS[suit].sym + '.', 'good');
  }
  sfx('coin');
  renderShop();
}

function sellArtifact(id) {
  if (!run) return;
  const idx = run.artifacts.indexOf(id);
  if (idx < 0) return;
  const artifact = ARTIFACT_MAP[id];
  run.artifacts.splice(idx, 1);
  run.coins += 2;
  run.stats.coinsEarned += 2;
  sfx('coin');
  showToast('Продано: ' + (artifact ? artifact.name : 'артефакт') + '. +2 ◉', 'good');
  renderShop();
}

function rerollShop() {
  if (!run || !shop) return;
  const cost = 2 + (shop.rerolls || 0);
  if (run.coins < cost) {
    showToast('Реролл стоит ' + cost + ' ◉.', 'error');
    sfx('error');
    return;
  }
  run.coins -= cost;
  const rerolls = (shop.rerolls || 0) + 1;
  shop = generateShop();
  shop.rerolls = rerolls;
  sfx('card');
  renderShop();
}

function nextStage() {
  if (!run) return;
  const next = run.stage + 1;
  if (next >= OPPONENTS.length) {
    completeRun(true, 750);
    return;
  }
  startMatch(next);
}

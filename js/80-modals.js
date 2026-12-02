'use strict';

/* ============================================================
   MODALS / END SCREEN
   ============================================================ */

const MODAL_FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function focusModalStart() {
  const items = $$(MODAL_FOCUSABLE, dom.modalBox);
  const target = items.find(el => !el.classList.contains('modal-close')) || items[0] || dom.modalBox;
  if (!target || typeof target.focus !== 'function') return;
  try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
}
function openModal(html, opts = {}) {
  const closable = opts.closable !== false;
  const wasOpen = !dom.modalRoot.classList.contains('hidden');
  if (!wasOpen) modalReturnFocus = document.activeElement;
  dom.modalBox.innerHTML =
    (closable ? '<button class="modal-close" data-close-modal aria-label="Закрыть">×</button>' : '') + html;
  dom.modalRoot.classList.remove('hidden');
  dom.modalRoot.setAttribute('aria-hidden', 'false');
  dom.modalRoot.dataset.locked = closable ? '' : '1';
  document.body.style.overflow = 'hidden';
  focusModalStart();
}

function closeModal() {
  const wasOpen = !dom.modalRoot.classList.contains('hidden');
  const returnTo = wasOpen ? modalReturnFocus : null;
  if (wasOpen) modalReturnFocus = null;
  dom.modalRoot.classList.add('hidden');
  dom.modalRoot.setAttribute('aria-hidden', 'true');
  dom.modalRoot.dataset.locked = '';
  dom.modalBox.innerHTML = '';
  document.body.style.overflow = '';
  if (returnTo && document.contains(returnTo) && typeof returnTo.focus === 'function') {
    try { returnTo.focus({ preventScroll: true }); } catch (e) { returnTo.focus(); }
  }
}

function showRules() {
  openModal(
    '<h2>Как играть</h2>' +
    '<p>«БИТО» — это дурак, пересобранный в рогалик. Шесть столов, три босса, переулки с азартными играми и серия БИТО. Одна жизнь, одна колода, один шанс не оказаться дураком.</p>' +
    '<div class="rules-grid">' +
      '<div class="rules-card"><b>Атака</b><span>Выберите одну или несколько карт одного достоинства. Соперник должен отбиться картой старше той же масти или козырем.</span></div>' +
      '<div class="rules-card"><b>Защита</b><span>Бейте карту старшей той же масти или козырем. Не можете — забирайте карты и теряйте HP, но не больше трёх четвертей запаса.</span></div>' +
      '<div class="rules-card"><b>Броня</b><span>Каждая успешная защита даёт 1 броню (до 12). Броня съедает урон, когда вы забираете карты.</span></div>' +
      '<div class="rules-card"><b>Давление</b><span>Первая успешная защита соперника за заход наносит ему 2 урона, каждая следующая — 1. Даже если он отбился, ему больно.</span></div>' +
      '<div class="rules-card"><b>БИТО-серия</b><span>Чистый заход или чистая оборона без взятых карт дают фишку. Каждая фишка усиливает ваши атаки на 5%, а пять фишек открывают джекпот. Взяли карты — серия сгорела.</span></div>' +
      '<div class="rules-card"><b>Переулки</b><span>После 1-го, 3-го и 5-го стола — передышка: напёрстки или очко. Победа приносит монеты и фишку БИТО.</span></div>' +
    '</div>' +
    '<h3>Урон и комбо</h3>' +
    '<ul>' +
      '<li>Когда соперник забирает карты, он получает урон, равный сумме ваших атакующих карт.</li>' +
      '<li>Пара, тройка и козыри усиливают удар. Каждая защита соперника в розыгрыше добавляет +0.25 к множителю.</li>' +
      '<li>Когда вы забираете, теряете половину суммы атак, но не больше трёх четвертей максимума HP. Броня и артефакты могут смягчить удар.</li>' +
    '</ul>' +
    '<h3>Дурак</h3>' +
    '<ul>' +
      '<li>Если колода опустела и у соперника после розыгрыша не осталось карт — он дурак и получает 8 урона. Если у вас — наоборот.</li>' +
      '<li>После этого идёт новая раздача. Здоровье и артефакты сохраняются.</li>' +
    '</ul>' +
    '<h3>Боссы</h3>' +
    '<ul>' +
      '<li><b>Лёха Шулер</b> — краплёные козыри и один туз в рукаве: первый смертельный удар он переживает с 1 HP.</li>' +
      '<li><b>Королева Червей</b> — червы бьют больнее, а после отбитого захода она лечится.</li>' +
      '<li><b>Король Бубей</b> — каждая бубна в его атаке усиливает урон. Финальный экзамен.</li>' +
    '</ul>' +
    '<h3>Лавка</h3>' +
    '<ul>' +
      '<li>После каждого стола открывается лавка. Артефакты дают пассивные бонусы, услуги улучшают колоду и здоровье.</li>' +
      '<li>Заточка масти добавляет +1 к урону ваших карт этой масти. Соперник бонус не получает.</li>' +
      '<li>Монеты дают успешные защиты, карты, забранные соперником, и победы. Артефакты можно продавать.</li>' +
    '</ul>' +
    '<h3>Управление</h3>' +
    '<p>Клик по карте — выбрать или отбить. <b>1–9</b> — выбрать карту, <b>A</b> — атаковать, <b>P</b> — бито, <b>T</b> — взять. <b>Esc</b> — закрыть окно.</p>' +
    '<div class="modal-actions"><button class="btn btn-primary" data-close-modal>Понятно</button></div>',
    { closable: true }
  );
}

function requestNewRun() {
  const save = readSave();
  if (save && currentScreen === 'start') {
    openModal(
      '<h2>Начать новый забег?</h2>' +
      '<p>Сохранённый забег (' + saveScreenLabel(save) + ', ' + save.run.hp + ' HP) будет перезаписан. Артефакты и монеты сгорят.</p>' +
      '<div class="modal-actions">' +
        '<button class="btn btn-ghost" data-close-modal>Отмена</button>' +
        '<button class="btn btn-danger" id="confirmNewRunBtn">Начать заново</button>' +
      '</div>',
      { closable: true }
    );
    return;
  }
  startRun();
}

function continueRun() {
  const rawSave = readRawStorage(SAVE_KEY);
  const save = rawSave ? parseSave(rawSave) : null;
  if (!save) {
    renderMenu();
    if (rawSave) showToast('Сохранение повреждено. Оно оставлено в localStorage для восстановления.', 'error');
    return;
  }
  loadMeta();
  const restored = hydrateRun(save);
  if (!restored) {
    renderMenu();
    showToast('Сохранение повреждено. Оно оставлено в localStorage для восстановления.', 'error');
    return;
  }
  initAudio();
  run = restored;
  if (!Number.isInteger(run.seed)) run.seed = generateSeed();
  setSeed(run.seed);
  if (Number.isInteger(run.rngState)) rngState = run.rngState >>> 0;
  if (!run.runId) run.runId = generateRunId();
  match = null;
  shop = null;
  interlude = null;
  tableSeq = 0;
  if (save.ended) {
    const win = save.win === true;
    const award = awardRunTokens(run);
    if (!award.ok) {
      showToast('Не удалось начислить жетоны. Забег сохранён — попробуйте ещё раз.', 'error');
      showEndScreen(win, { keepSave: true });
      return;
    }
    clearSave();
    showEndScreen(win, { keepSave: true });
    return;
  }
  if (save.screen === 'shop') {
    openShop(restoreShop(save.shop));
    return;
  }
  if (save.screen === 'interlude') {
    resumeInterlude(save);
    return;
  }
  if (save.screen === 'result') {
    if (run.stage >= OPPONENTS.length - 1) {
      const award = awardRunTokens(run);
      if (!award.ok) {
        showToast('Не удалось начислить жетоны. Забег сохранён — попробуйте ещё раз.', 'error');
        showEndScreen(true, { keepSave: true });
        return;
      }
      clearSave();
      showEndScreen(true, { keepSave: true });
    } else if (INTERLUDE_AFTER.has(run.stage)) openInterlude();
    else openShop();
    return;
  }
  startMatch(save.stage);
}

function recordRunEnd(win) {
  if (!run || run.recorded) return;
  run.recorded = true;
  const rec = readRecords();
  if (win) rec.wins++;
  rec.bestStage = Math.max(rec.bestStage, Math.min(OPPONENTS.length, run.stage + 1));
  rec.bestDamage = Math.max(rec.bestDamage, run.stats.damageDealt);
  rec.bestCoins = Math.max(rec.bestCoins, run.stats.coinsEarned);
  writeRecords(rec);
}

function exitToMenu() {
  if (run && run.hp > 0) {
    if (currentScreen === 'shop' && shop) {
      persistRun('shop', run.stage, { shop: serializeShop() });
    } else if (currentScreen === 'interlude' && interlude) {
      persistRun('interlude', run.stage, { interlude: serializeInterlude() });
    } else if (match && match.ended && match.phase === 'over') {
      if (run.stage < OPPONENTS.length - 1) persistRun('result', run.stage);
    } else {
      persistRun('match', run.stage);
    }
  }
  goMenu();
}

function openPauseMenu() {
  if (!run || (currentScreen !== 'match' && currentScreen !== 'shop' && currentScreen !== 'interlude')) return;
  const onBreak = currentScreen === 'shop' || currentScreen === 'interlude';
  openModal(
    '<h2>Меню</h2>' +
    '<p>Стол ' + (run.stage + 1) + ' из ' + OPPONENTS.length + '. ' +
      (onBreak
        ? 'Перерыв не вечен. Следующий стол уже ждёт.'
        : 'Забег можно сохранить и вернуться к нему из главного меню. Незаконченный стол начнётся с новой раздачи.') +
    '</p>' +
    '<div class="pause-actions">' +
      '<button class="btn btn-primary" id="pauseResumeBtn">Продолжить</button>' +
      '<button class="btn btn-ghost" id="pauseRulesBtn">Правила</button>' +
      '<button class="btn btn-ghost" id="pauseSettingsBtn">Настройки</button>' +
      '<button class="btn btn-ghost" id="pauseMenuBtn">В главное меню</button>' +
    '</div>',
    { closable: true }
  );
}

function showSettings() {
  const save = readSave();
  const rec = readRecords();
  const canResetSave = currentScreen === 'start';
  const saveBackup = hasSaveBackup();
  const metaBackup = hasMetaBackup();
  openModal(
    '<h2>Настройки</h2>' +
    '<p>Звук, движение и сохранённые данные. Всё хранится только в этом браузере.</p>' +
    '<div class="settings-list">' +
      '<div class="settings-row"><div><b>Звук</b><span>Клики, карты, монеты и победы.</span></div>' +
        '<button class="btn btn-ghost" id="settingsSoundBtn">' + (soundOn ? 'Включён' : 'Выключен') + '</button></div>' +
      '<div class="settings-row"><div><b>Анимации</b><span>Тряска экрана, полёт карт и конфетти. Системная настройка тоже учитывается.</span></div>' +
        '<button class="btn btn-ghost" id="settingsMotionBtn">' + motionLabel() + '</button></div>' +
    '</div>' +
    '<div class="settings-danger">' +
      '<h3>Данные</h3>' +
      '<div class="settings-list">' +
        '<div class="settings-row"><div><b>Сохранённый забег</b><span>' +
          (save
            ? (canResetSave ? saveScreenLabel(save) + ' · ' + save.run.hp + ' HP · ' + save.run.coins + ' ◉' : 'Обновляется автоматически во время забега')
            : 'Нет сохранения') +
        '</span></div><button class="btn btn-ghost" id="resetSaveBtn"' + (save && canResetSave ? '' : ' disabled') + '>Удалить</button></div>' +
        '<div class="settings-row"><div><b>Резервное сохранение</b><span>' + (saveBackup ? 'Есть копия предыдущего сохранения.' : 'Копии пока нет.') + '</span></div>' +
          '<button class="btn btn-ghost" id="restoreSaveBtn"' + (saveBackup && canResetSave ? '' : ' disabled') + '>Восстановить</button></div>' +
        '<div class="settings-row"><div><b>Резерв мета-прогресса</b><span>' + (metaBackup ? 'Есть копия предыдущей меты.' : 'Копии пока нет.') + '</span></div>' +
          '<button class="btn btn-ghost" id="restoreMetaBtn"' + (metaBackup && canResetSave ? '' : ' disabled') + '>Восстановить</button></div>' +
        '<div class="settings-row"><div><b>Рекорды</b><span>' + rec.runs + ' ' + plural(rec.runs, 'забег', 'забега', 'забегов') + ' · ' + rec.wins + ' ' + plural(rec.wins, 'победа', 'победы', 'побед') + '</span></div>' +
          '<button class="btn btn-ghost" id="resetRecordsBtn"' + (rec.runs || rec.wins ? '' : ' disabled') + '>Сбросить</button></div>' +
      '</div>' +
    '</div>' +
    '<div class="modal-actions"><button class="btn btn-primary" data-close-modal>Готово</button></div>',
    { closable: true }
  );
}

function showRunInfo() {
  if (!run) return;
  const stages = OPPONENTS.map((o, i) => {
    const done = i < run.stage;
    const current = i === run.stage;
    return '<div class="run-info-stage' + (o.boss ? ' boss' : '') + (done ? ' done' : '') + (current ? ' current' : '') + '">' +
      '<span class="stage-avatar">' + o.avatar + '</span>' +
      '<b>' + escapeHtml(o.name) + '</b>' +
      '<small>' + (done ? 'пройден' : current ? 'сейчас' : 'впереди') + '</small>' +
    '</div>';
  }).join('');
  const artifacts = run.artifacts.length
    ? run.artifacts.map(id => {
      const a = ARTIFACT_MAP[id];
      if (!a) return '';
      return '<div class="artifact"><div class="artifact-icon">' + a.icon + '</div><div><div class="artifact-name">' + escapeHtml(a.name) + '</div><div class="artifact-desc">' + escapeHtml(a.desc) + '</div></div></div>';
    }).join('')
    : '<div class="inv-empty">Артефактов пока нет.</div>';
  const log = match?.log?.length
    ? match.log.slice(-12).map(entry => '<div class="log-entry ' + (entry.cls || '') + '">' + escapeHtml(entry.text) + '</div>').join('')
    : '<div class="inv-empty">Бой ещё не начался.</div>';
  openModal(
    '<h2>Мой забег</h2>' +
    '<p>Стол ' + (run.stage + 1) + ' из ' + OPPONENTS.length + '. ' +
      (match ? escapeHtml(match.opponent.name) + ' · ' + Math.max(0, match.opponent.hp) + ' / ' + match.opponent.maxHp + ' HP' : 'Стол ещё не начался.') +
    '</p>' +
    '<div class="run-info-stats">' +
      '<span><b>' + run.hp + ' / ' + run.maxHp + '</b> HP</span>' +
      '<span><b>' + run.coins + '</b> ◉</span>' +
      '<span><b>' + run.bito + ' / ' + BITO_MAX + '</b> БИТО</span>' +
    '</div>' +
    '<h3>Столы</h3><div class="run-info-stages">' + stages + '</div>' +
    '<h3>Артефакты</h3><div class="artifacts-list">' + artifacts + '</div>' +
    '<h3>Хроника</h3><div class="log-list run-info-log">' + log + '</div>' +
    '<div class="modal-actions"><button class="btn btn-primary" data-close-modal>Закрыть</button></div>',
    { closable: true }
  );
}

function showRecords() {
  const rec = readRecords();
  openModal(
    '<h2>Рекорды</h2>' +
    '<p>Лучшие результаты за всё время. Рекорды не зависят от сохранённого забега.</p>' +
    '<div class="result-stats">' +
      '<div class="result-stat"><b>' + (rec.bestStage ? rec.bestStage + ' / ' + OPPONENTS.length : '—') + '</b><span>лучший стол</span></div>' +
      '<div class="result-stat"><b>' + rec.wins + '</b><span>' + plural(rec.wins, 'победа', 'победы', 'побед') + '</span></div>' +
      '<div class="result-stat"><b>' + rec.runs + '</b><span>' + plural(rec.runs, 'забег', 'забега', 'забегов') + '</span></div>' +
      '<div class="result-stat"><b>' + rec.bestDamage + '</b><span>лучший урон</span></div>' +
      '<div class="result-stat"><b>' + rec.bestCoins + ' ◉</b><span>лучшие монеты</span></div>' +
      '<div class="result-stat"><b>' + OPPONENTS.length + '</b><span>столов в забеге</span></div>' +
    '</div>' +
    '<div class="modal-actions"><button class="btn btn-primary" data-close-modal>Закрыть</button></div>',
    { closable: true }
  );
}

function showAbout() {
  openModal(
    '<h2>Об игре</h2>' +
    '<p>«БИТО» — короткий карточный рогалик, собранный из русского дурака и любви к рискованным множителям. Шесть соперников, тридцать шесть карт, пятнадцать артефактов и одна жизнь.</p>' +
    '<div class="about-quote">«Дурак — это не приговор. Это стартовая позиция.»<small>Петрович, пенсионер со стажем</small></div>' +
    '<div class="rules-grid">' +
      '<div class="rules-card"><b>Дурак + рогалик</b><span>Классические атаки, защиты и «бито» превращаются в короткие дуэли на HP.</span></div>' +
      '<div class="rules-card"><b>Стол за столом</b><span>После победы — лавка. Артефакты и улучшения остаются до конца забега.</span></div>' +
      '<div class="rules-card"><b>Без установки</b><span>Ни сборки, ни зависимостей. Открывается прямо в браузере, даже без интернета.</span></div>' +
      '<div class="rules-card"><b>Вдохновение</b><span>Balatro, дурак и немного чифира в лавке Шулера.</span></div>' +
    '</div>' +
    '<div class="modal-actions"><button class="btn btn-primary" data-close-modal>Понятно</button></div>',
    { closable: true }
  );
}

function toggleMotion() {
  reduceMotion = !reduceMotion;
  applyMotionClass();
  savePrefs();
}

function confirmRestart() {
  openModal(
    '<h2>Начать заново?</h2>' +
    '<p>Текущий забег, артефакты и монеты сгорят. Колода перемешается, Петрович снова будет щуриться.</p>' +
    '<div class="modal-actions">' +
      '<button class="btn btn-ghost" id="cancelRestartBtn">Отмена</button>' +
      '<button class="btn btn-danger" id="confirmRestartBtn">Сжечь забег</button>' +
    '</div>',
    { closable: true }
  );
}

function openMatchResult(reward) {
  if (!match) return;
  const o = match.opponent;
  const hasInterlude = INTERLUDE_AFTER.has(run.stage);
  openModal(
    '<h2>' + (o.boss ? 'Босс повержен' : 'Стол пройден') + '</h2>' +
    '<p>' + escapeHtml(o.name) + ' ' + (o.female ? 'осталась' : 'остался') + ' в дураках. ' +
      (hasInterlude ? 'Впереди короткая передышка в переулке — и лавка Шулера.' : 'Самое время заглянуть в лавку Шулера.') + '</p>' +
    '<div class="result-stats">' +
      '<div class="result-stat"><b>' + match.stats.damageDealt + '</b><span>нанесено</span></div>' +
      '<div class="result-stat"><b>' + match.stats.damageTaken + '</b><span>получено</span></div>' +
      '<div class="result-stat"><b>+' + reward + ' ◉</b><span>награда</span></div>' +
    '</div>' +
    '<div class="modal-actions"><button class="btn btn-primary" id="' + (hasInterlude ? 'toInterludeBtn' : 'toShopBtn') + '">' +
      (hasInterlude ? 'В переулок →' : 'В лавку →') +
    '</button></div>',
    { closable: false }
  );
}

function showEndScreen(win, opts = {}) {
  closeModal();
  if (!run) return;
  if (!opts.keepSave) clearSave();
  recordRunEnd(win);
  showScreen('end');
  dom.endIcon.textContent = win ? '👑' : '🃏';
  dom.endKicker.textContent = win ? 'Забег пройден' : 'Забег окончен';
  dom.endTitle.textContent = win ? 'Вы не дурак' : 'Вас оставили в дураках';
  dom.endText.textContent = win
    ? 'Шесть столов, тридцать шесть карт и один Король Бубей. Вы вышли из-за стола с короной.'
    : (match?.opponent?.name || 'Соперник') + ' ' + (match?.opponent?.female ? 'оказалась' : 'оказался') + ' крепче. Колода уже ждёт новую партию.';
  dom.endStats.innerHTML =
    '<div class="end-stat"><b>' + run.wins + ' / ' + OPPONENTS.length + '</b><span>столов</span></div>' +
    '<div class="end-stat"><b>' + run.stats.damageDealt + '</b><span>урона нанесено</span></div>' +
    '<div class="end-stat"><b>' + run.stats.damageTaken + '</b><span>урона получено</span></div>' +
    '<div class="end-stat"><b>' + run.stats.coinsEarned + '</b><span>монет собрано</span></div>';

  if (win) {
    if (motionReduced()) {
      dom.endConfetti.innerHTML = '';
    } else {
      const colors = ['#e8c56a', '#f4ead2', '#6fcf8b', '#c9463d', '#6aa7d8'];
      const pieces = [];
      for (let i = 0; i < 55; i++) {
        const color = pick(colors);
        const left = nextRandom() * 100;
        const dur = 2.8 + nextRandom() * 2.6;
        const delay = nextRandom() * 2.2;
        const size = 5 + nextRandom() * 7;
        pieces.push('<i style="left:' + left + '%;background:' + color + ';--dur:' + dur.toFixed(2) + 's;--delay:' + delay.toFixed(2) + 's;width:' + size.toFixed(1) + 'px;height:' + (size * 1.7).toFixed(1) + 'px"></i>');
      }
      dom.endConfetti.innerHTML = pieces.join('');
    }
    sfx('win');
  } else {
    dom.endConfetti.innerHTML = '';
    sfx('lose');
  }
}

function goMenu() {
  closeModal();
  match = null;
  run = null;
  shop = null;
  interlude = null;
  showScreen('start');
  renderMenu();
}

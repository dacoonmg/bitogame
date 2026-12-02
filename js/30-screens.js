'use strict';

/* ---------- Screens & run ---------- */
function updateSoundButtons() {
  const icon = soundOn ? '♪' : '×';
  if (dom.hudMute) {
    dom.hudMute.classList.toggle('off', !soundOn);
    dom.hudMute.textContent = icon;
  }
  if (dom.menuSoundBtn) {
    dom.menuSoundBtn.classList.toggle('off', !soundOn);
    dom.menuSoundBtn.textContent = icon;
    dom.menuSoundBtn.title = soundOn ? 'Выключить звук' : 'Включить звук';
  }
}

function renderMenu() {
  const save = readSave();
  const rec = readRecords();

  if (dom.continueBtn) {
    dom.continueBtn.hidden = !save;
    if (save) {
      dom.continueMeta.textContent =
        saveScreenLabel(save) + ' · ' + Math.max(0, save.run.hp) + ' / ' + save.run.maxHp + ' HP · ' + save.run.coins + ' ◉';
      dom.startBtn.classList.remove('btn-primary');
      dom.startBtn.classList.add('btn-secondary');
      dom.startBtn.title = 'Сохранённый забег будет перезаписан';
    } else {
      dom.startBtn.classList.add('btn-primary');
      dom.startBtn.classList.remove('btn-secondary');
      dom.startBtn.title = '';
    }
  }

  if (dom.menuSaveInfo) {
    if (save) {
      dom.menuSaveInfo.innerHTML =
        'Сохранён забег: <b>' + saveScreenLabel(save) + '</b> · ' +
        save.run.artifacts.length + ' ' + plural(save.run.artifacts.length, 'артефакт', 'артефакта', 'артефактов') +
        ' · ' + save.run.coins + ' ◉';
    } else {
      dom.menuSaveInfo.textContent = 'Одна жизнь. Шесть столов. Новый забег начинается с чистого листа.';
    }
  }

  if (dom.menuRecords) {
    const bestStage = rec.bestStage ? rec.bestStage + ' / ' + OPPONENTS.length : '—';
    dom.menuRecords.innerHTML =
      '<div class="menu-records-head"><span>Рекорды</span><span class="menu-records-kicker">за всё время</span></div>' +
      '<div class="menu-records-grid">' +
        '<div><b>' + bestStage + '</b><span>лучший стол</span></div>' +
        '<div><b>' + rec.wins + '</b><span>' + plural(rec.wins, 'победа', 'победы', 'побед') + '</span></div>' +
        '<div><b>' + rec.bestDamage + '</b><span>лучший урон</span></div>' +
      '</div>' +
      '<div class="menu-records-foot">' +
        (rec.runs
          ? 'Забегов: ' + rec.runs + ' · Монет за лучший: ' + rec.bestCoins + ' ◉'
          : 'Забегов пока нет. Первый — ваш.') +
      '</div>';
  }

  updateSoundButtons();
}

function showScreen(name) {
  currentScreen = name;
  $$('.screen').forEach(el => el.classList.remove('active'));
  const screen = $('#screen-' + name);
  if (screen) screen.classList.add('active');
  if (name === 'match' || name === 'shop' || name === 'interlude') dom.hud.classList.remove('hidden');
  else dom.hud.classList.add('hidden');
  if (name === 'start') renderMenu();
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

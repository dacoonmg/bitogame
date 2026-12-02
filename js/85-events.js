'use strict';

/* ============================================================
   EVENTS / INIT
   ============================================================ */

function toggleSound() {
  soundOn = !soundOn;
  updateSoundButtons();
  savePrefs();
  if (soundOn) {
    initAudio();
    sfx('select');
  }
}

function onKeyDown(e) {
  if (!dom.modalRoot.classList.contains('hidden')) {
    if (e.key === 'Escape' && !dom.modalRoot.dataset.locked) closeModal();
    if (e.key === 'Tab') {
      const items = $$(MODAL_FOCUSABLE, dom.modalBox).filter(el => !el.disabled && el.offsetParent !== null);
      if (!items.length) {
        e.preventDefault();
        dom.modalBox.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || !dom.modalBox.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !dom.modalBox.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    }
    return;
  }
  if (e.key === 'Escape' && (currentScreen === 'match' || currentScreen === 'shop' || currentScreen === 'interlude')) {
    e.preventDefault();
    openPauseMenu();
    return;
  }
  if (currentScreen !== 'match' || !match || match.busy || match.ended) return;
  const cardEl = e.target && e.target.closest
    ? e.target.closest('[data-card-id], [data-attack-id]')
    : null;
  if (cardEl && (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar')) {
    e.preventDefault();
    if (cardEl.dataset.cardId) onPlayerCardClick(cardEl.dataset.cardId);
    else onAttackClick(cardEl.dataset.attackId);
    return;
  }
  if (/^[1-9]$/.test(e.key)) {
    const idx = Number(e.key) - 1;
    if (match.playerHand[idx]) {
      e.preventDefault();
      onPlayerCardClick(match.playerHand[idx].id);
    }
    return;
  }
  const key = e.key.toLowerCase();
  if (key === 'a' || key === 'ф') {
    e.preventDefault();
    playerAttack();
  } else if (key === 'p' || key === 'з') {
    e.preventDefault();
    playerPass();
  } else if (key === 't' || key === 'е') {
    e.preventDefault();
    playerTake();
  }
}

function bindEvents() {
  $('#startBtn').addEventListener('click', requestNewRun);
  $('#continueBtn').addEventListener('click', continueRun);
  $('#rulesBtnStart').addEventListener('click', showRules);
  $('#developmentBtn').addEventListener('click', showDevelopment);
  $('#settingsBtn').addEventListener('click', showSettings);
  $('#recordsBtn').addEventListener('click', showRecords);
  $('#aboutBtn').addEventListener('click', showAbout);
  $('#menuSoundBtn').addEventListener('click', toggleSound);
  $('#hudRunInfo').addEventListener('click', showRunInfo);
  $('#hudMenu').addEventListener('click', openPauseMenu);
  $('#hudRules').addEventListener('click', showRules);
  $('#hudMute').addEventListener('click', toggleSound);
  $('#hudRestart').addEventListener('click', confirmRestart);

  dom.playerHand.addEventListener('click', e => {
    const card = e.target.closest('[data-card-id]');
    if (card) onPlayerCardClick(card.dataset.cardId);
  });

  dom.battlefield.addEventListener('click', e => {
    const attack = e.target.closest('[data-attack-id]');
    if (attack) onAttackClick(attack.dataset.attackId);
  });

  dom.actionBar.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.id === 'attackBtn') playerAttack();
    else if (btn.id === 'passBtn') playerPass();
    else if (btn.id === 'takeBtn') playerTake();
  });

  dom.interludeStage.addEventListener('click', e => {
    const pickBtn = e.target.closest('[data-shell-pick]');
    if (pickBtn) pickShell(Number(pickBtn.dataset.shellPick));
  });
  dom.interludeActions.addEventListener('click', e => {
    if (e.target.closest('#interludeHit')) blackjackHit();
    else if (e.target.closest('#interludeStand')) blackjackStand();
  });
  dom.interludeSkip.addEventListener('click', skipInterlude);
  dom.interludeNext.addEventListener('click', skipInterlude);

  dom.shopArtifacts.addEventListener('click', e => {
    const btn = e.target.closest('[data-buy-artifact]');
    if (btn) buyArtifact(Number(btn.dataset.buyArtifact));
  });
  dom.shopServices.addEventListener('click', e => {
    const btn = e.target.closest('[data-buy-service]');
    if (btn) buyService(Number(btn.dataset.buyService));
  });
  dom.shopInventory.addEventListener('click', e => {
    const btn = e.target.closest('[data-sell-artifact]');
    if (btn) sellArtifact(btn.dataset.sellArtifact);
  });
  dom.rerollBtn.addEventListener('click', rerollShop);
  dom.nextStageBtn.addEventListener('click', nextStage);

  dom.modalRoot.addEventListener('click', e => {
    if (e.target.closest('[data-close-modal]') && !dom.modalRoot.dataset.locked) {
      closeModal();
      return;
    }
    if (e.target.closest('[data-select-character]')) {
      selectMetaCharacter(e.target.closest('[data-select-character]').dataset.selectCharacter);
      return;
    }
    if (e.target.closest('[data-buy-character]')) {
      buyMetaCharacter(e.target.closest('[data-buy-character]').dataset.buyCharacter);
      return;
    }
    if (e.target.closest('[data-buy-artifact]')) {
      buyMetaArtifact(e.target.closest('[data-buy-artifact]').dataset.buyArtifact);
      return;
    }
    if (e.target.closest('#toShopBtn')) {
      closeModal();
      openShop();
      return;
    }
    if (e.target.closest('#toInterludeBtn')) {
      closeModal();
      openInterlude();
      return;
    }
    if (e.target.closest('[data-bito-reward]')) {
      applyBitoReward(e.target.closest('[data-bito-reward]').dataset.bitoReward);
      return;
    }
    if (e.target.closest('#confirmRestartBtn')) {
      closeModal();
      startRun();
      return;
    }
    if (e.target.closest('#cancelRestartBtn')) {
      closeModal();
      return;
    }
    if (e.target.closest('#confirmNewRunBtn')) {
      closeModal();
      startRun();
      return;
    }
    if (e.target.closest('#pauseResumeBtn')) {
      closeModal();
      return;
    }
    if (e.target.closest('#pauseRulesBtn')) {
      showRules();
      return;
    }
    if (e.target.closest('#pauseSettingsBtn')) {
      showSettings();
      return;
    }
    if (e.target.closest('#pauseMenuBtn')) {
      closeModal();
      exitToMenu();
      return;
    }
    if (e.target.closest('#settingsSoundBtn')) {
      toggleSound();
      showSettings();
      return;
    }
    if (e.target.closest('#settingsMotionBtn')) {
      toggleMotion();
      showSettings();
      return;
    }
    if (e.target.closest('#restoreSaveBtn')) {
      restoreSaveBackup();
      return;
    }
    if (e.target.closest('#restoreMetaBtn')) {
      restoreMetaBackup();
      return;
    }
    if (e.target.closest('#resetSaveBtn')) {
      clearSave();
      renderMenu();
      showSettings();
      showToast('Сохранённый забег удалён.', 'good');
      return;
    }
    if (e.target.closest('#resetRecordsBtn')) {
      writeRecords(emptyRecords());
      renderMenu();
      showSettings();
      showToast('Рекорды сброшены.', 'good');
      return;
    }
  });

  $('#newRunBtn').addEventListener('click', startRun);
  $('#endMenuBtn').addEventListener('click', goMenu);
  document.addEventListener('keydown', onKeyDown);
}
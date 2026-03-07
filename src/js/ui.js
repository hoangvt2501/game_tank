(() => {
  const { clamp, formatTime, keyLabel } = window.TankGameConfig;

  const ui = {
    hp: document.getElementById("hp"),
    speed: document.getElementById("speed"),
    damage: document.getElementById("damage"),
    score: document.getElementById("score"),
    highScore: document.getElementById("highScore"),
    kills: document.getElementById("kills"),
    liveTime: document.getElementById("liveTime"),
    tankLevel: document.getElementById("tankLevel"),
    wave: document.getElementById("wave"),
    waveState: document.getElementById("waveState"),
    level: document.getElementById("level"),
    hpBar: document.getElementById("hpBar"),
    threatBar: document.getElementById("threatBar"),
    state: document.getElementById("state"),
    pauseBtn: document.getElementById("pauseBtn"),
    missileBtn: document.getElementById("fireMissileBtn"),
    shieldBtn: document.getElementById("shieldBtn"),
    missileCount: document.getElementById("missileCount"),
    shieldCd: document.getElementById("shieldCd"),
    missileKeyView: document.getElementById("missileKeyView"),
    shieldKeyView: document.getElementById("shieldKeyView"),
    openSettingsBtn: document.getElementById("openSettingsBtn"),
    settingsModal: document.getElementById("settingsModal"),
    missileKeyInput: document.getElementById("missileKeyInput"),
    missileMouseBtn: document.getElementById("missileMouseBtn"),
    shieldKeyInput: document.getElementById("shieldKeyInput"),
    saveSettingsBtn: document.getElementById("saveSettingsBtn"),
    closeSettingsBtn: document.getElementById("closeSettingsBtn"),
    restartModal: document.getElementById("restartModal"),
    confirmRestartBtn: document.getElementById("confirmRestartBtn"),
    cancelRestartBtn: document.getElementById("cancelRestartBtn"),
    gameOverModal: document.getElementById("gameOverModal"),
    gameOverScore: document.getElementById("gameOverScore"),
    gameOverTime: document.getElementById("gameOverTime"),
    gameOverTankLevel: document.getElementById("gameOverTankLevel"),
    gameOverHighScore: document.getElementById("gameOverHighScore"),
    restartFromGameOverBtn: document.getElementById("restartFromGameOverBtn"),
    closeGameOverBtn: document.getElementById("closeGameOverBtn"),
    upgradeModal: document.getElementById("upgradeModal"),
    upgradeChoices: document.getElementById("upgradeChoices"),
    hint: document.getElementById("hint"),
    gameHost: document.getElementById("game")
  };

  function createCanvas(host, width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    host.innerHTML = "";
    host.appendChild(canvas);
    return { canvas, ctx: canvas.getContext("2d") };
  }

  function buildHintText(keyBindings) {
    const shootHint = keyBindings.missile === "mouseleft" ? "Space" : "Space / Mouse Left";
    return [
      "Move: WASD/Arrows",
      `Shoot: ${shootHint}`,
      `Missile: ${keyLabel(keyBindings.missile)}`,
      `Shield: ${keyLabel(keyBindings.shield)}`,
      "Pause: P",
      "Restart: R",
      "Upgrade: 1/2/3"
    ].join(" | ");
  }

  function syncKeyBindingViews(uiRefs, keyBindings) {
    uiRefs.missileKeyView.textContent = keyLabel(keyBindings.missile);
    uiRefs.shieldKeyView.textContent = keyLabel(keyBindings.shield);
    if (uiRefs.hint) {
      uiRefs.hint.textContent = buildHintText(keyBindings);
    }
  }

  function showState(state, uiRefs, text, color = "#ffd599", ms = 900) {
    state.message = text;
    state.messageColor = color;
    state.messageUntil = performance.now() + ms;
    uiRefs.state.textContent = text;
    uiRefs.state.style.color = color;
  }

  function clearStateIfNeeded(state, uiRefs, now) {
    if (now >= state.messageUntil) {
      state.message = "";
      uiRefs.state.textContent = "";
    }
  }

  function renderUpgradeChoices(uiRefs, choices, onSelect) {
    uiRefs.upgradeChoices.innerHTML = "";
    choices.forEach((choice, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "upgrade-option";
      button.innerHTML = `
        <span class="upgrade-index">${index + 1}</span>
        <strong>${choice.title}</strong>
        <small>${choice.description}</small>
      `;
      button.onclick = () => onSelect(index);
      uiRefs.upgradeChoices.appendChild(button);
    });
  }

  function updateUi(uiRefs, state, highScores, keyBindings) {
    if (!state.player) return;

    const player = state.player;
    uiRefs.hp.textContent = `${Math.round(player.hp)}/${Math.round(player.maxHp)}`;
    uiRefs.speed.textContent = (2.6 + (player.speedBoost + player.moveSpeedBonus) / 100).toFixed(2);
    uiRefs.damage.textContent = (1 + player.damageBoost).toFixed(1);
    uiRefs.score.textContent = String(state.score);
    uiRefs.kills.textContent = String(state.kills);
    uiRefs.tankLevel.textContent = `Lv${player.tankLevel}`;
    uiRefs.liveTime.textContent = formatTime(state.elapsed);
    uiRefs.highScore.textContent = String(highScores[state.level] || 0);
    uiRefs.wave.textContent = String(state.wave || 1);
    uiRefs.waveState.textContent = state.waveStatus || "Ready";

    uiRefs.hpBar.style.width = `${clamp(player.hp / player.maxHp, 0, 1) * 100}%`;
    uiRefs.threatBar.style.width = `${clamp((state.enemies.length * 10 + state.wave * 7) / 100, 0, 1) * 100}%`;
    uiRefs.missileCount.textContent = String(state.missileStock);

    if (state.shieldActive) {
      uiRefs.shieldBtn.classList.add("active");
      uiRefs.shieldCd.textContent = "ON";
    } else if (state.shieldCooldown > 0) {
      uiRefs.shieldBtn.classList.remove("active");
      uiRefs.shieldCd.textContent = `${Math.ceil(state.shieldCooldown)}s`;
    } else {
      uiRefs.shieldBtn.classList.remove("active");
      uiRefs.shieldCd.textContent = keyLabel(keyBindings.shield);
    }

    syncKeyBindingViews(uiRefs, keyBindings);

    if (state.message) {
      uiRefs.state.textContent = state.message;
      uiRefs.state.style.color = state.messageColor;
    }
  }

  function isModalOpen(uiRefs) {
    return uiRefs.settingsModal.classList.contains("open")
      || uiRefs.restartModal.classList.contains("open")
      || uiRefs.gameOverModal.classList.contains("open")
      || uiRefs.upgradeModal.classList.contains("open");
  }

  window.TankGameUI = {
    ui,
    createCanvas,
    syncKeyBindingViews,
    showState,
    clearStateIfNeeded,
    renderUpgradeChoices,
    updateUi,
    isModalOpen
  };
})();

(() => {
  const { LEVELS, keyLabel, normalizeKey, saveKeyBindings } = window.TankGameConfig;

  function isAnyModalOpen(ui) {
    return ui.settingsModal.classList.contains("open")
      || ui.restartModal.classList.contains("open")
      || ui.gameOverModal.classList.contains("open")
      || ui.upgradeModal.classList.contains("open");
  }

  function clearCapture(state, ui) {
    state.settingsCapture = null;
    ui.missileKeyInput.classList.remove("capture");
    ui.shieldKeyInput.classList.remove("capture");
  }

  function fillKeyInputs(ui, keyBindings, syncKeyBindingViews) {
    ui.missileKeyInput.value = keyLabel(keyBindings.missile);
    ui.shieldKeyInput.value = keyLabel(keyBindings.shield);
    syncKeyBindingViews();
  }

  function bindInputs({ ui, canvas, state, keys, keyBindings, actions }) {
    const {
      useMissile,
      activateShield,
      shootPlayer,
      resetRun,
      startRunWithCountdown,
      showState,
      syncKeyBindingViews,
      pickUpgrade
    } = actions;

    window.addEventListener("keydown", (e) => {
      const key = normalizeKey(e.key);

      if (ui.upgradeModal.classList.contains("open")) {
        if (["1", "2", "3"].includes(key)) {
          e.preventDefault();
          pickUpgrade(Number(key) - 1);
        }
        return;
      }

      if (ui.settingsModal.classList.contains("open") && state.settingsCapture) {
        e.preventDefault();
        if (key === "escape") {
          clearCapture(state, ui);
          return;
        }
        if (state.settingsCapture === "missile") keyBindings.missile = key;
        if (state.settingsCapture === "shield") keyBindings.shield = key;
        fillKeyInputs(ui, keyBindings, syncKeyBindingViews);
        clearCapture(state, ui);
        return;
      }

      if (isAnyModalOpen(ui)) {
        if (ui.gameOverModal.classList.contains("open") && key === "r") {
          ui.gameOverModal.classList.remove("open");
          resetRun();
          return;
        }
        if (key === "escape") {
          ui.settingsModal.classList.remove("open");
          ui.restartModal.classList.remove("open");
          ui.gameOverModal.classList.remove("open");
          if (!state.gameOver) state.paused = false;
        }
        return;
      }

      keys[key] = true;
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", "space"].includes(key)) {
        e.preventDefault();
      }

      if (key === "p" && !state.gameOver) {
        state.paused = !state.paused;
        ui.pauseBtn.textContent = state.paused ? "Resume" : "Pause";
        if (state.paused) showState("PAUSED", "#ffe2a2", 99999);
        else showState("", "#fff", 0);
      }

      if (key === "r") {
        if (state.gameOver) {
          resetRun();
        } else {
          state.paused = true;
          ui.pauseBtn.textContent = "Resume";
          ui.restartModal.classList.add("open");
        }
      }

      if (key === keyBindings.missile && !e.repeat) useMissile();
      if (key === keyBindings.shield && !e.repeat) activateShield();
    });

    window.addEventListener("keyup", (e) => {
      keys[normalizeKey(e.key)] = false;
    });

    window.addEventListener("blur", () => {
      for (const key of Object.keys(keys)) keys[key] = false;
    });

    const updateMouse = (e) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      state.mouse.x = (e.clientX - rect.left) * scaleX;
      state.mouse.y = (e.clientY - rect.top) * scaleY;
      state.mouse.active = true;
    };

    canvas.addEventListener("mousemove", updateMouse);
    canvas.addEventListener("mousedown", (e) => {
      updateMouse(e);
      if (!state.paused && !state.gameOver && !ui.upgradeModal.classList.contains("open")) {
        if (keyBindings.missile === "mouseleft") useMissile();
        else shootPlayer();
      }
    });
    canvas.addEventListener("mouseleave", () => {
      state.mouse.active = false;
    });

    ui.pauseBtn.onclick = () => {
      if (state.gameOver || ui.upgradeModal.classList.contains("open")) return;
      state.paused = !state.paused;
      ui.pauseBtn.textContent = state.paused ? "Resume" : "Pause";
      if (state.paused) showState("PAUSED", "#ffe2a2", 99999);
      else showState("", "#fff", 0);
    };

    ui.missileBtn.onclick = useMissile;
    ui.shieldBtn.onclick = activateShield;

    ui.level.onchange = () => {
      resetRun();
      showState(`Level ${state.level} - ${LEVELS[state.level].label}`, "#9fd0ff", 1000);
    };

    ui.openSettingsBtn.onclick = () => {
      state.paused = true;
      ui.settingsModal.classList.add("open");
      fillKeyInputs(ui, keyBindings, syncKeyBindingViews);
    };

    ui.closeSettingsBtn.onclick = () => {
      ui.settingsModal.classList.remove("open");
      clearCapture(state, ui);
      if (!state.gameOver) state.paused = false;
    };

    ui.missileKeyInput.onclick = () => {
      state.settingsCapture = "missile";
      ui.missileKeyInput.classList.add("capture");
      ui.shieldKeyInput.classList.remove("capture");
    };

    ui.missileMouseBtn.onclick = () => {
      keyBindings.missile = "mouseleft";
      fillKeyInputs(ui, keyBindings, syncKeyBindingViews);
      clearCapture(state, ui);
    };

    ui.shieldKeyInput.onclick = () => {
      state.settingsCapture = "shield";
      ui.shieldKeyInput.classList.add("capture");
      ui.missileKeyInput.classList.remove("capture");
    };

    ui.saveSettingsBtn.onclick = () => {
      saveKeyBindings(keyBindings);
      ui.settingsModal.classList.remove("open");
      clearCapture(state, ui);
      syncKeyBindingViews();
      if (!state.gameOver) state.paused = false;
    };

    ui.settingsModal.addEventListener("click", (e) => {
      if (e.target === ui.settingsModal) {
        ui.settingsModal.classList.remove("open");
        if (!state.gameOver) state.paused = false;
      }
    });

    ui.confirmRestartBtn.onclick = () => {
      ui.restartModal.classList.remove("open");
      resetRun();
    };

    ui.cancelRestartBtn.onclick = () => {
      ui.restartModal.classList.remove("open");
      if (!state.gameOver) {
        state.paused = false;
        ui.pauseBtn.textContent = "Pause";
      }
    };

    ui.restartModal.addEventListener("click", (e) => {
      if (e.target === ui.restartModal) {
        ui.restartModal.classList.remove("open");
        if (!state.gameOver) {
          state.paused = false;
          ui.pauseBtn.textContent = "Pause";
        }
      }
    });

    ui.restartFromGameOverBtn.onclick = () => {
      ui.gameOverModal.classList.remove("open");
      resetRun();
    };

    ui.closeGameOverBtn.onclick = () => {
      ui.gameOverModal.classList.remove("open");
      startRunWithCountdown();
    };

    ui.gameOverModal.addEventListener("click", (e) => {
      if (e.target === ui.gameOverModal) {
        ui.gameOverModal.classList.remove("open");
        startRunWithCountdown();
      }
    });

    fillKeyInputs(ui, keyBindings, syncKeyBindingViews);
  }

  window.TankGameInput = { bindInputs };
})();

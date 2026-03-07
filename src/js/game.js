(() => {
  const {
    CANVAS_HEIGHT,
    CANVAS_WIDTH,
    LEVELS,
    clamp,
    distance,
    formatTime,
    loadHighScores,
    loadKeyBindings,
    saveHighScores,
    rand
  } = window.TankGameConfig;
  const { bindInputs } = window.TankGameInput;
  const {
    addParticle,
    addRing,
    activateShield,
    applyUpgrade,
    collectLoot,
    createGameState,
    createMapObstacles,
    createWavePlan,
    damageObstacle,
    explodeMissile,
    fireConfig,
    hitEnemy,
    resolveObstacleCollision,
    rollUpgradeChoices,
    shootPlayer,
    spawnEnemy,
    terrainSlowFactor,
    useMissile
  } = window.TankGameEntities;
  const { createBackgroundLayer, loadAssets, renderFrame } = window.TankGameRender;
  const { clearStateIfNeeded, createCanvas, isModalOpen, renderUpgradeChoices, showState, syncKeyBindingViews, ui, updateUi } = window.TankGameUI;

  const { canvas, ctx } = createCanvas(ui.gameHost, CANVAS_WIDTH, CANVAS_HEIGHT);

  const keys = {};
  const highScores = loadHighScores();
  const keyBindings = loadKeyBindings();
  const state = createGameState(Number(ui.level.value) || 2, canvas.width, canvas.height);

  let assets = {};
  let bgLayer = null;
  let last = performance.now();

  function pushStateMessage(text, color = "#ffd599", ms = 900) {
    showState(state, ui, text, color, ms);
  }

  function syncHighScore() {
    const currentHighScore = highScores[state.level] || 0;
    if (state.score > currentHighScore) {
      highScores[state.level] = state.score;
      saveHighScores(highScores);
    }
  }

  function refreshWaveStatus() {
    if (ui.upgradeModal.classList.contains("open")) {
      state.waveStatus = "Upgrade";
      return;
    }
    if (state.roundIntro > 0) {
      state.waveStatus = "Prepare";
      return;
    }
    if (state.waveQueue.length > 0) {
      state.waveStatus = state.bossWave ? "Boss" : "Deploy";
      return;
    }
    if (state.enemies.some((enemy) => enemy.boss)) {
      state.waveStatus = "Boss";
      return;
    }
    state.waveStatus = state.enemies.length > 0 ? "Combat" : "Clear";
  }

  function prepareWave(waveNumber) {
    const plan = createWavePlan(waveNumber, state.level);
    state.wave = waveNumber;
    state.bossWave = plan.bossWave;
    state.waveQueue = [...plan.queue];
    state.waveSpawnCadence = plan.spawnCadence;
    state.waveSpawnTimer = 0.25;
    state.waveMaxOnField = plan.maxOnField;
    state.waveRewardPending = false;
    state.upgradeChoices = [];
    refreshWaveStatus();
    pushStateMessage(plan.bossWave ? `Boss Wave ${waveNumber}` : `Wave ${waveNumber} begins`, plan.bossWave ? "#ffc48b" : "#9fd8ff", 1100);
  }

  function openUpgradeDraft() {
    state.waveRewardPending = true;
    state.paused = true;
    state.upgradeChoices = rollUpgradeChoices();
    renderUpgradeChoices(ui, state.upgradeChoices, pickUpgrade);
    ui.upgradeModal.classList.add("open");
    refreshWaveStatus();
    pushStateMessage(`Wave ${state.wave} cleared - choose an upgrade`, "#b7f5ff", 1400);
  }

  function pickUpgrade(index) {
    const choice = state.upgradeChoices[index];
    if (!choice) return;

    applyUpgrade(state, choice);
    ui.upgradeModal.classList.remove("open");
    state.upgradeChoices = [];
    state.waveRewardPending = false;
    pushStateMessage(`Upgrade: ${choice.title}`, "#aef3ff", 1100);

    prepareWave(state.wave + 1);
    state.roundIntro = 2.25;
    state.paused = true;
    refreshWaveStatus();
  }

  function toGameOver() {
    state.gameOver = true;
    state.paused = true;
    state.cameraShake = 0;
    state.hitFlash = 0;
    state.shieldFlash = 0;
    ui.pauseBtn.textContent = "Pause";
    pushStateMessage("GAME OVER", "#ff9c9c", 99999);

    syncHighScore();

    ui.gameOverScore.textContent = String(state.score);
    ui.gameOverTime.textContent = formatTime(state.elapsed);
    ui.gameOverTankLevel.textContent = `Lv${state.player.tankLevel}`;
    ui.gameOverHighScore.textContent = String(highScores[state.level] || 0);
    ui.gameOverModal.classList.add("open");
  }

  function resetRun() {
    const nextState = createGameState(Number(ui.level.value) || 2, canvas.width, canvas.height);
    Object.assign(state, nextState);
    state.obstacles = createMapObstacles(canvas.width, canvas.height);
    state.paused = true;
    state.roundIntro = 2.8;

    for (const key of Object.keys(keys)) {
      keys[key] = false;
    }

    ui.settingsModal.classList.remove("open");
    ui.restartModal.classList.remove("open");
    ui.gameOverModal.classList.remove("open");
    ui.upgradeModal.classList.remove("open");
    ui.pauseBtn.textContent = "Pause";
    ui.state.textContent = "";

    prepareWave(1);
    syncKeyBindingViews(ui, keyBindings);
    updateUi(ui, state, highScores, keyBindings);
  }

  function startRunWithCountdown() {
    resetRun();
  }

  function applyDamageToPlayer(amount) {
    state.player.hp -= amount * (1 - state.player.damageReduction);
  }

  function spawnWaveEnemies(dt) {
    if (state.waveQueue.length === 0) return;
    state.waveSpawnTimer -= dt;
    if (state.enemies.length >= state.waveMaxOnField || state.waveSpawnTimer > 0) return;

    const nextType = state.waveQueue.shift();
    spawnEnemy(state, nextType, canvas.width, canvas.height);
    state.waveSpawnTimer = state.waveSpawnCadence * rand(0.82, 1.18);
  }

  function updateEnemies(dt) {
    const player = state.player;

    for (const enemy of state.enemies) {
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const dist = Math.hypot(dx, dy) || 1;
      const dirX = dx / dist;
      const dirY = dy / dist;
      const sideX = -dirY;
      const sideY = dirX;

      enemy.angle = Math.atan2(dy, dx);
      enemy.strafeTimer -= dt;
      if (enemy.strafeTimer <= 0) {
        enemy.strafeDir *= -1;
        enemy.strafeTimer = rand(0.45, 1.2);
      }

      const minRange = enemy.preferredRange - enemy.rangeBand;
      const maxRange = enemy.preferredRange + enemy.rangeBand;
      let moveX = 0;
      let moveY = 0;

      if (enemy.type === "rusher") {
        if (dist > minRange) {
          moveX = dirX;
          moveY = dirY;
        } else {
          moveX = sideX * enemy.strafeDir * 0.5;
          moveY = sideY * enemy.strafeDir * 0.5;
        }
      } else if (enemy.type === "gunner") {
        if (dist > maxRange) {
          moveX = dirX;
          moveY = dirY;
        } else if (dist < minRange) {
          moveX = -dirX;
          moveY = -dirY;
        } else {
          moveX = sideX * enemy.strafeDir * 0.8;
          moveY = sideY * enemy.strafeDir * 0.8;
        }
      } else if (enemy.type === "tank") {
        if (dist > minRange) {
          moveX = dirX * 0.85;
          moveY = dirY * 0.85;
        } else {
          moveX = sideX * enemy.strafeDir * 0.35;
          moveY = sideY * enemy.strafeDir * 0.35;
        }
      } else {
        if (dist > maxRange) {
          moveX = dirX;
          moveY = dirY;
        } else if (dist < minRange) {
          moveX = -dirX * 0.65;
          moveY = -dirY * 0.65;
        }
        moveX += sideX * enemy.strafeDir * 0.95;
        moveY += sideY * enemy.strafeDir * 0.95;
      }

      if (moveX || moveY) {
        const length = Math.hypot(moveX, moveY) || 1;
        const speed = enemy.speed * terrainSlowFactor(enemy, state.obstacles);
        enemy.x += (moveX / length) * speed * dt;
        enemy.y += (moveY / length) * speed * dt;
        enemy.bodyAngle = Math.atan2(moveY, moveX);
      }

      resolveObstacleCollision(enemy, state.obstacles);
      enemy.x = clamp(enemy.x, enemy.r, canvas.width - enemy.r);
      enemy.y = clamp(enemy.y, enemy.r, canvas.height - enemy.r);

      enemy.shootTimer -= dt;
      const canShoot = dist <= maxRange + 80 || enemy.boss;
      if (enemy.shootTimer <= 0 && canShoot) {
        const shotCount = enemy.shots || 1;
        for (let i = 0; i < shotCount; i++) {
          const spreadOffset = shotCount === 1 ? 0 : ((i / (shotCount - 1)) - 0.5) * enemy.spread;
          const shotAngle = enemy.angle + spreadOffset;
          state.enemyBullets.push({
            x: enemy.x + Math.cos(shotAngle) * (enemy.r - 2),
            y: enemy.y + Math.sin(shotAngle) * (enemy.r - 2),
            vx: Math.cos(shotAngle) * enemy.bulletSpeed,
            vy: Math.sin(shotAngle) * enemy.bulletSpeed,
            r: enemy.boss ? 6 : 5,
            life: enemy.boss ? 2.4 : 2,
            damage: enemy.bulletDamage,
            boss: enemy.boss
          });
        }
        enemy.shootTimer = rand(enemy.shootMin, enemy.shootMax);
      }

      if (distance(enemy, player) < enemy.r + player.r - 2 && !state.shieldActive) {
        applyDamageToPlayer(enemy.contactDamage * dt);
      }
    }
  }

  function updatePlayer(dt) {
    const player = state.player;
    let moveX = 0;
    let moveY = 0;

    if (keys.w || keys.arrowup) moveY -= 1;
    if (keys.s || keys.arrowdown) moveY += 1;
    if (keys.a || keys.arrowleft) moveX -= 1;
    if (keys.d || keys.arrowright) moveX += 1;

    if (moveX || moveY) {
      const length = Math.hypot(moveX, moveY) || 1;
      const speed = (170 + player.speedBoost + player.moveSpeedBonus) * terrainSlowFactor(player, state.obstacles);
      player.x += (moveX / length) * speed * dt;
      player.y += (moveY / length) * speed * dt;
      player.bodyAngle = Math.atan2(moveY, moveX);
    }

    resolveObstacleCollision(player, state.obstacles);

    if (state.mouse.active) {
      const target = Math.atan2(state.mouse.y - player.y, state.mouse.x - player.x);
      let diff = target - player.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.angle += diff * clamp(dt * 10, 0, 1);
    } else if (moveX || moveY) {
      player.angle = player.bodyAngle;
    }

    player.x = clamp(player.x, player.r, canvas.width - player.r);
    player.y = clamp(player.y, player.r, canvas.height - player.r);

    if (keys.space) {
      shootPlayer(state);
    }
  }

  function handleBulletObstacleHit(bullet, damageScale, consumeBullet, assetsRef) {
    for (const obstacle of state.obstacles) {
      if (obstacle.destroyed || obstacle.kind === "oil") continue;
      if (distance(bullet, obstacle) >= bullet.r + obstacle.r - 1) continue;
      damageObstacle(state, obstacle, bullet.damage * damageScale, assetsRef);
      addParticle(state, bullet.x, bullet.y, obstacle.kind === "barrel" ? "#ffb57a" : "#d5e7ff", 18, 1.7);
      addRing(state, bullet.x, bullet.y, obstacle.kind === "barrel" ? "#ffb57a" : "#d5e7ff", 18, 0.14);
      return obstacle;
    }
    return null;
  }

  function updateBullets(dt) {
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const bullet = state.bullets[i];
      bullet.trail.push({ x: bullet.x, y: bullet.y });
      if (bullet.trail.length > (bullet.missile ? 14 : 8)) bullet.trail.shift();
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;

      if (bullet.life <= 0 || bullet.x < -20 || bullet.y < -20 || bullet.x > canvas.width + 20 || bullet.y > canvas.height + 20) {
        if (bullet.missile) explodeMissile(state, bullet.x, bullet.y, bullet.blastRadius, bullet.damage, assets);
        state.bullets.splice(i, 1);
        continue;
      }

      const obstacleHit = handleBulletObstacleHit(bullet, bullet.missile ? 1.4 : 5.8, true, assets);
      if (obstacleHit) {
        if (bullet.missile) {
          explodeMissile(state, bullet.x, bullet.y, bullet.blastRadius, bullet.damage, assets);
        }
        state.bullets.splice(i, 1);
        continue;
      }

      for (let j = state.enemies.length - 1; j >= 0; j--) {
        const enemy = state.enemies[j];
        if (distance(bullet, enemy) < bullet.r + enemy.r) {
          hitEnemy(state, bullet, enemy, i, j, assets);
          break;
        }
      }
    }
  }

  function updateEnemyBullets(dt) {
    const player = state.player;

    for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
      const bullet = state.enemyBullets[i];
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;

      if (bullet.life <= 0 || bullet.x < -20 || bullet.y < -20 || bullet.x > canvas.width + 20 || bullet.y > canvas.height + 20) {
        state.enemyBullets.splice(i, 1);
        continue;
      }

      const obstacleHit = handleBulletObstacleHit(bullet, bullet.boss ? 4.8 : 4.0, true, assets);
      if (obstacleHit) {
        state.enemyBullets.splice(i, 1);
        continue;
      }

      if (distance(bullet, player) < bullet.r + player.r) {
        if (!state.shieldActive) {
          applyDamageToPlayer(bullet.damage);
          addRing(state, player.x, player.y, "#ff8d8d", 28, 0.24);
          addParticle(state, player.x, player.y, "#ff9d8d", 24, 2.3);
          state.hitFlash = Math.max(state.hitFlash, 0.32);
          state.cameraShake = Math.max(state.cameraShake, bullet.boss ? 0.16 : 0.1);
        } else {
          addRing(state, player.x, player.y, "#8fdfff", 30, 0.24);
          addParticle(state, player.x, player.y, "#9fe8ff", 16, 1.8);
          state.shieldFlash = Math.max(state.shieldFlash, 0.24);
        }
        state.enemyBullets.splice(i, 1);
      }
    }
  }

  function updateLoots(dt) {
    for (let i = state.loots.length - 1; i >= 0; i--) {
      const loot = state.loots[i];
      loot.t += dt;
      const dx = state.player.x - loot.x;
      const dy = state.player.y - loot.y;
      const dist = Math.hypot(dx, dy) || 1;

      if (dist < state.player.lootMagnet) {
        const pull = clamp((state.player.lootMagnet - dist) / state.player.lootMagnet, 0, 1);
        loot.vx += (dx / dist) * pull * 420 * dt;
        loot.vy += (dy / dist) * pull * 420 * dt;
      }

      loot.x += loot.vx * dt;
      loot.y += loot.vy * dt;
      loot.vx *= 0.92;
      loot.vy *= 0.92;

      if (distance(loot, state.player) < loot.r + state.player.r + 6) {
        collectLoot(state, loot, pushStateMessage);
        state.loots.splice(i, 1);
      }
    }
  }

  function updateEffects(dt) {
    for (const particle of state.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 0.94;
      particle.vy *= 0.94;
      particle.life -= dt;
    }
    state.particles = state.particles.filter((particle) => particle.life > 0);

    for (const ring of state.rings) {
      ring.life -= dt;
      ring.r += (ring.maxR - ring.r) * 0.2;
    }
    state.rings = state.rings.filter((ring) => ring.life > 0);

    for (const explosion of state.explosions) {
      explosion.t += dt * 1.7;
    }
    state.explosions = state.explosions.filter((explosion) => explosion.t < 0.72);

    if (state.pickupToast) {
      state.pickupToast.life -= dt;
      if (state.pickupToast.life <= 0) state.pickupToast = null;
    }
  }

  function updateRun(dt) {
    const player = state.player;

    state.elapsed += dt;
    if (state.fireCooldown > 0) state.fireCooldown -= dt;
    if (state.shieldCooldown > 0) state.shieldCooldown -= dt;
    if (state.shieldActive) {
      state.shieldTimer -= dt;
      if (state.shieldTimer <= 0) state.shieldActive = false;
    }
    if (state.hitFlash > 0) state.hitFlash -= dt * 1.8;
    if (state.shieldFlash > 0) state.shieldFlash -= dt * 2.5;
    if (state.cameraShake > 0) state.cameraShake -= dt * 2.2;

    updatePlayer(dt);
    spawnWaveEnemies(dt);
    updateEnemies(dt);
    updateBullets(dt);
    updateEnemyBullets(dt);
    updateLoots(dt);
    updateEffects(dt);

    const fireCfg = fireConfig(state.score);
    if (player.tankLevel !== fireCfg.level) {
      player.tankLevel = fireCfg.level;
      addParticle(state, player.x, player.y, fireCfg.level === 3 ? "#ffd07a" : "#8fc7ff", 24, 2);
      pushStateMessage(`Tank Upgrade Lv${fireCfg.level}!`, fireCfg.level === 3 ? "#ffd27f" : "#a8d6ff", 900);
    }

    if (player.hp <= 0) {
      player.hp = 0;
      toGameOver();
      return;
    }

    if (!state.waveRewardPending && state.waveQueue.length === 0 && state.enemies.length === 0) {
      openUpgradeDraft();
    }

    refreshWaveStatus();
  }

  function loop(now) {
    const dt = clamp((now - last) / 1000, 0, 0.033);
    last = now;

    clearStateIfNeeded(state, ui, now);

    if (!state.gameOver && state.roundIntro > 0) {
      state.roundIntro -= dt;
      if (state.roundIntro <= 0) {
        state.roundIntro = 0;
        state.paused = false;
        pushStateMessage(state.bossWave ? `Boss Wave ${state.wave}` : `Fight - Wave ${state.wave}`, state.bossWave ? "#ffc48b" : "#ffe4ac", 700);
      }
      refreshWaveStatus();
    }

    const modalOpen = isModalOpen(ui);
    const canUpdate = !state.paused && !state.gameOver && !modalOpen && state.roundIntro <= 0;

    if (canUpdate) {
      updateRun(dt);
      syncHighScore();
    }

    updateUi(ui, state, highScores, keyBindings);
    renderFrame({
      ctx,
      canvas,
      now,
      state,
      assets,
      bgLayer,
      showPausedOverlay: state.paused && state.roundIntro <= 0 && !modalOpen && !state.gameOver
    });
    requestAnimationFrame(loop);
  }

  async function boot() {
    assets = await loadAssets();
    bgLayer = createBackgroundLayer(canvas);

    bindInputs({
      ui,
      canvas,
      state,
      keys,
      keyBindings,
      actions: {
        useMissile: () => useMissile(state, pushStateMessage),
        activateShield: () => activateShield(state, pushStateMessage),
        shootPlayer: () => shootPlayer(state),
        resetRun,
        startRunWithCountdown,
        showState: pushStateMessage,
        syncKeyBindingViews: () => syncKeyBindingViews(ui, keyBindings),
        pickUpgrade
      }
    });

    resetRun();
    requestAnimationFrame(loop);
  }

  boot();
})();

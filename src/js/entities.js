(() => {
  const {
    CANVAS_HEIGHT,
    CANVAS_WIDTH,
    LEVELS,
    ENEMY_ARCHETYPES,
    UPGRADE_POOL,
    BOSS_WAVE_INTERVAL,
    clamp,
    distance,
    rand
  } = window.TankGameConfig;

  function shuffle(items) {
    const list = [...items];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rand(0, i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function fireConfig(score) {
    if (score >= 20) return { level: 3, barrels: [-10, 0, 10], cooldown: 0.12, dmg: 1.7, bulletSpeed: 430 };
    if (score >= 8) return { level: 2, barrels: [-7, 7], cooldown: 0.16, dmg: 1.35, bulletSpeed: 405 };
    return { level: 1, barrels: [0], cooldown: 0.21, dmg: 1, bulletSpeed: 380 };
  }

  function createPlayer(width = CANVAS_WIDTH, height = CANVAS_HEIGHT) {
    return {
      x: width * 0.35,
      y: height * 0.65,
      r: 20,
      angle: -0.4,
      bodyAngle: -0.4,
      hp: 100,
      maxHp: 100,
      speedBoost: 0,
      moveSpeedBonus: 0,
      damageBoost: 0,
      fireRateBonus: 0,
      missileDamageBonus: 0,
      missileRadiusBonus: 0,
      shieldDurationBonus: 0,
      shieldCooldownReduction: 0,
      damageReduction: 0,
      lootMagnet: 34,
      tankLevel: 1
    };
  }

  function createGameState(level, width = CANVAS_WIDTH, height = CANVAS_HEIGHT) {
    return {
      running: true,
      paused: false,
      gameOver: false,
      level,
      score: 0,
      kills: 0,
      missileStock: 0,
      elapsed: 0,
      message: "",
      messageColor: "#ffd599",
      messageUntil: 0,
      player: createPlayer(width, height),
      enemies: [],
      bullets: [],
      enemyBullets: [],
      loots: [],
      particles: [],
      rings: [],
      explosions: [],
      obstacles: [],
      shieldActive: false,
      shieldTimer: 0,
      shieldCooldown: 0,
      fireCooldown: 0,
      settingsCapture: null,
      mouse: { x: width * 0.5, y: height * 0.5, active: false },
      pickupToast: null,
      hitFlash: 0,
      shieldFlash: 0,
      cameraShake: 0,
      roundIntro: 0,
      wave: 0,
      waveStatus: "Ready",
      bossWave: false,
      waveQueue: [],
      waveSpawnTimer: 0,
      waveSpawnCadence: 0.55,
      waveMaxOnField: 6,
      waveRewardPending: false,
      upgradeChoices: [],
      dropBonus: 0,
      enemySeq: 0,
      obstacleSeq: 0
    };
  }

  function createMapObstacles(width = CANVAS_WIDTH, height = CANVAS_HEIGHT) {
    return [
      { id: "crate-nw", kind: "crate", x: width * 0.36, y: height * 0.22, r: 25, hp: 18, maxHp: 18, solid: true, destructible: true, sprite: "crateWood" },
      { id: "crate-ne", kind: "crate", x: width * 0.64, y: height * 0.22, r: 25, hp: 18, maxHp: 18, solid: true, destructible: true, sprite: "crateWood" },
      { id: "crate-sw", kind: "crate", x: width * 0.32, y: height * 0.52, r: 25, hp: 18, maxHp: 18, solid: true, destructible: true, sprite: "crateMetal" },
      { id: "crate-se", kind: "crate", x: width * 0.68, y: height * 0.56, r: 25, hp: 18, maxHp: 18, solid: true, destructible: true, sprite: "crateMetal" },
      { id: "barrel-mid-a", kind: "barrel", x: width * 0.50, y: height * 0.26, r: 18, hp: 7, maxHp: 7, solid: true, destructible: true, explosive: true, blastRadius: 96, blastDamage: 8.5, sprite: "barrelHazard" },
      { id: "barrel-mid-b", kind: "barrel", x: width * 0.53, y: height * 0.60, r: 18, hp: 7, maxHp: 7, solid: true, destructible: true, explosive: true, blastRadius: 96, blastDamage: 8.5, sprite: "barrelHazard" },
      { id: "oil-west", kind: "oil", x: width * 0.22, y: height * 0.66, r: 44, slow: 0.66, sprite: "oilLarge" },
      { id: "oil-east", kind: "oil", x: width * 0.78, y: height * 0.38, r: 42, slow: 0.66, sprite: "oilLarge" }
    ];
  }

  function terrainSlowFactor(entity, obstacles) {
    let factor = 1;
    for (const obstacle of obstacles) {
      if (obstacle.destroyed || obstacle.kind !== "oil") continue;
      if (distance(entity, obstacle) < obstacle.r + entity.r * 0.45) {
        factor = Math.min(factor, obstacle.slow || 0.7);
      }
    }
    return factor;
  }

  function resolveObstacleCollision(entity, obstacles) {
    for (const obstacle of obstacles) {
      if (obstacle.destroyed || !obstacle.solid) continue;
      const dx = entity.x - obstacle.x;
      const dy = entity.y - obstacle.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const minDist = entity.r + obstacle.r;
      if (dist < minDist) {
        const push = minDist - dist;
        entity.x += (dx / dist) * push;
        entity.y += (dy / dist) * push;
      }
    }
  }

  function createWavePlan(wave, level) {
    const bossWave = wave % BOSS_WAVE_INTERVAL === 0;
    const rushers = 4 + wave + level;
    const gunners = wave >= 2 ? 1 + Math.floor(wave / 2) : 0;
    const tanks = wave >= 3 ? Math.floor((wave + 1) / 3) : 0;
    const queue = [];

    for (let i = 0; i < rushers; i++) queue.push("rusher");
    for (let i = 0; i < gunners; i++) queue.push("gunner");
    for (let i = 0; i < tanks; i++) queue.push("tank");

    const shuffled = shuffle(queue);
    if (bossWave) {
      shuffled.splice(Math.floor(shuffled.length * 0.6), 0, "boss");
      shuffled.push("gunner", "tank");
    }

    return {
      bossWave,
      queue: shuffled,
      spawnCadence: bossWave ? 0.62 : Math.max(0.26, 0.56 - wave * 0.015),
      maxOnField: bossWave ? 6 : Math.min(11, 5 + Math.floor(wave / 2))
    };
  }

  function buildEnemyFromType(type, state, width = CANVAS_WIDTH, height = CANVAS_HEIGHT) {
    const archetype = ENEMY_ARCHETYPES[type] || ENEMY_ARCHETYPES.rusher;
    const cfg = LEVELS[state.level];
    const side = Math.floor(rand(0, 4));
    let x = 0;
    let y = 0;
    const margin = 38;

    if (side === 0) {
      x = rand(margin, width - margin);
      y = -32;
    }
    if (side === 1) {
      x = width + 32;
      y = rand(margin, height - margin);
    }
    if (side === 2) {
      x = rand(margin, width - margin);
      y = height + 32;
    }
    if (side === 3) {
      x = -32;
      y = rand(margin, height - margin);
    }

    const waveScale = 1 + (state.wave - 1) * 0.16 + (state.level - 1) * 0.05;
    const hpMax = cfg.enemyHp * archetype.hpMul * waveScale * (type === "boss" ? 3.2 : 2.9);
    const enemy = {
      id: `enemy-${++state.enemySeq}`,
      type,
      title: archetype.title,
      x,
      y,
      r: archetype.radius,
      angle: 0,
      bodyAngle: 0,
      hp: hpMax,
      hpMax,
      speed: cfg.enemySpeed * archetype.speedMul * (1 + (state.wave - 1) * 0.025),
      shootTimer: rand(cfg.enemyShoot[0], cfg.enemyShoot[1]) * archetype.shootRateMul,
      shootMin: cfg.enemyShoot[0] * archetype.shootRateMul,
      shootMax: cfg.enemyShoot[1] * archetype.shootRateMul,
      bulletSpeed: 245 * archetype.bulletSpeedMul,
      bulletDamage: cfg.hitDamage * archetype.bulletDamageMul,
      contactDamage: cfg.hitDamage * archetype.contactDamageMul,
      preferredRange: archetype.preferredRange,
      rangeBand: archetype.rangeBand,
      scoreValue: archetype.scoreValue,
      shots: archetype.shots,
      spread: archetype.spread,
      profileKey: archetype.profile,
      boss: type === "boss",
      strafeDir: Math.random() > 0.5 ? 1 : -1,
      strafeTimer: rand(0.4, 1.1)
    };

    return enemy;
  }

  function spawnEnemy(state, type, width = CANVAS_WIDTH, height = CANVAS_HEIGHT) {
    const enemy = buildEnemyFromType(type || "rusher", state, width, height);
    state.enemies.push(enemy);
    return enemy;
  }

  function addParticle(state, x, y, color, count, force) {
    for (let i = 0; i < count; i++) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(force * 20, force * 55);
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: rand(0.2, 0.6),
        color,
        size: rand(1.5, 4.2)
      });
    }
  }

  function addRing(state, x, y, color, maxR, life) {
    state.rings.push({ x, y, color, r: 3, maxR, life, maxLife: life });
  }

  function addExplosion(state, x, y, scale = 1) {
    state.explosions.push({ x, y, t: 0, scale });
  }

  function maybeDropLoot(state, x, y, assets) {
    const dropRate = clamp(LEVELS[state.level].drop + state.dropBonus, 0.12, 0.82);
    if (Math.random() > dropRate) return;

    const roll = Math.random();
    const kind = roll < 0.25 ? "hp" : roll < 0.5 ? "speed" : roll < 0.78 ? "damage" : "missile";
    const icon = kind === "hp"
      ? assets.lootHp
      : kind === "speed"
        ? assets.lootSpeed
        : kind === "damage"
          ? assets.lootDamage
          : assets.lootMissile;
    const color = kind === "hp" ? "#67ff93" : kind === "speed" ? "#67cfff" : kind === "damage" ? "#ffd06f" : "#ff8f72";
    const label = kind === "hp" ? "HP" : kind === "speed" ? "SPD" : kind === "damage" ? "DMG" : "MSL";

    state.loots.push({ x, y, kind, t: 0, r: 14, icon, color, label, vx: 0, vy: 0 });
  }

  function addPickupFx(state, x, y, color) {
    addParticle(state, x, y, color, 26, 2.2);
    addParticle(state, x, y, "#ffffff", 12, 1.8);
    addRing(state, x, y, color, 30, 0.24);
    addRing(state, x, y, "#ffffff", 22, 0.18);
  }

  function killEnemy(state, enemy, assets) {
    state.score += enemy.scoreValue || 1;
    state.kills += 1;
    maybeDropLoot(state, enemy.x, enemy.y, assets);
    addExplosion(state, enemy.x, enemy.y, enemy.boss ? 1.5 : 1);
    addParticle(state, enemy.x, enemy.y, enemy.boss ? "#ffb66a" : "#ff9a62", enemy.boss ? 52 : 30, enemy.boss ? 3.0 : 2.3);
  }

  function damageObstacle(state, obstacle, amount, assets) {
    if (!obstacle || obstacle.destroyed || !obstacle.destructible) return false;
    obstacle.hp -= amount;
    if (obstacle.hp <= 0) {
      destroyObstacle(state, obstacle, assets);
    }
    return true;
  }

  function destroyObstacle(state, obstacle, assets) {
    if (!obstacle || obstacle.destroyed) return;
    obstacle.destroyed = true;
    obstacle.hp = 0;
    obstacle.solid = false;

    if (!obstacle.explosive) return;

    addExplosion(state, obstacle.x, obstacle.y, 0.95);
    addRing(state, obstacle.x, obstacle.y, "#ffb574", obstacle.blastRadius, 0.3);
    addParticle(state, obstacle.x, obstacle.y, "#ff9f5d", 56, 3.3);

    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const enemy = state.enemies[i];
      const distToEnemy = distance(enemy, obstacle);
      if (distToEnemy > obstacle.blastRadius + enemy.r) continue;
      const scale = 1 - distToEnemy / obstacle.blastRadius;
      enemy.hp -= Math.max(1.2, obstacle.blastDamage * scale);
      if (enemy.hp <= 0) {
        state.enemies.splice(i, 1);
        killEnemy(state, enemy, assets);
      }
    }

    const player = state.player;
    if (player) {
      const distToPlayer = distance(player, obstacle);
      if (distToPlayer <= obstacle.blastRadius + player.r) {
        const scale = 1 - distToPlayer / obstacle.blastRadius;
        player.hp -= Math.max(1.5, obstacle.blastDamage * 0.85 * scale) * (1 - player.damageReduction);
        state.hitFlash = Math.max(state.hitFlash, 0.2);
        state.cameraShake = Math.max(state.cameraShake, 0.12);
      }
    }

    for (const other of state.obstacles) {
      if (other === obstacle || other.destroyed || !other.destructible) continue;
      const distToOther = distance(other, obstacle);
      if (distToOther <= obstacle.blastRadius + other.r) {
        damageObstacle(state, other, obstacle.blastDamage * 0.9, assets);
      }
    }
  }

  function useMissile(state, showState) {
    if (state.gameOver || state.paused || state.missileStock <= 0) {
      if (state.missileStock <= 0) showState("No Missile", "#ff9f9f", 700);
      return;
    }

    const player = state.player;
    state.missileStock -= 1;
    state.bullets.push({
      x: player.x + Math.cos(player.angle) * 18,
      y: player.y + Math.sin(player.angle) * 18,
      vx: Math.cos(player.angle) * 320,
      vy: Math.sin(player.angle) * 320,
      r: 11,
      life: 1.4,
      damage: 8 + player.damageBoost + player.missileDamageBonus,
      missile: true,
      blastRadius: 120 + player.missileRadiusBonus,
      trail: []
    });
    showState("MISSILE LAUNCHED", "#ffd38b", 700);
  }

  function activateShield(state, showState) {
    if (state.gameOver || state.paused || state.shieldActive) return;

    if (state.shieldCooldown > 0) {
      showState(`Shield cd ${Math.ceil(state.shieldCooldown)}s`, "#9bd6ff", 650);
      return;
    }

    state.shieldActive = true;
    state.shieldTimer = 3.5 + state.player.shieldDurationBonus;
    state.shieldCooldown = Math.max(5, 12 - state.player.shieldCooldownReduction);
    showState("SHIELD ACTIVE", "#98e6ff", 750);
    addParticle(state, state.player.x, state.player.y, "#8fdfff", 20, 1.5);
  }

  function shootPlayer(state) {
    const cfg = fireConfig(state.score);
    if (state.fireCooldown > 0) return;

    const player = state.player;
    state.fireCooldown = cfg.cooldown / (1 + player.fireRateBonus);
    player.tankLevel = cfg.level;

    for (const offset of cfg.barrels) {
      const bulletSpeed = cfg.bulletSpeed + player.moveSpeedBonus * 0.4;
      const vx = Math.cos(player.angle) * bulletSpeed + Math.cos(player.angle + Math.PI / 2) * offset * 4;
      const vy = Math.sin(player.angle) * bulletSpeed + Math.sin(player.angle + Math.PI / 2) * offset * 4;
      state.bullets.push({
        x: player.x + Math.cos(player.angle) * 18 - Math.sin(player.angle) * offset,
        y: player.y + Math.sin(player.angle) * 18 + Math.cos(player.angle) * offset,
        vx,
        vy,
        r: 6,
        life: 1.1,
        damage: cfg.dmg + player.damageBoost,
        missile: false,
        trail: []
      });
    }

    addRing(state, player.x + Math.cos(player.angle) * 20, player.y + Math.sin(player.angle) * 20, "#ffd38b", 12, 0.12);
  }

  function explodeMissile(state, x, y, radius, damage, assets) {
    addExplosion(state, x, y, 1.2);
    addRing(state, x, y, "#ffd8a8", radius, 0.28);
    addParticle(state, x, y, "#ffb57a", 80, 3.8);

    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const enemy = state.enemies[i];
      const distToEnemy = Math.hypot(enemy.x - x, enemy.y - y);
      if (distToEnemy > radius + enemy.r) continue;
      const scale = 1 - distToEnemy / radius;
      enemy.hp -= Math.max(1.3, damage * scale);
      if (enemy.hp <= 0) {
        state.enemies.splice(i, 1);
        killEnemy(state, enemy, assets);
      }
    }

    for (const obstacle of state.obstacles) {
      if (obstacle.destroyed || !obstacle.destructible) continue;
      const distToObstacle = distance(obstacle, { x, y });
      if (distToObstacle <= radius + obstacle.r) {
        damageObstacle(state, obstacle, damage * 1.1, assets);
      }
    }
  }

  function hitEnemy(state, bullet, enemy, bulletIndex, enemyIndex, assets) {
    if (bullet.missile) {
      explodeMissile(state, bullet.x, bullet.y, bullet.blastRadius, bullet.damage, assets);
      state.bullets.splice(bulletIndex, 1);
      return;
    }

    enemy.hp -= bullet.damage;
    addParticle(state, bullet.x, bullet.y, "#ffd89a", 24, 1.9);
    addRing(state, bullet.x, bullet.y, "#ffd89a", 24, 0.22);
    addRing(state, bullet.x, bullet.y, "#ff7c56", 16, 0.16);
    state.bullets.splice(bulletIndex, 1);

    if (enemy.hp <= 0) {
      state.enemies.splice(enemyIndex, 1);
      killEnemy(state, enemy, assets);
    }
  }

  function collectLoot(state, loot, showState) {
    const player = state.player;
    if (loot.kind === "hp") player.hp = Math.min(player.maxHp, player.hp + 25);
    if (loot.kind === "speed") player.speedBoost = Math.min(120, player.speedBoost + 14);
    if (loot.kind === "damage") player.damageBoost = Math.min(5.2, player.damageBoost + 0.45);
    if (loot.kind === "missile") state.missileStock += 1;

    showState(`+ ${loot.kind.toUpperCase()}`, "#9fffc1", 700);
    addPickupFx(state, loot.x, loot.y, loot.color);
    state.pickupToast = {
      text: `PICKUP ${loot.label}`,
      color: loot.color,
      icon: loot.icon,
      life: 0.7,
      max: 0.7
    };
  }

  function rollUpgradeChoices() {
    return shuffle(UPGRADE_POOL).slice(0, 3);
  }

  function applyUpgrade(state, upgrade) {
    const player = state.player;
    const effects = upgrade.effects || {};

    player.maxHp += effects.maxHp || 0;
    player.hp = Math.min(player.maxHp, player.hp + (effects.heal || 0));
    player.moveSpeedBonus += effects.moveSpeed || 0;
    player.damageBoost += effects.damage || 0;
    player.fireRateBonus += effects.fireRate || 0;
    player.missileDamageBonus += effects.missileDamage || 0;
    player.missileRadiusBonus += effects.missileRadius || 0;
    player.shieldDurationBonus += effects.shieldDuration || 0;
    player.shieldCooldownReduction += effects.shieldCooldown || 0;
    player.lootMagnet += effects.lootMagnet || 0;
    player.damageReduction = clamp(player.damageReduction + (effects.damageReduction || 0), 0, 0.45);
    state.dropBonus += effects.dropBonus || 0;
    state.missileStock += effects.missileStock || 0;
  }

  window.TankGameEntities = {
    fireConfig,
    createPlayer,
    createGameState,
    createMapObstacles,
    createWavePlan,
    terrainSlowFactor,
    resolveObstacleCollision,
    spawnEnemy,
    addParticle,
    addRing,
    addExplosion,
    maybeDropLoot,
    addPickupFx,
    damageObstacle,
    destroyObstacle,
    useMissile,
    activateShield,
    shootPlayer,
    explodeMissile,
    hitEnemy,
    collectLoot,
    rollUpgradeChoices,
    applyUpgrade
  };
})();

(() => {
  const CANVAS_WIDTH = 900;
  const CANVAS_HEIGHT = 550;

  const HIGH_SCORE_KEY = "tank_canvas_high_score_v1";
  const KEYBIND_KEY = "tank_canvas_keybind_v1";
  const BOSS_WAVE_INTERVAL = 4;

  const LEVELS = {
    1: { label: "De", spawn: 1.45, enemySpeed: 82, enemyHp: 2, enemyShoot: [1.3, 2.3], hitDamage: 9, drop: 0.46 },
    2: { label: "Vua", spawn: 1.1, enemySpeed: 112, enemyHp: 2.8, enemyShoot: [1.0, 1.75], hitDamage: 12, drop: 0.36 },
    3: { label: "Kho", spawn: 0.82, enemySpeed: 142, enemyHp: 3.5, enemyShoot: [0.78, 1.4], hitDamage: 15, drop: 0.28 }
  };

  const ASSET_BASE = "public/assets/tank-pack/PNG/Default size";
  const ASSET_PATHS = {
    tankBodyLv1: `${ASSET_BASE}/tankBody_green_outline.png`,
    tankBodyLv2: `${ASSET_BASE}/tankBody_blue_outline.png`,
    tankBodyLv3: `${ASSET_BASE}/tankBody_huge_outline.png`,
    enemyScoutBody: `${ASSET_BASE}/tankBody_red_outline.png`,
    enemyGunnerBody: `${ASSET_BASE}/tankBody_sand_outline.png`,
    enemyTankBody: `${ASSET_BASE}/tankBody_darkLarge_outline.png`,
    enemyBossBody: `${ASSET_BASE}/tankBody_bigRed_outline.png`,
    barrelLv1: `${ASSET_BASE}/tankGreen_barrel1_outline.png`,
    barrelLv2: `${ASSET_BASE}/tankBlue_barrel2_outline.png`,
    barrelLv3: `${ASSET_BASE}/specialBarrel4_outline.png`,
    enemyScoutBarrel: `${ASSET_BASE}/tankRed_barrel2_outline.png`,
    enemyGunnerBarrel: `${ASSET_BASE}/tankSand_barrel3_outline.png`,
    enemyTankBarrel: `${ASSET_BASE}/tankDark_barrel3_outline.png`,
    enemyBossBarrel: `${ASSET_BASE}/specialBarrel7_outline.png`,
    bulletPlayer: `${ASSET_BASE}/bulletGreen2_outline.png`,
    bulletEnemy: `${ASSET_BASE}/bulletRed2_outline.png`,
    missile: `${ASSET_BASE}/shotLarge.png`,
    shield: "public/assets/kenney_board-game-icons/PNG/Double (128px)/shield.png",
    explosion1: `${ASSET_BASE}/explosion1.png`,
    explosion2: `${ASSET_BASE}/explosion2.png`,
    explosion3: `${ASSET_BASE}/explosion3.png`,
    explosion4: `${ASSET_BASE}/explosion4.png`,
    explosion5: `${ASSET_BASE}/explosion5.png`,
    smoke1: `${ASSET_BASE}/explosionSmoke1.png`,
    smoke2: `${ASSET_BASE}/explosionSmoke2.png`,
    smoke3: `${ASSET_BASE}/explosionSmoke3.png`,
    smoke4: `${ASSET_BASE}/explosionSmoke4.png`,
    smoke5: `${ASSET_BASE}/explosionSmoke5.png`,
    crateMetal: `${ASSET_BASE}/crateMetal.png`,
    crateWood: `${ASSET_BASE}/crateWood.png`,
    oilSmall: `${ASSET_BASE}/oilSpill_small.png`,
    oilLarge: `${ASSET_BASE}/oilSpill_large.png`,
    barrelHazard: `${ASSET_BASE}/barrelRed_top.png`,
    lootHp: "public/assets/kenney_board-game-icons/PNG/Double (128px)/flask_full.png",
    lootSpeed: "public/assets/kenney_board-game-icons/PNG/Double (128px)/arrow_right.png",
    lootDamage: "public/assets/kenney_board-game-icons/PNG/Double (128px)/sword.png",
    lootMissile: "public/assets/custom-icons/missile.svg"
  };

  const TANK_VISUAL = {
    1: { body: "tankBodyLv1", barrel: "barrelLv1", bodyScale: 0.92, barrelScale: 0.95, barrelPivot: 0.8 },
    2: { body: "tankBodyLv2", barrel: "barrelLv2", bodyScale: 0.92, barrelScale: 1.0, barrelPivot: 0.83 },
    3: { body: "tankBodyLv3", barrel: "barrelLv3", bodyScale: 0.76, barrelScale: 1.12, barrelPivot: 0.87 },
    enemyScout: { body: "enemyScoutBody", barrel: "enemyScoutBarrel", bodyScale: 0.88, barrelScale: 0.96, barrelPivot: 0.82 },
    enemyGunner: { body: "enemyGunnerBody", barrel: "enemyGunnerBarrel", bodyScale: 0.9, barrelScale: 0.98, barrelPivot: 0.82 },
    enemyTank: { body: "enemyTankBody", barrel: "enemyTankBarrel", bodyScale: 0.88, barrelScale: 1.02, barrelPivot: 0.83 },
    enemyBoss: { body: "enemyBossBody", barrel: "enemyBossBarrel", bodyScale: 0.92, barrelScale: 1.18, barrelPivot: 0.87 }
  };

  const ENEMY_ARCHETYPES = {
    rusher: {
      title: "Rusher",
      profile: "enemyScout",
      hpMul: 1.0,
      speedMul: 1.22,
      preferredRange: 92,
      rangeBand: 38,
      shootRateMul: 1.08,
      bulletSpeedMul: 0.95,
      bulletDamageMul: 0.85,
      contactDamageMul: 1.1,
      radius: 20,
      scoreValue: 1,
      shots: 1,
      spread: 0.08
    },
    gunner: {
      title: "Gunner",
      profile: "enemyGunner",
      hpMul: 1.15,
      speedMul: 0.92,
      preferredRange: 232,
      rangeBand: 54,
      shootRateMul: 0.82,
      bulletSpeedMul: 1.2,
      bulletDamageMul: 1.0,
      contactDamageMul: 0.85,
      radius: 21,
      scoreValue: 2,
      shots: 2,
      spread: 0.12
    },
    tank: {
      title: "Tank",
      profile: "enemyTank",
      hpMul: 2.6,
      speedMul: 0.72,
      preferredRange: 138,
      rangeBand: 42,
      shootRateMul: 1.18,
      bulletSpeedMul: 0.88,
      bulletDamageMul: 1.3,
      contactDamageMul: 1.5,
      radius: 24,
      scoreValue: 3,
      shots: 1,
      spread: 0.04
    },
    boss: {
      title: "Boss",
      profile: "enemyBoss",
      hpMul: 8.8,
      speedMul: 0.84,
      preferredRange: 216,
      rangeBand: 64,
      shootRateMul: 0.68,
      bulletSpeedMul: 1.32,
      bulletDamageMul: 1.55,
      contactDamageMul: 2.0,
      radius: 28,
      scoreValue: 10,
      shots: 5,
      spread: 0.4
    }
  };

  const UPGRADE_POOL = [
    {
      id: "reinforced_hull",
      title: "Reinforced Hull",
      description: "+25 max HP and heal 25 instantly.",
      effects: { maxHp: 25, heal: 25 }
    },
    {
      id: "turbo_tracks",
      title: "Turbo Tracks",
      description: "+22 move speed. Easier kiting and repositioning.",
      effects: { moveSpeed: 22 }
    },
    {
      id: "overclock_loader",
      title: "Overclock Loader",
      description: "+18% fire rate for all main cannon shots.",
      effects: { fireRate: 0.18 }
    },
    {
      id: "high_impact_shells",
      title: "High-Impact Shells",
      description: "+0.45 weapon damage on every normal shot.",
      effects: { damage: 0.45 }
    },
    {
      id: "warhead_tuning",
      title: "Warhead Tuning",
      description: "+1 missile, +3 missile damage and +26 blast radius.",
      effects: { missileStock: 1, missileDamage: 3, missileRadius: 26 }
    },
    {
      id: "shield_capacitor",
      title: "Shield Capacitor",
      description: "+0.9s shield duration and -2s shield cooldown.",
      effects: { shieldDuration: 0.9, shieldCooldown: 2 }
    },
    {
      id: "salvage_radar",
      title: "Salvage Radar",
      description: "+9% loot drop chance and wider pickup magnet.",
      effects: { dropBonus: 0.09, lootMagnet: 42 }
    },
    {
      id: "reactive_armor",
      title: "Reactive Armor",
      description: "Reduce incoming damage by 10%.",
      effects: { damageReduction: 0.1 }
    }
  ];

  function normalizeKey(key) {
    const value = String(key || "").toLowerCase();
    if (value === " ") return "space";
    if (value === "mouse1" || value === "leftclick" || value === "mouseleft") return "mouseleft";
    return value;
  }

  function keyLabel(key) {
    if (key === "mouseleft") return "Mouse Left";
    return key === "space" ? "Space" : String(key || "").toUpperCase();
  }

  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function formatTime(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const mm = String(Math.floor(total / 60)).padStart(2, "0");
    const ss = String(total % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function loadJson(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "");
      return value && typeof value === "object" ? value : fallback;
    } catch {
      return fallback;
    }
  }

  function loadHighScores() {
    const scores = loadJson(HIGH_SCORE_KEY, {});
    return {
      1: Number(scores[1] || 0),
      2: Number(scores[2] || 0),
      3: Number(scores[3] || 0)
    };
  }

  function saveHighScores(highScores) {
    localStorage.setItem(HIGH_SCORE_KEY, JSON.stringify(highScores));
  }

  function loadKeyBindings() {
    const bindings = loadJson(KEYBIND_KEY, {});
    return {
      missile: normalizeKey(bindings.missile || "f"),
      shield: normalizeKey(bindings.shield || "g")
    };
  }

  function saveKeyBindings(keyBindings) {
    localStorage.setItem(KEYBIND_KEY, JSON.stringify(keyBindings));
  }

  window.TankGameConfig = {
    CANVAS_WIDTH,
    CANVAS_HEIGHT,
    HIGH_SCORE_KEY,
    KEYBIND_KEY,
    BOSS_WAVE_INTERVAL,
    LEVELS,
    ASSET_BASE,
    ASSET_PATHS,
    TANK_VISUAL,
    ENEMY_ARCHETYPES,
    UPGRADE_POOL,
    normalizeKey,
    keyLabel,
    rand,
    clamp,
    formatTime,
    distance,
    loadJson,
    loadHighScores,
    saveHighScores,
    loadKeyBindings,
    saveKeyBindings
  };
})();

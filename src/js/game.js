const ui = {
  hp: document.getElementById("hp"),
  speed: document.getElementById("speed"),
  damage: document.getElementById("damage"),
  score: document.getElementById("score"),
  highScore: document.getElementById("highScore"),
  kills: document.getElementById("kills"),
  liveTime: document.getElementById("liveTime"),
  tankLevel: document.getElementById("tankLevel"),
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
  closeGameOverBtn: document.getElementById("closeGameOverBtn")
};

const gameHost = document.getElementById("game");
const canvas = document.createElement("canvas");
canvas.width = 900;
canvas.height = 550;
canvas.style.width = "100%";
canvas.style.height = "100%";
canvas.style.display = "block";
gameHost.innerHTML = "";
gameHost.appendChild(canvas);
const ctx = canvas.getContext("2d");

const HIGH_SCORE_KEY = "tank_canvas_high_score_v1";
const KEYBIND_KEY = "tank_canvas_keybind_v1";

const LEVELS = {
  1: { label: "De", spawn: 1.45, enemySpeed: 82, enemyHp: 2, enemyShoot: [1.3, 2.3], hitDamage: 9, drop: 0.46 },
  2: { label: "Vua", spawn: 1.1, enemySpeed: 112, enemyHp: 2.8, enemyShoot: [1.0, 1.75], hitDamage: 12, drop: 0.36 },
  3: { label: "Kho", spawn: 0.82, enemySpeed: 142, enemyHp: 3.5, enemyShoot: [0.78, 1.4], hitDamage: 15, drop: 0.28 }
};

const keys = {};

function normalizeKey(key) {
  const k = String(key || "").toLowerCase();
  if (k === " ") return "space";
  if (k === "mouse1" || k === "leftclick" || k === "mouseleft") return "mouseleft";
  return k;
}

function keyLabel(k) {
  if (k === "mouseleft") return "Mouse Left";
  return k === "space" ? "Space" : k.toUpperCase();
}

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function loadJson(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "");
    return v && typeof v === "object" ? v : fallback;
  } catch {
    return fallback;
  }
}

const highScores = {
  1: Number(loadJson(HIGH_SCORE_KEY, {})[1] || 0),
  2: Number(loadJson(HIGH_SCORE_KEY, {})[2] || 0),
  3: Number(loadJson(HIGH_SCORE_KEY, {})[3] || 0)
};

let keyBindings = (() => {
  const j = loadJson(KEYBIND_KEY, {});
  return {
    missile: normalizeKey(j.missile || "f"),
    shield: normalizeKey(j.shield || "g")
  };
})();

const assets = {};
const ASSET_BASE = "public/assets/tank-pack/PNG/Default size";
const ASSET_PATHS = {
  tankBodyLv1: `${ASSET_BASE}/tankBody_green_outline.png`,
  tankBodyLv2: `${ASSET_BASE}/tankBody_blue_outline.png`,
  tankBodyLv3: `${ASSET_BASE}/tankBody_huge_outline.png`,
  tankBodyEnemy: `${ASSET_BASE}/tankBody_red_outline.png`,
  barrelLv1: `${ASSET_BASE}/tankGreen_barrel1_outline.png`,
  barrelLv2: `${ASSET_BASE}/tankBlue_barrel2_outline.png`,
  barrelLv3: `${ASSET_BASE}/specialBarrel4_outline.png`,
  barrelEnemy: `${ASSET_BASE}/tankRed_barrel2_outline.png`,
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
  crate: `${ASSET_BASE}/crateMetal.png`,
  oil: `${ASSET_BASE}/oilSpill_small.png`,
  lootHp: "public/assets/kenney_board-game-icons/PNG/Double (128px)/flask_full.png",
  lootSpeed: "public/assets/kenney_board-game-icons/PNG/Double (128px)/arrow_right.png",
  lootDamage: "public/assets/kenney_board-game-icons/PNG/Double (128px)/sword.png",
  lootMissile: "public/assets/kenney_board-game-icons/PNG/Double (128px)/exploding.png"
};

const TANK_VISUAL = {
  1: { body: "tankBodyLv1", barrel: "barrelLv1", bodyScale: 0.92, barrelScale: 0.95, barrelPivot: 0.8 },
  2: { body: "tankBodyLv2", barrel: "barrelLv2", bodyScale: 0.92, barrelScale: 1.0, barrelPivot: 0.83 },
  3: { body: "tankBodyLv3", barrel: "barrelLv3", bodyScale: 0.76, barrelScale: 1.12, barrelPivot: 0.87 },
  enemy: { body: "tankBodyEnemy", barrel: "barrelEnemy", bodyScale: 0.88, barrelScale: 0.96, barrelPivot: 0.82 }
};

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function loadAssets() {
  const entries = Object.entries(ASSET_PATHS);
  for (const [key, src] of entries) {
    assets[key] = await loadImage(src);
  }
}

const bgLayer = document.createElement("canvas");
bgLayer.width = canvas.width;
bgLayer.height = canvas.height;
const bgCtx = bgLayer.getContext("2d");

function buildBackground() {
  bgCtx.clearRect(0, 0, canvas.width, canvas.height);
  const g = bgCtx.createLinearGradient(0, 0, canvas.width, canvas.height);
  g.addColorStop(0, "#101a2f");
  g.addColorStop(1, "#0b1427");
  bgCtx.fillStyle = g;
  bgCtx.fillRect(0, 0, canvas.width, canvas.height);

  bgCtx.strokeStyle = "rgba(148,163,184,0.13)";
  for (let x = 0; x <= canvas.width; x += 50) {
    bgCtx.beginPath();
    bgCtx.moveTo(x, 0);
    bgCtx.lineTo(x, canvas.height);
    bgCtx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += 50) {
    bgCtx.beginPath();
    bgCtx.moveTo(0, y);
    bgCtx.lineTo(canvas.width, y);
    bgCtx.stroke();
  }

  for (let i = 0; i < 18; i++) {
    const x = rand(30, canvas.width - 30);
    const y = rand(30, canvas.height - 30);
    const img = i % 2 === 0 ? assets.crate : assets.oil;
    if (img) bgCtx.drawImage(img, x - img.width / 2, y - img.height / 2);
  }
}

const state = {
  running: true,
  paused: false,
  gameOver: false,
  level: Number(ui.level.value) || 2,
  score: 0,
  kills: 0,
  missileStock: 0,
  spawnTimer: 0,
  elapsed: 0,
  message: "",
  messageColor: "#ffd599",
  messageUntil: 0,
  player: null,
  enemies: [],
  bullets: [],
  enemyBullets: [],
  loots: [],
  particles: [],
  rings: [],
  explosions: [],
  shieldActive: false,
  shieldTimer: 0,
  shieldCooldown: 0,
  fireCooldown: 0,
  settingsCapture: null
  ,
  mouse: { x: canvas.width * 0.5, y: canvas.height * 0.5, active: false },
  pickupToast: null,
  hitFlash: 0,
  shieldFlash: 0,
  cameraShake: 0,
  roundIntro: 0
};

function fireConfig() {
  if (state.score >= 20) return { level: 3, barrels: [-10, 0, 10], cooldown: 0.12, dmg: 1.7, bulletSpeed: 430 };
  if (state.score >= 8) return { level: 2, barrels: [-7, 7], cooldown: 0.16, dmg: 1.35, bulletSpeed: 405 };
  return { level: 1, barrels: [0], cooldown: 0.21, dmg: 1, bulletSpeed: 380 };
}

function createPlayer() {
  return {
    x: canvas.width * 0.35,
    y: canvas.height * 0.65,
    r: 20,
    angle: -0.4,
    bodyAngle: -0.4,
    hp: 100,
    speedBoost: 0,
    damageBoost: 0,
    tankLevel: 1
  };
}

function showState(text, color = "#ffd599", ms = 900) {
  state.message = text;
  state.messageColor = color;
  state.messageUntil = performance.now() + ms;
  ui.state.textContent = text;
  ui.state.style.color = color;
}

function clearStateIfNeeded(now) {
  if (now >= state.messageUntil) {
    state.message = "";
    ui.state.textContent = "";
  }
}

function spawnEnemy() {
  const cfg = LEVELS[state.level];
  const side = Math.floor(rand(0, 4));
  let x = 0;
  let y = 0;
  if (side === 0) { x = rand(30, 870); y = -30; }
  if (side === 1) { x = 930; y = rand(30, 520); }
  if (side === 2) { x = rand(30, 870); y = 580; }
  if (side === 3) { x = -30; y = rand(30, 520); }

  state.enemies.push({
    x,
    y,
    r: 20,
    angle: 0,
    hp: cfg.enemyHp,
    speed: cfg.enemySpeed,
    shootTimer: rand(cfg.enemyShoot[0], cfg.enemyShoot[1])
  });
}

function addParticle(x, y, color, count, force) {
  for (let i = 0; i < count; i++) {
    const a = rand(0, Math.PI * 2);
    const sp = rand(force * 20, force * 55);
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.2, 0.6), color, size: rand(1.5, 4.2) });
  }
}

function addRing(x, y, color, maxR, life) {
  state.rings.push({ x, y, color, r: 3, maxR, life, maxLife: life });
}

function addExplosion(x, y, scale = 1) {
  state.explosions.push({ x, y, t: 0, scale });
}

function tankVisualSize(entity, profileKey) {
  const profile = TANK_VISUAL[profileKey];
  if (!profile) return entity.r * 2;
  const body = assets[profile.body];
  if (!body) return entity.r * 2.4;
  return Math.max(body.width * profile.bodyScale, body.height * profile.bodyScale);
}

function maybeDropLoot(x, y) {
  if (Math.random() > LEVELS[state.level].drop) return;
  const roll = Math.random();
  const kind = roll < 0.27 ? "hp" : roll < 0.54 ? "speed" : roll < 0.81 ? "damage" : "missile";
  const icon = kind === "hp" ? assets.lootHp : kind === "speed" ? assets.lootSpeed : kind === "damage" ? assets.lootDamage : assets.lootMissile;
  const color = kind === "hp" ? "#67ff93" : kind === "speed" ? "#67cfff" : kind === "damage" ? "#ffd06f" : "#ff8f72";
  const label = kind === "hp" ? "HP" : kind === "speed" ? "SPD" : kind === "damage" ? "DMG" : "MSL";
  state.loots.push({ x, y, kind, t: 0, r: 14, icon, color, label });
}

function addPickupFx(x, y, color) {
  addParticle(x, y, color, 26, 2.2);
  addParticle(x, y, "#ffffff", 12, 1.8);
  addRing(x, y, color, 30, 0.24);
  addRing(x, y, "#ffffff", 22, 0.18);
}

function useMissile() {
  if (state.gameOver || state.paused || state.missileStock <= 0) {
    if (state.missileStock <= 0) showState("No Missile", "#ff9f9f", 700);
    return;
  }

  state.missileStock -= 1;
  const p = state.player;
  state.bullets.push({
    x: p.x + Math.cos(p.angle) * 18,
    y: p.y + Math.sin(p.angle) * 18,
    vx: Math.cos(p.angle) * 320,
    vy: Math.sin(p.angle) * 320,
    r: 11,
    life: 1.4,
    damage: 8 + p.damageBoost,
    missile: true,
    blastRadius: 120,
    trail: []
  });
  showState("MISSILE LAUNCHED", "#ffd38b", 700);
}

function activateShield() {
  if (state.gameOver || state.paused) return;
  if (state.shieldActive) return;
  if (state.shieldCooldown > 0) {
    showState(`Shield cd ${Math.ceil(state.shieldCooldown)}s`, "#9bd6ff", 650);
    return;
  }
  state.shieldActive = true;
  state.shieldTimer = 3.5;
  state.shieldCooldown = 12;
  showState("SHIELD ACTIVE", "#98e6ff", 750);
  addParticle(state.player.x, state.player.y, "#8fdfff", 20, 1.5);
}

function shootPlayer() {
  const cfg = fireConfig();
  if (state.fireCooldown > 0) return;
  state.fireCooldown = cfg.cooldown;

  const p = state.player;
  p.tankLevel = cfg.level;

  for (const off of cfg.barrels) {
    const vx = Math.cos(p.angle) * cfg.bulletSpeed + Math.cos(p.angle + Math.PI / 2) * off * 4;
    const vy = Math.sin(p.angle) * cfg.bulletSpeed + Math.sin(p.angle + Math.PI / 2) * off * 4;
    state.bullets.push({
      x: p.x + Math.cos(p.angle) * 18 - Math.sin(p.angle) * off,
      y: p.y + Math.sin(p.angle) * 18 + Math.cos(p.angle) * off,
      vx,
      vy,
      r: 6,
      life: 1.1,
      damage: cfg.dmg + p.damageBoost,
      missile: false,
      trail: []
    });
  }
  addRing(p.x + Math.cos(p.angle) * 20, p.y + Math.sin(p.angle) * 20, "#ffd38b", 12, 0.12);
}

function explodeMissile(x, y, radius, damage) {
  addExplosion(x, y, 1.2);
  addRing(x, y, "#ffd8a8", radius, 0.28);
  addParticle(x, y, "#ffb57a", 80, 3.8);

  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    const d = Math.hypot(e.x - x, e.y - y);
    if (d > radius + e.r) continue;
    const scale = 1 - d / radius;
    e.hp -= Math.max(1.3, damage * scale);
    if (e.hp <= 0) {
      state.enemies.splice(i, 1);
      state.score += 1;
      state.kills += 1;
      maybeDropLoot(e.x, e.y);
      addExplosion(e.x, e.y, 1);
      addParticle(e.x, e.y, "#ff9a62", 36, 2.5);
    }
  }
}

function hitEnemy(b, e, idxBullet, idxEnemy) {
  if (b.missile) {
    explodeMissile(b.x, b.y, b.blastRadius, b.damage);
    state.bullets.splice(idxBullet, 1);
    return;
  }

  e.hp -= b.damage;
  addParticle(b.x, b.y, "#ffd89a", 24, 1.9);
  addRing(b.x, b.y, "#ffd89a", 24, 0.22);
  addRing(b.x, b.y, "#ff7c56", 16, 0.16);
  state.bullets.splice(idxBullet, 1);

  if (e.hp <= 0) {
    state.enemies.splice(idxEnemy, 1);
    state.score += 1;
    state.kills += 1;
    maybeDropLoot(e.x, e.y);
    addExplosion(e.x, e.y, 1);
    addParticle(e.x, e.y, "#ff9a62", 30, 2.3);
  }
}

function toGameOver() {
  state.gameOver = true;
  state.paused = true;
  state.cameraShake = 0;
  state.hitFlash = 0;
  state.shieldFlash = 0;
  ui.pauseBtn.textContent = "Pause";
  showState("GAME OVER", "#ff9c9c", 99999);

  if (state.score > highScores[state.level]) {
    highScores[state.level] = state.score;
    localStorage.setItem(HIGH_SCORE_KEY, JSON.stringify(highScores));
  }

  ui.gameOverScore.textContent = String(state.score);
  ui.gameOverTime.textContent = formatTime(state.elapsed);
  ui.gameOverTankLevel.textContent = `Lv${state.player.tankLevel}`;
  ui.gameOverHighScore.textContent = String(highScores[state.level]);
  ui.gameOverModal.classList.add("open");
}

function startRunWithCountdown() {
  resetRun();
  state.paused = true;
  state.roundIntro = 3;
}

function resetRun() {
  state.level = Number(ui.level.value) || 2;
  state.score = 0;
  state.kills = 0;
  state.missileStock = 0;
  state.spawnTimer = 0.2;
  state.elapsed = 0;
  state.gameOver = false;
  state.paused = false;
  state.fireCooldown = 0;

  state.player = createPlayer();
  state.enemies = [];
  state.bullets = [];
  state.enemyBullets = [];
  state.loots = [];
  state.particles = [];
  state.rings = [];
  state.explosions = [];

  state.shieldActive = false;
  state.shieldTimer = 0;
  state.shieldCooldown = 0;
  state.hitFlash = 0;
  state.shieldFlash = 0;
  state.cameraShake = 0;
  state.mouse.active = false;
  for (const k of Object.keys(keys)) keys[k] = false;

  ui.restartModal.classList.remove("open");
  ui.gameOverModal.classList.remove("open");
  ui.pauseBtn.textContent = "Pause";
  ui.state.textContent = "";

  updateUi(0);
}

function updateUi(now) {
  const p = state.player;
  ui.hp.textContent = String(Math.round(p.hp));
  ui.speed.textContent = (2.6 + p.speedBoost / 100).toFixed(2);
  ui.damage.textContent = (1 + p.damageBoost).toFixed(1);
  ui.score.textContent = String(state.score);
  ui.kills.textContent = String(state.kills);
  ui.tankLevel.textContent = `Lv${p.tankLevel}`;

  if (!state.gameOver) {
    state.elapsed = Math.max(0, state.elapsed);
  }
  ui.liveTime.textContent = formatTime(state.elapsed);

  if (state.score > highScores[state.level]) {
    highScores[state.level] = state.score;
    localStorage.setItem(HIGH_SCORE_KEY, JSON.stringify(highScores));
  }
  ui.highScore.textContent = String(highScores[state.level]);

  ui.hpBar.style.width = `${clamp(p.hp, 0, 100)}%`;
  ui.threatBar.style.width = `${clamp(state.enemies.length * 10 + state.level * 12, 0, 100)}%`;
  ui.missileCount.textContent = String(state.missileStock);

  if (state.shieldActive) {
    ui.shieldBtn.classList.add("active");
    ui.shieldCd.textContent = "ON";
  } else if (state.shieldCooldown > 0) {
    ui.shieldBtn.classList.remove("active");
    ui.shieldCd.textContent = `${Math.ceil(state.shieldCooldown)}s`;
  } else {
    ui.shieldBtn.classList.remove("active");
    ui.shieldCd.textContent = keyLabel(keyBindings.shield);
  }

  ui.missileKeyView.textContent = keyLabel(keyBindings.missile);
  ui.shieldKeyView.textContent = keyLabel(keyBindings.shield);
  if (state.message) {
    ui.state.textContent = state.message;
    ui.state.style.color = state.messageColor;
  }
}

function drawSprite(img, x, y, angle, scale = 1) {
  if (!img) return;
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function drawBarrelSprite(img, x, y, angle, scale = 1, pivotRatio = 0.82) {
  if (!img) return;
  const w = img.width * scale;
  const h = img.height * scale;
  const pivotY = h * pivotRatio;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(img, -w / 2, -pivotY, w, h);
  ctx.restore();
}

function drawTank(entity, profileKey) {
  const profile = TANK_VISUAL[profileKey];
  if (!profile) return;
  const body = assets[profile.body];
  const barrel = assets[profile.barrel];
  const bodyAng = (entity.bodyAngle ?? entity.angle) + Math.PI / 2;
  const barrelAng = entity.angle + Math.PI / 2;
  drawSprite(body, entity.x, entity.y, bodyAng, profile.bodyScale);
  drawBarrelSprite(barrel, entity.x, entity.y, barrelAng, profile.barrelScale, profile.barrelPivot);
}

function drawCircle(x, y, r, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function render(now) {
  const shakePower = !state.gameOver && state.cameraShake > 0 ? state.cameraShake * 4 : 0;
  const shakeX = shakePower > 0 ? rand(-shakePower, shakePower) : 0;
  const shakeY = shakePower > 0 ? rand(-shakePower, shakePower) : 0;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(shakeX, shakeY);
  ctx.drawImage(bgLayer, 0, 0);

  for (const e of state.explosions) {
    const t = e.t;
    const idx = Math.min(4, Math.floor(t * 7));
    const ex = assets[`explosion${idx + 1}`];
    const sm = assets[`smoke${idx + 1}`];
    if (sm) drawSprite(sm, e.x, e.y, 0, 0.95 * e.scale + t * 0.8);
    if (ex) drawSprite(ex, e.x, e.y, 0, 0.8 * e.scale + t * 0.7);
  }

  for (const loot of state.loots) {
    const bob = Math.sin(loot.t * 8) * 4;
    drawCircle(loot.x, loot.y + bob, 19, loot.color, 0.16);
    drawCircle(loot.x, loot.y + bob, 13, loot.color, 0.38);
    drawCircle(loot.x, loot.y + bob, 7, "#ffffff", 0.15);
    if (loot.icon) {
      drawSprite(loot.icon, loot.x, loot.y + bob, loot.t * 0.7, 0.3);
    }
    for (let s = 0; s < 3; s++) {
      const a = loot.t * 2.8 + s * (Math.PI * 2 / 3);
      drawCircle(loot.x + Math.cos(a) * 15, loot.y + bob + Math.sin(a) * 15, 2.2, loot.color, 0.5);
    }
    ctx.save();
    ctx.font = "bold 12px Orbitron";
    ctx.textAlign = "center";
    ctx.fillStyle = "#f6fbff";
    ctx.fillText(loot.label, loot.x, loot.y + bob - 14);
    ctx.restore();
  }

  drawTank(state.player, state.player.tankLevel);

  for (const e of state.enemies) {
    drawTank(e, "enemy");
  }

  for (const b of state.bullets) {
    for (const t of b.trail) {
      drawCircle(t.x, t.y, b.missile ? 3.8 : 2.2, b.missile ? "#ff9d66" : "#ffe7b0", b.missile ? 0.33 : 0.22);
    }

    if (b.missile) {
      const ba = Math.atan2(b.vy, b.vx);
      drawCircle(b.x, b.y, 10, "#ffaf6d", 0.22);
      drawSprite(assets.missile, b.x, b.y, ba, 0.95);
      drawCircle(b.x - Math.cos(ba) * 8, b.y - Math.sin(ba) * 8, 4.5, "#ff8b4d", 0.9);
      drawCircle(b.x - Math.cos(ba) * 12, b.y - Math.sin(ba) * 12, 7.2, "#ff7a49", 0.3);
    } else {
      drawSprite(assets.bulletPlayer, b.x, b.y, Math.atan2(b.vy, b.vx), 0.6);
    }
  }

  for (const b of state.enemyBullets) {
    drawSprite(assets.bulletEnemy, b.x, b.y, Math.atan2(b.vy, b.vx), 0.6);
  }

  for (const p of state.particles) {
    drawCircle(p.x, p.y, p.size, p.color, clamp(p.life * 2, 0, 1));
  }

  for (const r of state.rings) {
    ctx.save();
    ctx.globalAlpha = clamp(r.life / r.maxLife, 0, 1);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (state.shieldActive) {
    const p = state.player;
    const base = tankVisualSize(p, p.tankLevel) * 0.5 + 10;
    const pulse = Math.sin(now * 0.012) * 5;
    const radiusA = base + pulse;
    const radiusB = base + 10 + pulse * 0.5;
    const alphaBoost = state.shieldFlash > 0 ? 0.18 : 0;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    drawCircle(p.x, p.y, radiusA + 8, "#7ed9ff", 0.14 + alphaBoost);
    drawCircle(p.x, p.y, radiusA, "#74d1ff", 0.2 + alphaBoost);
    ctx.strokeStyle = `rgba(162, 231, 255, ${0.62 + alphaBoost})`;
    ctx.lineWidth = 3.3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radiusA, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(123, 212, 255, ${0.42 + alphaBoost})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radiusB, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  if (state.pickupToast) {
    const a = clamp(state.pickupToast.life / state.pickupToast.max, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    const w = 240;
    const h = 44;
    const x = canvas.width / 2 - w / 2;
    const y = 22;
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, `${state.pickupToast.color}33`);
    grad.addColorStop(0.5, `${state.pickupToast.color}77`);
    grad.addColorStop(1, `${state.pickupToast.color}33`);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = `${state.pickupToast.color}cc`;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    if (state.pickupToast.icon) {
      drawSprite(state.pickupToast.icon, x + 22, y + h / 2, 0, 0.18);
    }
    ctx.font = "bold 22px Orbitron";
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(state.pickupToast.text, x + 44, y + 29);
    ctx.restore();
  }

  if (!state.gameOver && state.roundIntro > 0) {
    const n = Math.ceil(state.roundIntro);
    ctx.fillStyle = "rgba(2,5,10,0.56)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffdca8";
    ctx.font = "bold 66px Orbitron";
    ctx.textAlign = "center";
    ctx.fillText(String(n), canvas.width / 2, canvas.height / 2 - 8);
    ctx.font = "bold 24px Orbitron";
    ctx.fillStyle = "#d7e8ff";
    ctx.fillText("GET READY", canvas.width / 2, canvas.height / 2 + 34);
  }

  if (state.paused && state.roundIntro <= 0 && !ui.restartModal.classList.contains("open") && !ui.settingsModal.classList.contains("open") && !ui.gameOverModal.classList.contains("open") && !state.gameOver) {
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffe7b7";
    ctx.font = "bold 54px Orbitron";
    ctx.textAlign = "center";
    ctx.fillText("PAUSED", canvas.width / 2, canvas.height / 2);
  }

  if (state.hitFlash > 0) {
    ctx.save();
    ctx.globalAlpha = clamp(state.hitFlash, 0, 0.35);
    const g = ctx.createRadialGradient(state.player.x, state.player.y, 10, state.player.x, state.player.y, 240);
    g.addColorStop(0, "rgba(255,120,98,0.65)");
    g.addColorStop(1, "rgba(255,120,98,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
}

let last = performance.now();
function loop(now) {
  const dt = clamp((now - last) / 1000, 0, 0.033);
  last = now;

  clearStateIfNeeded(now);

  if (!state.gameOver && state.roundIntro > 0) {
    state.roundIntro -= dt;
    if (state.roundIntro <= 0) {
      state.roundIntro = 0;
      state.paused = false;
      showState("FIGHT!", "#ffe4ac", 700);
    }
  }

  const modalOpen = ui.settingsModal.classList.contains("open") || ui.restartModal.classList.contains("open") || ui.gameOverModal.classList.contains("open");
  const canUpdate = !state.paused && !state.gameOver && !modalOpen && state.roundIntro <= 0;

  if (canUpdate) {
    state.elapsed += dt;
    const p = state.player;
    const cfg = LEVELS[state.level];

    if (state.fireCooldown > 0) state.fireCooldown -= dt;
    if (state.shieldCooldown > 0) state.shieldCooldown -= dt;
    if (state.shieldActive) {
      state.shieldTimer -= dt;
      if (state.shieldTimer <= 0) state.shieldActive = false;
    }
    if (state.hitFlash > 0) state.hitFlash -= dt * 1.8;
    if (state.shieldFlash > 0) state.shieldFlash -= dt * 2.5;
    if (state.cameraShake > 0) state.cameraShake -= dt * 2.2;

    let mx = 0;
    let my = 0;
    if (keys.w || keys.arrowup) my -= 1;
    if (keys.s || keys.arrowdown) my += 1;
    if (keys.a || keys.arrowleft) mx -= 1;
    if (keys.d || keys.arrowright) mx += 1;

    if (mx || my) {
      const l = Math.hypot(mx, my) || 1;
      const speed = 170 + p.speedBoost;
      p.x += (mx / l) * speed * dt;
      p.y += (my / l) * speed * dt;
    }

    if (mx || my) {
      p.bodyAngle = Math.atan2(my, mx);
    }

    if (state.mouse.active) {
      const target = Math.atan2(state.mouse.y - p.y, state.mouse.x - p.x);
      let diff = target - p.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.angle += diff * clamp(dt * 10, 0, 1);
    } else if (mx || my) {
      p.angle = p.bodyAngle;
    }

    p.x = clamp(p.x, p.r, canvas.width - p.r);
    p.y = clamp(p.y, p.r, canvas.height - p.r);

    if (keys.space) shootPlayer();

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnEnemy();
      state.spawnTimer = Math.max(0.38, cfg.spawn - Math.min(0.48, state.score * 0.018));
    }

    for (const e of state.enemies) {
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.angle = Math.atan2(dy, dx);
      if (d > 110) {
        e.x += (dx / d) * e.speed * dt;
        e.y += (dy / d) * e.speed * dt;
      }

      e.shootTimer -= dt;
      if (e.shootTimer <= 0) {
        const sp = 245;
        state.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(e.angle) * sp, vy: Math.sin(e.angle) * sp, r: 5, life: 2 });
        e.shootTimer = rand(cfg.enemyShoot[0], cfg.enemyShoot[1]);
      }

      if (distance(e, p) < e.r + p.r - 2) {
        if (!state.shieldActive) p.hp -= cfg.hitDamage * dt;
      }
    }

    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > (b.missile ? 14 : 8)) b.trail.shift();
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      if (b.life <= 0 || b.x < -20 || b.y < -20 || b.x > canvas.width + 20 || b.y > canvas.height + 20) {
        if (b.missile) explodeMissile(b.x, b.y, b.blastRadius, b.damage);
        state.bullets.splice(i, 1);
        continue;
      }

      for (let j = state.enemies.length - 1; j >= 0; j--) {
        const e = state.enemies[j];
        if (distance(b, e) < b.r + e.r) {
          hitEnemy(b, e, i, j);
          break;
        }
      }
    }

    for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
      const b = state.enemyBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      if (b.life <= 0 || b.x < -20 || b.y < -20 || b.x > canvas.width + 20 || b.y > canvas.height + 20) {
        state.enemyBullets.splice(i, 1);
        continue;
      }

      if (distance(b, p) < b.r + p.r) {
        if (!state.shieldActive) {
          p.hp -= cfg.hitDamage;
          addRing(p.x, p.y, "#ff8d8d", 28, 0.24);
          addParticle(p.x, p.y, "#ff9d8d", 24, 2.3);
          state.hitFlash = Math.max(state.hitFlash, 0.32);
          state.cameraShake = Math.max(state.cameraShake, 0.1);
        } else {
          addRing(p.x, p.y, "#8fdfff", 30, 0.24);
          addParticle(p.x, p.y, "#9fe8ff", 16, 1.8);
          state.shieldFlash = Math.max(state.shieldFlash, 0.24);
        }
        state.enemyBullets.splice(i, 1);
      }
    }

    for (let i = state.loots.length - 1; i >= 0; i--) {
      const loot = state.loots[i];
      loot.t += dt;
      if (distance(loot, p) < loot.r + p.r) {
        if (loot.kind === "hp") p.hp = Math.min(100, p.hp + 25);
        if (loot.kind === "speed") p.speedBoost = Math.min(95, p.speedBoost + 14);
        if (loot.kind === "damage") p.damageBoost = Math.min(2.8, p.damageBoost + 0.45);
        if (loot.kind === "missile") state.missileStock += 1;
        showState(`+ ${loot.kind.toUpperCase()}`, "#9fffc1", 700);
        addPickupFx(loot.x, loot.y, loot.color);
        state.pickupToast = {
          text: `PICKUP ${loot.label}`,
          color: loot.color,
          icon: loot.icon,
          life: 0.7,
          max: 0.7
        };
        state.loots.splice(i, 1);
      }
    }

    for (const pfx of state.particles) {
      pfx.x += pfx.vx * dt;
      pfx.y += pfx.vy * dt;
      pfx.vx *= 0.94;
      pfx.vy *= 0.94;
      pfx.life -= dt;
    }
    state.particles = state.particles.filter((pfx) => pfx.life > 0);

    for (const ring of state.rings) {
      ring.life -= dt;
      ring.r += (ring.maxR - ring.r) * 0.2;
    }
    state.rings = state.rings.filter((r) => r.life > 0);

    for (const ex of state.explosions) ex.t += dt * 1.7;
    state.explosions = state.explosions.filter((e) => e.t < 0.72);

    if (state.pickupToast) {
      state.pickupToast.life -= dt;
      if (state.pickupToast.life <= 0) state.pickupToast = null;
    }

    const fireCfg = fireConfig();
    if (state.player.tankLevel !== fireCfg.level) {
      state.player.tankLevel = fireCfg.level;
      addParticle(state.player.x, state.player.y, fireCfg.level === 3 ? "#ffd07a" : "#8fc7ff", 24, 2);
      showState(`Tank Upgrade Lv${fireCfg.level}!`, fireCfg.level === 3 ? "#ffd27f" : "#a8d6ff", 900);
    }

    if (p.hp <= 0) {
      p.hp = 0;
      toGameOver();
    }
  }

  updateUi(now);
  render(now);
  requestAnimationFrame(loop);
}

function bindInputs() {
  window.addEventListener("keydown", (e) => {
    const k = normalizeKey(e.key);

    if (ui.settingsModal.classList.contains("open") && state.settingsCapture) {
      e.preventDefault();
      if (k === "escape") {
        state.settingsCapture = null;
        ui.missileKeyInput.classList.remove("capture");
        ui.shieldKeyInput.classList.remove("capture");
        return;
      }
      if (state.settingsCapture === "missile") keyBindings.missile = k;
      if (state.settingsCapture === "shield") keyBindings.shield = k;
      ui.missileKeyInput.value = keyLabel(keyBindings.missile);
      ui.shieldKeyInput.value = keyLabel(keyBindings.shield);
      state.settingsCapture = null;
      ui.missileKeyInput.classList.remove("capture");
      ui.shieldKeyInput.classList.remove("capture");
      return;
    }

    if (ui.settingsModal.classList.contains("open") || ui.restartModal.classList.contains("open") || ui.gameOverModal.classList.contains("open")) {
      if (ui.gameOverModal.classList.contains("open") && k === "r") {
        ui.gameOverModal.classList.remove("open");
        resetRun();
        return;
      }
      if (k === "escape") {
        ui.settingsModal.classList.remove("open");
        ui.restartModal.classList.remove("open");
        ui.gameOverModal.classList.remove("open");
        if (!state.gameOver) state.paused = false;
      }
      return;
    }

    keys[k] = true;
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "space"].includes(k)) e.preventDefault();

    if (k === "p" && !state.gameOver) {
      state.paused = !state.paused;
      ui.pauseBtn.textContent = state.paused ? "Resume" : "Pause";
      if (state.paused) showState("PAUSED", "#ffe2a2", 99999);
      else showState("", "#fff", 0);
    }

    if (k === "r") {
      if (state.gameOver) {
        resetRun();
      } else {
        state.paused = true;
        ui.pauseBtn.textContent = "Resume";
        ui.restartModal.classList.add("open");
      }
    }

    if (k === keyBindings.missile && !e.repeat) useMissile();
    if (k === keyBindings.shield && !e.repeat) activateShield();
  });

  window.addEventListener("keyup", (e) => {
    keys[normalizeKey(e.key)] = false;
  });

  window.addEventListener("blur", () => {
    for (const k of Object.keys(keys)) keys[k] = false;
  });

  const updateMouse = (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = canvas.width / rect.width;
    const sy = canvas.height / rect.height;
    state.mouse.x = (e.clientX - rect.left) * sx;
    state.mouse.y = (e.clientY - rect.top) * sy;
    state.mouse.active = true;
  };

  canvas.addEventListener("mousemove", updateMouse);
  canvas.addEventListener("mousedown", (e) => {
    updateMouse(e);
    if (!state.paused && !state.gameOver) {
      if (keyBindings.missile === "mouseleft") useMissile();
      else shootPlayer();
    }
  });
  canvas.addEventListener("mouseleave", () => {
    state.mouse.active = false;
  });

  ui.pauseBtn.onclick = () => {
    if (state.gameOver) return;
    state.paused = !state.paused;
    ui.pauseBtn.textContent = state.paused ? "Resume" : "Pause";
    if (state.paused) showState("PAUSED", "#ffe2a2", 99999);
    else showState("", "#fff", 0);
  };

  ui.missileBtn.onclick = useMissile;
  ui.shieldBtn.onclick = activateShield;

  ui.level.onchange = () => {
    state.level = Number(ui.level.value) || 2;
    resetRun();
    showState(`Level ${state.level} - ${LEVELS[state.level].label}`, "#9fd0ff", 1000);
  };

  ui.openSettingsBtn.onclick = () => {
    state.paused = true;
    ui.settingsModal.classList.add("open");
    ui.missileKeyInput.value = keyLabel(keyBindings.missile);
    ui.shieldKeyInput.value = keyLabel(keyBindings.shield);
  };

  ui.closeSettingsBtn.onclick = () => {
    ui.settingsModal.classList.remove("open");
    state.settingsCapture = null;
    ui.missileKeyInput.classList.remove("capture");
    ui.shieldKeyInput.classList.remove("capture");
    if (!state.gameOver) state.paused = false;
  };

  ui.missileKeyInput.onclick = () => {
    state.settingsCapture = "missile";
    ui.missileKeyInput.classList.add("capture");
    ui.shieldKeyInput.classList.remove("capture");
  };

  ui.missileMouseBtn.onclick = () => {
    keyBindings.missile = "mouseleft";
    ui.missileKeyInput.value = keyLabel(keyBindings.missile);
    state.settingsCapture = null;
    ui.missileKeyInput.classList.remove("capture");
    ui.shieldKeyInput.classList.remove("capture");
  };

  ui.shieldKeyInput.onclick = () => {
    state.settingsCapture = "shield";
    ui.shieldKeyInput.classList.add("capture");
    ui.missileKeyInput.classList.remove("capture");
  };

  ui.saveSettingsBtn.onclick = () => {
    localStorage.setItem(KEYBIND_KEY, JSON.stringify(keyBindings));
    ui.settingsModal.classList.remove("open");
    state.settingsCapture = null;
    ui.missileKeyInput.classList.remove("capture");
    ui.shieldKeyInput.classList.remove("capture");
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
}

async function boot() {
  await loadAssets();
  buildBackground();
  bindInputs();
  resetRun();
  requestAnimationFrame(loop);
}

boot();

(() => {
  const { ASSET_PATHS, TANK_VISUAL, clamp, rand } = window.TankGameConfig;

  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function loadAssets() {
    const entries = await Promise.all(
      Object.entries(ASSET_PATHS).map(async ([key, src]) => [key, await loadImage(src)])
    );
    return Object.fromEntries(entries);
  }

  function buildBackground(bgCtx, canvas) {
    bgCtx.clearRect(0, 0, canvas.width, canvas.height);
    const gradient = bgCtx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, "#101a2f");
    gradient.addColorStop(1, "#0b1427");
    bgCtx.fillStyle = gradient;
    bgCtx.fillRect(0, 0, canvas.width, canvas.height);

    bgCtx.strokeStyle = "rgba(148,163,184,0.12)";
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

    bgCtx.strokeStyle = "rgba(91,183,255,0.06)";
    bgCtx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      bgCtx.beginPath();
      bgCtx.moveTo(rand(0, canvas.width), rand(0, canvas.height));
      bgCtx.lineTo(rand(0, canvas.width), rand(0, canvas.height));
      bgCtx.stroke();
    }
  }

  function createBackgroundLayer(canvas) {
    const bgLayer = document.createElement("canvas");
    bgLayer.width = canvas.width;
    bgLayer.height = canvas.height;
    buildBackground(bgLayer.getContext("2d"), canvas);
    return bgLayer;
  }

  function drawSprite(ctx, img, x, y, angle, scale = 1) {
    if (!img) return;
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  function drawBarrelSprite(ctx, img, x, y, angle, scale = 1, pivotRatio = 0.82) {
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

  function drawCircle(ctx, x, y, r, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBar(ctx, x, y, width, height, fill, color, back = "rgba(8,10,16,0.8)") {
    ctx.save();
    ctx.fillStyle = back;
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width * clamp(fill, 0, 1), height);
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, width, height);
    ctx.restore();
  }

  function tankVisualSize(entity, profileKey, assets) {
    const profile = TANK_VISUAL[profileKey];
    if (!profile) return entity.r * 2;
    const body = assets[profile.body];
    if (!body) return entity.r * 2.4;
    return Math.max(body.width * profile.bodyScale, body.height * profile.bodyScale);
  }

  function drawTank(ctx, entity, profileKey, assets) {
    const profile = TANK_VISUAL[profileKey];
    if (!profile) return;
    const body = assets[profile.body];
    const barrel = assets[profile.barrel];
    const bodyAngle = (entity.bodyAngle ?? entity.angle) + Math.PI / 2;
    const barrelAngle = entity.angle + Math.PI / 2;
    drawSprite(ctx, body, entity.x, entity.y, bodyAngle, profile.bodyScale);
    drawBarrelSprite(ctx, barrel, entity.x, entity.y, barrelAngle, profile.barrelScale, profile.barrelPivot);
  }

  function renderObstacle(ctx, obstacle, assets) {
    if (obstacle.destroyed) return;

    if (obstacle.kind === "oil") {
      drawCircle(ctx, obstacle.x, obstacle.y, obstacle.r + 6, "#71d1ff", 0.06);
      drawSprite(ctx, assets.oilLarge || assets.oilSmall, obstacle.x, obstacle.y, 0, 1.05);
      return;
    }

    const sprite = assets[obstacle.sprite] || assets.crateMetal;
    drawCircle(ctx, obstacle.x, obstacle.y + obstacle.r * 0.3, obstacle.r, "#000000", 0.18);
    drawSprite(ctx, sprite, obstacle.x, obstacle.y, 0, obstacle.kind === "barrel" ? 0.95 : 1);

    if (obstacle.kind === "barrel") {
      drawCircle(ctx, obstacle.x, obstacle.y, obstacle.r + 4, "#ff995d", 0.1);
    }

    if (obstacle.maxHp && obstacle.hp < obstacle.maxHp) {
      drawBar(ctx, obstacle.x - 18, obstacle.y - obstacle.r - 10, 36, 4, obstacle.hp / obstacle.maxHp, obstacle.kind === "barrel" ? "#ff9d66" : "#a7e4ff");
    }
  }

  function renderFrame({ ctx, canvas, now, state, assets, bgLayer, showPausedOverlay }) {
    const shakePower = !state.gameOver && state.cameraShake > 0 ? state.cameraShake * 4 : 0;
    const shakeX = shakePower > 0 ? rand(-shakePower, shakePower) : 0;
    const shakeY = shakePower > 0 ? rand(-shakePower, shakePower) : 0;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(shakeX, shakeY);
    if (bgLayer) ctx.drawImage(bgLayer, 0, 0);

    for (const obstacle of state.obstacles) {
      if (obstacle.kind === "oil") renderObstacle(ctx, obstacle, assets);
    }

    for (const obstacle of state.obstacles) {
      if (obstacle.kind !== "oil") renderObstacle(ctx, obstacle, assets);
    }

    for (const explosion of state.explosions) {
      const index = Math.min(4, Math.floor(explosion.t * 7));
      const ex = assets[`explosion${index + 1}`];
      const smoke = assets[`smoke${index + 1}`];
      if (smoke) drawSprite(ctx, smoke, explosion.x, explosion.y, 0, 0.95 * explosion.scale + explosion.t * 0.8);
      if (ex) drawSprite(ctx, ex, explosion.x, explosion.y, 0, 0.8 * explosion.scale + explosion.t * 0.7);
    }

    for (const loot of state.loots) {
      const bob = Math.sin(loot.t * 8) * 4;
      drawCircle(ctx, loot.x, loot.y + bob, 19, loot.color, 0.16);
      drawCircle(ctx, loot.x, loot.y + bob, 13, loot.color, 0.38);
      drawCircle(ctx, loot.x, loot.y + bob, 7, "#ffffff", 0.15);
      if (loot.icon) {
        drawSprite(ctx, loot.icon, loot.x, loot.y + bob, loot.t * 0.7, 0.3);
      }
      for (let s = 0; s < 3; s++) {
        const angle = loot.t * 2.8 + s * (Math.PI * 2 / 3);
        drawCircle(ctx, loot.x + Math.cos(angle) * 15, loot.y + bob + Math.sin(angle) * 15, 2.2, loot.color, 0.5);
      }
      ctx.save();
      ctx.font = "bold 12px Orbitron";
      ctx.textAlign = "center";
      ctx.fillStyle = "#f6fbff";
      ctx.fillText(loot.label, loot.x, loot.y + bob - 14);
      ctx.restore();
    }

    if (state.player) {
      drawTank(ctx, state.player, state.player.tankLevel, assets);
    }

    for (const enemy of state.enemies) {
      drawTank(ctx, enemy, enemy.profileKey, assets);
      if (enemy.hpMax > 11) {
        drawBar(ctx, enemy.x - 18, enemy.y - enemy.r - 12, 36, 4, enemy.hp / enemy.hpMax, enemy.boss ? "#ffb76d" : "#ff7b7b");
      }
      if (enemy.boss) {
        ctx.save();
        ctx.font = "bold 10px Orbitron";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffd7a5";
        ctx.fillText("BOSS", enemy.x, enemy.y - enemy.r - 18);
        ctx.restore();
      }
    }

    for (const bullet of state.bullets) {
      for (const trail of bullet.trail) {
        drawCircle(ctx, trail.x, trail.y, bullet.missile ? 3.8 : 2.2, bullet.missile ? "#ff9d66" : "#ffe7b0", bullet.missile ? 0.33 : 0.22);
      }

      if (bullet.missile) {
        const angle = Math.atan2(bullet.vy, bullet.vx);
        drawCircle(ctx, bullet.x, bullet.y, 10, "#ffaf6d", 0.22);
        drawSprite(ctx, assets.missile, bullet.x, bullet.y, angle, 0.95);
        drawCircle(ctx, bullet.x - Math.cos(angle) * 8, bullet.y - Math.sin(angle) * 8, 4.5, "#ff8b4d", 0.9);
        drawCircle(ctx, bullet.x - Math.cos(angle) * 12, bullet.y - Math.sin(angle) * 12, 7.2, "#ff7a49", 0.3);
      } else {
        drawSprite(ctx, assets.bulletPlayer, bullet.x, bullet.y, Math.atan2(bullet.vy, bullet.vx), 0.6);
      }
    }

    for (const bullet of state.enemyBullets) {
      drawSprite(ctx, assets.bulletEnemy, bullet.x, bullet.y, Math.atan2(bullet.vy, bullet.vx), bullet.boss ? 0.72 : 0.6);
    }

    for (const particle of state.particles) {
      drawCircle(ctx, particle.x, particle.y, particle.size, particle.color, clamp(particle.life * 2, 0, 1));
    }

    for (const ring of state.rings) {
      ctx.save();
      ctx.globalAlpha = clamp(ring.life / ring.maxLife, 0, 1);
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (state.shieldActive && state.player) {
      const player = state.player;
      const base = tankVisualSize(player, player.tankLevel, assets) * 0.5 + 10;
      const pulse = Math.sin(now * 0.012) * 5;
      const radiusA = base + pulse;
      const radiusB = base + 10 + pulse * 0.5;
      const alphaBoost = state.shieldFlash > 0 ? 0.18 : 0;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      drawCircle(ctx, player.x, player.y, radiusA + 8, "#7ed9ff", 0.14 + alphaBoost);
      drawCircle(ctx, player.x, player.y, radiusA, "#74d1ff", 0.2 + alphaBoost);
      ctx.strokeStyle = `rgba(162, 231, 255, ${0.62 + alphaBoost})`;
      ctx.lineWidth = 3.3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, radiusA, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(123, 212, 255, ${0.42 + alphaBoost})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.x, player.y, radiusB, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    if (state.pickupToast) {
      const alpha = clamp(state.pickupToast.life / state.pickupToast.max, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      const width = 260;
      const height = 44;
      const x = canvas.width / 2 - width / 2;
      const y = 22;
      const gradient = ctx.createLinearGradient(x, y, x + width, y + height);
      gradient.addColorStop(0, `${state.pickupToast.color}33`);
      gradient.addColorStop(0.5, `${state.pickupToast.color}77`);
      gradient.addColorStop(1, `${state.pickupToast.color}33`);
      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, width, height);
      ctx.strokeStyle = `${state.pickupToast.color}cc`;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, width, height);
      if (state.pickupToast.icon) {
        drawSprite(ctx, state.pickupToast.icon, x + 22, y + height / 2, 0, 0.18);
      }
      ctx.font = "bold 22px Orbitron";
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(state.pickupToast.text, x + 44, y + 29);
      ctx.restore();
    }

    if (!state.gameOver && state.roundIntro > 0) {
      const count = Math.ceil(state.roundIntro);
      ctx.fillStyle = "rgba(2,5,10,0.56)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = state.bossWave ? "#ffcb9d" : "#ffdca8";
      ctx.font = "bold 64px Orbitron";
      ctx.textAlign = "center";
      ctx.fillText(String(count), canvas.width / 2, canvas.height / 2 - 12);
      ctx.font = "bold 22px Orbitron";
      ctx.fillStyle = "#d7e8ff";
      ctx.fillText(state.bossWave ? `BOSS WAVE ${state.wave}` : `WAVE ${state.wave}`, canvas.width / 2, canvas.height / 2 + 30);
    }

    if (showPausedOverlay) {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#ffe7b7";
      ctx.font = "bold 54px Orbitron";
      ctx.textAlign = "center";
      ctx.fillText("PAUSED", canvas.width / 2, canvas.height / 2);
    }

    if (state.hitFlash > 0 && state.player) {
      ctx.save();
      ctx.globalAlpha = clamp(state.hitFlash, 0, 0.35);
      const gradient = ctx.createRadialGradient(state.player.x, state.player.y, 10, state.player.x, state.player.y, 240);
      gradient.addColorStop(0, "rgba(255,120,98,0.65)");
      gradient.addColorStop(1, "rgba(255,120,98,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
  }

  window.TankGameRender = {
    loadAssets,
    createBackgroundLayer,
    renderFrame
  };
})();

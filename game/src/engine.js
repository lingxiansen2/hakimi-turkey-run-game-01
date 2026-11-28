import {
  BIOMES,
  CANVAS_HEIGHT,
  GOAL_DISTANCE_M,
  GROUND_Y,
  METERS_PER_SECOND_BASE,
  PHYSICS,
  SCORE_VALUES,
  STORAGE_KEY,
} from './config.js';
import {
  createFarmer,
  createPlayer,
  getPlayerHitbox,
  rectsOverlap,
  spawnFeatherBurst,
  spawnFloatingText,
  spawnParticle,
} from './entities.js';
import { BiomeDirector } from './spawner.js';

export class TurkeyEscapeGame {
  constructor(renderer, input, audio, ui) {
    this.renderer = renderer;
    this.input = input;
    this.audio = audio;
    this.ui = ui;
    this.director = new BiomeDirector();
    this.lastTime = 0;
    this.bestScore = this.loadBestScore();

    this.state = this.createInitialState('title');
    this.syncUiOverlays();
  }

  loadBestScore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? Math.max(0, Number(raw) || 0) : 0;
    } catch {
      return 0;
    }
  }

  saveBestScore(score) {
    if (score <= this.bestScore) return;
    this.bestScore = Math.floor(score);
    try {
      localStorage.setItem(STORAGE_KEY, String(this.bestScore));
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  createInitialState(mode) {
    return {
      mode, // 'title' | 'playing' | 'paused' | 'escaped' | 'caught'
      elapsed: 0,
      scrollX: 0,
      distanceM: 0,
      score: 0,
      combo: 1,
      comboTimer: 0,
      maxCombo: 1,
      parries: 0,
      biome: BIOMES[0],
      player: createPlayer(),
      farmer: createFarmer(),
      hazards: [],
      pickups: [],
      decoys: [],
      particles: [],
      floatingTexts: [],
      hitstopTimer: 0,
      shakeTimer: 0,
      shakeMagnitude: 0,
      fireworkTimer: 0,
    };
  }

  startLoop() {
    const tick = (now) => {
      if (!this.lastTime) this.lastTime = now;
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(rawDt);
      this.renderer.render(this.state, this.input);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  startRun() {
    this.director.reset();
    this.state = this.createInitialState('playing');
    this.audio.ensureContext();
    this.audio.playGobble();
    this.audio.startMusic();
    this.syncUiOverlays();
  }

  togglePause() {
    if (this.state.mode === 'playing') {
      this.state.mode = 'paused';
      this.audio.stopMusic();
      this.syncUiOverlays();
    } else if (this.state.mode === 'paused') {
      this.state.mode = 'playing';
      this.audio.startMusic();
      this.syncUiOverlays();
    }
  }

  backToTitle() {
    this.audio.stopMusic();
    this.state = this.createInitialState('title');
    this.syncUiOverlays();
  }

  toggleMute() {
    this.audio.setMuted(!this.audio.muted);
    this.ui.btnMute.textContent = this.audio.muted ? 'Sound: OFF' : 'Sound: ON';
    if (!this.audio.muted && this.state.mode === 'playing') {
      this.audio.startMusic();
    }
  }

  update(dt) {
    const edges = this.input.consumeFrameEdges();
    if (edges.mute) this.toggleMute();
    if (edges.pause && (this.state.mode === 'playing' || this.state.mode === 'paused')) {
      this.togglePause();
    }

    const s = this.state;
    s.elapsed += dt;

    if (s.mode === 'title') {
      s.scrollX += 110 * dt;
      s.player.x = 1120;
      s.player.y = GROUND_Y;
      s.farmer.x = 128;
      s.player.runCycle += dt * 11;
      s.player.wingAngle = Math.sin(s.elapsed * 5) * 0.25;
      s.farmer.stride += dt * 9;
      return;
    }

    if (s.mode === 'paused') return;

    if (s.mode === 'escaped' || s.mode === 'caught') {
      this.updateParticlesAndText(dt);
      if (s.mode === 'escaped') {
        s.fireworkTimer -= dt;
        if (s.fireworkTimer <= 0) {
          s.fireworkTimer = 0.45;
          spawnFeatherBurst(s.particles, 220 + Math.random() * 840, 120 + Math.random() * 240, 14);
        }
      }
      return;
    }

    if (s.hitstopTimer > 0) {
      s.hitstopTimer -= dt;
      this.updateParticlesAndText(dt * 0.35);
      return;
    }

    if (s.shakeTimer > 0) s.shakeTimer -= dt;

    if (s.comboTimer > 0) {
      s.comboTimer -= dt;
      if (s.comboTimer <= 0) s.combo = 1;
    }

    this.updateBiome();
    const speedMult = s.biome.speedFactor * (s.player.turboTimer > 0 ? 1.32 : 1) * (s.player.dashTimer > 0 ? 1.4 : 1);
    const worldSpeed = METERS_PER_SECOND_BASE * 9.5 * speedMult;

    s.distanceM += METERS_PER_SECOND_BASE * speedMult * dt;
    s.scrollX += worldSpeed * dt;
    s.score += METERS_PER_SECOND_BASE * speedMult * 0.65 * dt;

    this.updatePlayer(dt, edges);
    this.updateFarmer(dt);
    this.director.update(dt, s.biome, s.distanceM, s.hazards, s.pickups, () => this.audio.playKnifeWhoosh());
    this.updateHazards(dt, worldSpeed);
    this.updatePickups(dt, worldSpeed);
    this.updateDecoys(dt);
    this.updateParticlesAndText(dt);

    if (s.distanceM >= GOAL_DISTANCE_M) {
      this.finishRun('escaped');
    }
  }

  updateBiome() {
    const d = this.state.distanceM;
    for (const b of BIOMES) {
      if (d >= b.startM && d <= b.endM) {
        if (this.state.biome.id !== b.id) {
          this.state.biome = b;
          spawnFloatingText(this.state.floatingTexts, 640, 145, `ENTERING ${b.name.toUpperCase()}!`, '#fde047', 1.35);
        }
        break;
      }
    }
  }

  updatePlayer(dt, edges) {
    const s = this.state;
    const p = s.player;

    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.decoyCooldown = Math.max(0, p.decoyCooldown - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.turboTimer = Math.max(0, p.turboTimer - dt);
    p.slickSlowTimer = Math.max(0, p.slickSlowTimer - dt);

    // Squash recovery
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 12);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 12);

    // Dash trigger
    if (edges.dash && p.dashCooldown <= 0) {
      p.dashTimer = PHYSICS.dashDuration;
      p.dashCooldown = PHYSICS.dashCooldown;
      p.invulnTimer = Math.max(p.invulnTimer, PHYSICS.dashDuration + 0.08);
      p.squashX = 1.28;
      p.squashY = 0.78;
      this.audio.playDash();
      spawnFeatherBurst(s.particles, p.x - 16, p.y - 30, 8);
    }

    // Decoy toss trigger
    if (edges.throwDecoy && p.decoyCooldown <= 0) {
      this.throwDecoy(this.input.mouseX, this.input.mouseY);
    }

    // Horizontal steering
    let moveDir = 0;
    if (this.input.isLeftHeld()) moveDir -= 1;
    if (this.input.isRightHeld()) moveDir += 1;

    const slowFactor = p.slickSlowTimer > 0 ? 0.56 : 1;
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.vx = PHYSICS.dashSpeed;
    } else {
      p.vx = moveDir * PHYSICS.moveSpeed * slowFactor - (moveDir === 0 ? 18 : 0);
    }
    p.x = Math.max(PHYSICS.playerMinX, Math.min(PHYSICS.playerMaxX, p.x + p.vx * dt));

    // Ducking & cover check
    p.ducking = this.input.isDuckHeld() && p.grounded;
    p.hiding = false;
    if (p.ducking) {
      const box = getPlayerHitbox(p);
      for (const h of s.hazards) {
        if (h.coverable && Math.abs(p.x - (h.x + h.w * 0.5)) < h.w * 0.65 && box.y >= h.y - h.h) {
          p.hiding = true;
          break;
        }
      }
    }

    // Jump & Double Flap
    if (edges.jump && p.flapsLeft > 0) {
      const isDouble = !p.grounded;
      p.vy = isDouble ? PHYSICS.flapVelocity : PHYSICS.jumpVelocity;
      p.grounded = false;
      p.ducking = false;
      p.flapsLeft -= 1;
      p.squashX = 0.82;
      p.squashY = 1.24;
      this.audio.playJump(isDouble);
      spawnFeatherBurst(s.particles, p.x, p.y - 20, isDouble ? 6 : 4);
    }

    // Vertical physics
    p.vy = Math.min(PHYSICS.maxFallSpeed, p.vy + PHYSICS.gravity * dt);
    p.y += p.vy * dt;
    if (p.y >= GROUND_Y) {
      if (!p.grounded) {
        p.squashX = 1.22;
        p.squashY = 0.8;
      }
      p.y = GROUND_Y;
      p.vy = 0;
      p.grounded = true;
      p.flapsLeft = 2;
    }

    p.runCycle += dt * (p.dashTimer > 0 ? 22 : 14);
    p.wingAngle = p.grounded ? Math.sin(p.runCycle * 0.7) * 0.22 : Math.sin(s.elapsed * 22) * 0.65;
  }

  throwDecoy(targetX, targetY) {
    const p = this.state.player;
    p.decoyCooldown = PHYSICS.decoyCooldown;
    const startX = p.x + 18;
    const startY = p.y - 42;
    const dx = targetX - startX;
    const dy = targetY - startY;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = Math.min(820, Math.max(460, dist * 1.45));

    this.state.decoys.push({
      x: startX,
      y: startY,
      vx: (dx / dist) * speed,
      vy: (dy / dist) * speed - 170,
      angle: 0,
      life: 2.0,
    });
    this.audio.playDecoyThrow();
  }

  updateFarmer(dt) {
    const s = this.state;
    const f = s.farmer;
    const p = s.player;

    f.stride += dt * 13;
    f.hatLift = Math.max(0, f.hatLift - 75 * dt);
    f.hatAngle *= Math.pow(0.05, dt);

    if (f.state === 'bonked') {
      f.stateTimer -= dt;
      f.x += (72 - f.x) * Math.min(1, dt * 5);
      if (f.stateTimer <= 0) f.state = 'chasing';
      return;
    }

    if (p.hiding) {
      f.state = 'searching';
      f.x += (95 - f.x) * Math.min(1, dt * 3);
      return;
    }

    if (f.state === 'searching') {
      f.state = 'chasing';
    }

    f.lungeCooldown -= dt;
    if (f.lungeCooldown <= 0 && f.state === 'chasing') {
      f.state = 'lunging';
      f.lungeTimer = 1.0;
      f.lungeCooldown = s.biome.id === 'barnyard' ? 6.5 : 4.8;
    }

    if (f.state === 'lunging') {
      f.lungeTimer -= dt;
      const lungeTarget = Math.min(p.x - 56, 285);
      f.x += (lungeTarget - f.x) * Math.min(1, dt * 4.2);
      if (f.lungeTimer <= 0) f.state = 'chasing';
    } else {
      const desiredX = p.slickSlowTimer > 0 ? Math.min(p.x - 70, 250) : 132 + (s.biome.speedFactor - 1) * 90;
      f.x += (desiredX - f.x) * Math.min(1, dt * 2.5);
    }

    // If the farmer closes right onto the turkey, deal a hit and push farmer back
    if (Math.abs(f.x - p.x) < 48 && Math.abs(p.y - f.y) < 54 && p.invulnTimer <= 0) {
      this.damagePlayer('Caught by Farmer Greaves!');
      f.x = 88;
    }
  }

  updateHazards(dt, worldSpeed) {
    const s = this.state;
    const playerBox = getPlayerHitbox(s.player);

    for (const h of s.hazards) {
      h.x -= worldSpeed * dt;
      if (h.kind === 'oven') {
        h.anim += dt;
        if (!h.slammed) {
          h.telegraph -= dt;
          if (h.telegraph <= 0 && !h.erupting) {
            h.erupting = true;
            this.audio.playOvenBurst();
          }
        }
      } else if (h.kind === 'knife') {
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        h.angle += h.spin * dt;
      } else if (h.kind === 'rollingpin') {
        h.x += h.vx * dt;
        h.angle -= 10 * dt;
      }

      if (h.parried) continue;

      const box = this.getHazardHitbox(h);
      if (!box) continue;

      // Skip collision if turkey is hiding safely behind a cover obstacle
      if (h.coverable && s.player.hiding) continue;

      if (rectsOverlap(playerBox, box)) {
        if (h.kind === 'slick') {
          if (s.player.grounded && s.player.dashTimer <= 0) {
            s.player.slickSlowTimer = 0.75;
          }
        } else if (s.player.invulnTimer <= 0) {
          this.damagePlayer(h.kind === 'oven' ? 'Singed by the oven!' : 'Clipped by kitchen steel!');
          if (h.kind === 'knife') h.parried = true;
        }
      } else if (!h.grazed && h.x + (h.w ?? 40) < s.player.x && Math.abs(h.y - s.player.y) < 120) {
        h.grazed = true;
        if (h.kind === 'knife' || h.kind === 'oven') {
          this.awardPoints(SCORE_VALUES.narrowEscape, s.player.x, s.player.y - 84, 'NARROW ESCAPE!', '#fde68a');
        }
      }
    }

    s.hazards = s.hazards.filter((h) => !h.parried && h.x > -220 && h.y < CANVAS_HEIGHT + 120);
  }

  getHazardHitbox(h) {
    if (h.kind === 'haybale') {
      return { x: h.x + 12, y: h.y - h.h + 12, w: h.w - 24, h: h.h - 14 };
    }
    if (h.kind === 'oven') {
      const flameBoost = h.erupting && !h.slammed ? 38 : 0;
      return { x: h.x + 10, y: h.y - h.h - flameBoost + 8, w: h.w - 20, h: h.h + flameBoost - 10 };
    }
    if (h.kind === 'knife') {
      return { x: h.x - 24, y: h.y - 10, w: 48, h: 20 };
    }
    if (h.kind === 'rollingpin') {
      return { x: h.x + 6, y: h.y - 26, w: h.w - 12, h: 24 };
    }
    if (h.kind === 'slick') {
      return { x: h.x + 12, y: h.y - 8, w: h.w - 24, h: 16 };
    }
    return null;
  }

  updatePickups(dt, worldSpeed) {
    const s = this.state;
    const pBox = getPlayerHitbox(s.player);

    for (const p of s.pickups) {
      if (p.collected) continue;
      p.x -= worldSpeed * dt;
      const box = { x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 };
      if (rectsOverlap(pBox, box)) {
        p.collected = true;
        if (p.kind === 'shield') {
          s.player.shield = true;
          this.audio.playCorn(true);
          this.awardPoints(SCORE_VALUES.potLidShield, p.x, p.y - 20, 'POT-LID SHIELD!', '#93c5fd');
        } else if (p.kind === 'pepper') {
          s.player.turboTimer = 2.6;
          this.audio.playCorn(true);
          this.awardPoints(SCORE_VALUES.pepperBoost, p.x, p.y - 20, 'SPICE TURBO!', '#fca5a5');
        } else {
          const gold = p.kind === 'goldenCorn';
          this.audio.playCorn(gold);
          this.awardPoints(
            gold ? SCORE_VALUES.goldenCorn : SCORE_VALUES.corn,
            p.x,
            p.y - 18,
            gold ? '+150 GOLDEN COB!' : '+50',
            gold ? '#fde047' : '#fef3c7',
          );
        }
      }
    }

    s.pickups = s.pickups.filter((p) => !p.collected && p.x > -80);
  }

  updateDecoys(dt) {
    const s = this.state;
    for (const d of s.decoys) {
      d.life -= dt;
      d.vy += PHYSICS.decoyGravity * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.angle += 14 * dt;

      // Check hit on farmer
      if (Math.hypot(d.x - s.farmer.x, d.y - (s.farmer.y - 68)) < 46 && s.farmer.state !== 'bonked') {
        d.life = 0;
        s.farmer.state = 'bonked';
        s.farmer.stateTimer = 1.9;
        s.farmer.hatLift = 36;
        s.farmer.hatAngle = -0.55;
        s.parries += 1;
        s.hitstopTimer = 0.04;
        this.audio.playFarmerBonk();
        spawnFeatherBurst(s.particles, s.farmer.x, s.farmer.y - 80, 12);
        this.awardPoints(SCORE_VALUES.decoyFarmerBonk, s.farmer.x + 20, s.farmer.y - 120, 'FARMER BONK!', '#fde047', 1.2);
        continue;
      }

      // Check parry on airborne knives or oven doors
      for (const h of s.hazards) {
        if (h.kind === 'knife' && !h.parried && Math.hypot(d.x - h.x, d.y - h.y) < 42) {
          h.parried = true;
          d.life = 0;
          s.parries += 1;
          s.hitstopTimer = 0.045;
          this.audio.playParry();
          spawnFeatherBurst(s.particles, h.x, h.y, 10);
          this.awardPoints(SCORE_VALUES.decoyKnifeParry, h.x, h.y - 24, 'DECOY PARRY!', '#fde047', 1.25);
          break;
        }
        if (h.kind === 'oven' && !h.slammed && d.x > h.x - 10 && d.x < h.x + h.w + 10 && d.y > h.y - h.h - 20 && d.y < h.y) {
          h.slammed = true;
          h.erupting = false;
          d.life = 0;
          s.parries += 1;
          this.audio.playParry();
          spawnFeatherBurst(s.particles, h.x + h.w * 0.5, h.y - h.h * 0.5, 9);
          this.awardPoints(SCORE_VALUES.decoyOvenSlam, h.x + 40, h.y - h.h - 18, 'OVEN SLAM!', '#fed7aa', 1.15);
          break;
        }
      }

      if (d.y >= GROUND_Y) {
        d.life = 0;
        spawnParticle(s.particles, { x: d.x, y: GROUND_Y - 4, vx: -40, vy: -90, size: 8, color: '#facc15', life: 0.35, gravity: 380 });
      }
    }

    s.decoys = s.decoys.filter((d) => d.life > 0);
  }

  awardPoints(basePoints, x, y, label, color, scale = 1) {
    const s = this.state;
    s.combo = Math.min(8, s.combo + 1);
    s.comboTimer = 3.2;
    s.maxCombo = Math.max(s.maxCombo, s.combo);
    const total = Math.round(basePoints * (1 + (s.combo - 1) * 0.25));
    s.score += total;
    spawnFloatingText(s.floatingTexts, x, y, `${label} +${total}`, color, scale);
  }

  damagePlayer(reason) {
    const s = this.state;
    const p = s.player;
    s.shakeTimer = 0.28;
    s.shakeMagnitude = 11;

    if (p.shield) {
      p.shield = false;
      p.invulnTimer = PHYSICS.invulnDuration;
      this.audio.playShieldBreak();
      spawnFeatherBurst(s.particles, p.x, p.y - 36, 10);
      spawnFloatingText(s.floatingTexts, p.x, p.y - 84, 'SHIELD SAVED YOU!', '#93c5fd', 1.2);
      return;
    }

    p.lives -= 1;
    p.invulnTimer = PHYSICS.invulnDuration;
    s.combo = 1;
    this.audio.playHit();
    spawnFeatherBurst(s.particles, p.x, p.y - 36, 14);
    spawnFloatingText(s.floatingTexts, p.x, p.y - 84, reason, '#fca5a5', 1.15);

    if (p.lives <= 0) {
      this.finishRun('caught');
    }
  }

  updateParticlesAndText(dt) {
    const s = this.state;
    for (const pt of s.particles) {
      pt.life -= dt;
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.angle += pt.spin * dt;
    }
    s.particles = s.particles.filter((pt) => pt.life > 0);

    for (const ft of s.floatingTexts) {
      ft.life -= dt;
      ft.y += ft.vy * dt;
    }
    s.floatingTexts = s.floatingTexts.filter((ft) => ft.life > 0);
  }

  finishRun(outcome) {
    const s = this.state;
    s.mode = outcome;
    s.floatingTexts = [];
    this.audio.stopMusic();

    if (outcome === 'escaped') {
      s.distanceM = GOAL_DISTANCE_M;
      s.hazards = [];
      s.player.x = 1120;
      s.score += s.player.lives * SCORE_VALUES.escapeBonusPerLife;
      this.audio.playVictory();
      spawnFeatherBurst(s.particles, 160, 220, 18);
      spawnFeatherBurst(s.particles, 1120, 220, 18);
    } else {
      this.audio.playGameOver();
    }

    this.saveBestScore(s.score);
    this.syncUiOverlays();
  }

  computeGrade() {
    const s = this.state;
    if (s.mode === 'caught') return s.distanceM > 1200 ? 'B' : 'C';
    if (s.score >= 4200 && s.player.lives >= 2) return 'S';
    if (s.score >= 2800) return 'A';
    return 'B';
  }

  syncUiOverlays() {
    const s = this.state;
    this.ui.titleBestScore.textContent = this.bestScore.toLocaleString();
    this.ui.screenTitle.hidden = s.mode !== 'title';
    this.ui.screenPause.hidden = s.mode !== 'paused';
    this.ui.screenEnd.hidden = s.mode !== 'escaped' && s.mode !== 'caught';
    this.ui.btnPause.hidden = s.mode !== 'playing' && s.mode !== 'paused';
    this.ui.btnPause.textContent = s.mode === 'paused' ? 'Resume' : 'Pause';

    if (s.mode === 'escaped' || s.mode === 'caught') {
      const escaped = s.mode === 'escaped';
      this.ui.endRibbon.textContent = escaped ? 'SANCTUARY REACHED!' : 'THANKSGIVING PLATTER?!';
      this.ui.endRibbon.className = `plaque-ribbon ${escaped ? 'escaped' : 'caught'}`;
      this.ui.endHeading.textContent = escaped ? 'ESCAPED!' : 'ROASTED!';
      this.ui.endFlavour.textContent = escaped
        ? 'Pip strutted past the Moonlit Pine Gate with every tail feather intact!'
        : 'Farmer Greaves grabbed Pip near the hearth! Toss decoys and use cover next run!';
      this.ui.statScore.textContent = Math.floor(s.score).toLocaleString();
      this.ui.statDistance.textContent = `${Math.floor(s.distanceM)} m`;
      this.ui.statParries.textContent = String(s.parries);
      this.ui.statCombo.textContent = `x${s.maxCombo}`;
      this.ui.statGrade.textContent = this.computeGrade();
      this.ui.statBest.textContent = this.bestScore.toLocaleString();
    }
  }
}

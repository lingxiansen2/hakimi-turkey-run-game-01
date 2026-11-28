import { BIOMES, CANVAS_HEIGHT, CANVAS_WIDTH, GOAL_DISTANCE_M, GROUND_Y, PHYSICS } from './config.js';

export class GameRenderer {
  constructor(canvas, assets) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.assets = assets;
  }

  render(state, input) {
    const ctx = this.ctx;
    ctx.save();

    if (state.shakeTimer > 0) {
      const mag = state.shakeMagnitude * (state.shakeTimer / 0.28);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    this.drawBackdrop(state);
    this.drawGround(state);
    this.drawSanctuaryGate(state);
    this.drawHazards(state);
    this.drawPickups(state);
    this.drawDecoys(state);
    this.drawFarmer(state);
    this.drawTurkey(state);
    this.drawParticles(state);
    this.drawFloatingTexts(state);

    if (state.mode === 'playing') {
      this.drawAimTrajectory(state, input);
      this.drawHud(state);
    }

    ctx.restore();
  }

  drawBackdrop(state) {
    const ctx = this.ctx;
    const biome = state.biome;
    const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, biome.skyTop);
    grad.addColorStop(1, biome.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y);

    const bgImg = this.assets.get(biome.bgAsset);
    if (bgImg) {
      const scale = GROUND_Y / bgImg.height;
      const tileW = bgImg.width * scale;
      const scroll = state.scrollX * 0.22;
      const firstIndex = Math.floor(scroll / tileW);
      const offset = scroll - firstIndex * tileW;
      ctx.save();
      ctx.globalAlpha = 0.9;
      for (let i = 0; i <= Math.ceil(CANVAS_WIDTH / tileW) + 1; i++) {
        const tileIndex = firstIndex + i;
        const x = i * tileW - offset;
        if (tileIndex % 2 === 1) {
          ctx.save();
          ctx.translate(x + tileW, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(bgImg, 0, 0, tileW + 1.5, GROUND_Y);
          ctx.restore();
        } else {
          ctx.drawImage(bgImg, x, 0, tileW + 1.5, GROUND_Y);
        }
      }
      ctx.restore();
    }

    // Soft readability wash near ground so characters and hazards pop cleanly
    const wash = ctx.createLinearGradient(0, GROUND_Y - 190, 0, GROUND_Y);
    wash.addColorStop(0, 'rgba(255, 240, 210, 0)');
    wash.addColorStop(1, biome.id === 'sanctuary' ? 'rgba(18, 38, 36, 0.34)' : 'rgba(65, 32, 12, 0.22)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, GROUND_Y - 190, CANVAS_WIDTH, 190);
  }

  drawGround(state) {
    const ctx = this.ctx;
    const biome = state.biome;
    const groundGrad = ctx.createLinearGradient(0, GROUND_Y, 0, CANVAS_HEIGHT);
    groundGrad.addColorStop(0, biome.groundTop);
    groundGrad.addColorStop(1, biome.groundBottom);
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);

    // Top rim
    ctx.fillStyle = biome.grassTrim;
    ctx.fillRect(0, GROUND_Y - 6, CANVAS_WIDTH, 12);

    // Scrolling ground details (planks, tiles, or pebbles)
    const step = 64;
    const offset = state.scrollX % step;
    ctx.save();
    if (biome.id === 'kitchen') {
      for (let i = -1; i < CANVAS_WIDTH / step + 2; i++) {
        const x = i * step - offset;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,235,0.22)' : 'rgba(92,43,20,0.2)';
        ctx.fillRect(x, GROUND_Y + 6, step, 38);
      }
    } else if (biome.id === 'sanctuary') {
      ctx.fillStyle = 'rgba(24, 42, 24, 0.45)';
      for (let i = -1; i < CANVAS_WIDTH / step + 2; i++) {
        const x = i * step - offset;
        ctx.fillRect(x, GROUND_Y + 12, 54, 14);
      }
    } else {
      ctx.fillStyle = 'rgba(92, 49, 14, 0.25)';
      for (let i = -1; i < CANVAS_WIDTH / step + 2; i++) {
        const x = i * step - offset;
        ctx.beginPath();
        ctx.ellipse(x + 22, GROUND_Y + 26, 14, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawSanctuaryGate(state) {
    const remainM = GOAL_DISTANCE_M - state.distanceM;
    if (remainM > 140) return;
    const gateX = state.player.x + remainM * 9.5;
    if (gateX > CANVAS_WIDTH + 160) return;

    const ctx = this.ctx;
    ctx.save();
    ctx.translate(gateX, GROUND_Y);

    // Warm golden sanctuary arch
    ctx.fillStyle = '#5e351a';
    ctx.fillRect(-16, -210, 22, 210);
    ctx.fillRect(108, -210, 22, 210);
    ctx.fillStyle = '#3f7d4c';
    ctx.beginPath();
    ctx.roundRect(-36, -245, 186, 46, 12);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Hanging lanterns
    for (const lx of [6, 108]) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(lx, -186, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#fffbeb';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('SANCTUARY', 57, -215);
    ctx.restore();
  }

  drawHazards(state) {
    const ctx = this.ctx;
    for (const h of state.hazards) {
      if (h.kind === 'haybale') {
        this.drawCoverObstacle(h);
      } else if (h.kind === 'oven') {
        this.drawOven(h);
      } else if (h.kind === 'knife') {
        this.drawKnife(h);
      } else if (h.kind === 'rollingpin') {
        this.drawRollingPin(h);
      } else if (h.kind === 'slick') {
        this.drawSlick(h);
      }
    }
    ctx.textAlign = 'left';
  }

  drawCoverObstacle(h) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(h.x, h.y);
    if (h.variant === 'crate') {
      ctx.fillStyle = '#9c5a2b';
      ctx.strokeStyle = '#4a260f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(0, -h.h, h.w, h.h, 6);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(8, -h.h + 8);
      ctx.lineTo(h.w - 8, -8);
      ctx.moveTo(h.w - 8, -h.h + 8);
      ctx.lineTo(8, -8);
      ctx.stroke();
    } else if (h.variant === 'stump') {
      ctx.fillStyle = '#6b4226';
      ctx.strokeStyle = '#382010';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(4, -h.h, h.w - 8, h.h, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#cfa26b';
      ctx.beginPath();
      ctx.ellipse(h.w * 0.5, -h.h + 6, h.w * 0.42, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Golden hay bale
      ctx.fillStyle = '#eab308';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(0, -h.h, h.w, h.h, 12);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(10, -h.h + i * 16);
        ctx.lineTo(h.w - 10, -h.h + i * 16 + 3);
        ctx.stroke();
      }
    }

    // Subtle "HIDE" cover hint badge
    ctx.fillStyle = 'rgba(34, 68, 43, 0.86)';
    ctx.beginPath();
    ctx.roundRect(h.w * 0.5 - 24, -h.h - 22, 48, 18, 9);
    ctx.fill();
    ctx.fillStyle = '#ecfdf5';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('COVER', h.w * 0.5, -h.h - 9);
    ctx.restore();
  }

  drawOven(h) {
    const ctx = this.ctx;
    ctx.save();
    const shake = h.telegraph > 0 && h.telegraph < 0.45 && !h.slammed ? Math.sin(h.anim * 42) * 3 : 0;
    ctx.translate(h.x + shake, h.y);

    // Cast-iron oven body
    ctx.fillStyle = h.slammed ? '#374151' : '#2f2928';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(0, -h.h, h.w, h.h, 10);
    ctx.fill();
    ctx.stroke();

    // Chimney pipe
    ctx.fillStyle = '#44403c';
    ctx.fillRect(h.w * 0.62, -h.h - 20, 16, 22);

    // Glowing furnace door
    const hot = !h.slammed && (h.erupting || h.telegraph < 0.55);
    ctx.fillStyle = h.slammed ? '#4b5563' : hot ? '#fb923c' : '#ea580c';
    ctx.beginPath();
    ctx.roundRect(12, -h.h + 26, h.w - 24, h.h - 42, 6);
    ctx.fill();

    // Grate bars
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 3;
    for (let x = 22; x <= h.w - 22; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, -h.h + 28);
      ctx.lineTo(x, -18);
      ctx.stroke();
    }

    // Flame plume when erupting
    if (h.erupting && !h.slammed) {
      const flameH = 44 + Math.sin(h.anim * 26) * 10;
      const fGrad = ctx.createLinearGradient(0, -h.h, 0, -h.h - flameH);
      fGrad.addColorStop(0, '#f97316');
      fGrad.addColorStop(0.6, '#facc15');
      fGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.moveTo(14, -h.h);
      ctx.quadraticCurveTo(h.w * 0.5, -h.h - flameH * 1.35, h.w - 14, -h.h);
      ctx.fill();
    } else if (!h.slammed && h.telegraph < 0.7) {
      // Warning telegraph
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(h.w * 0.5, -h.h - 32, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', h.w * 0.5, -h.h - 26);
    }

    ctx.restore();
  }

  drawKnife(h) {
    const ctx = this.ctx;
    if (h.x > CANVAS_WIDTH - 10) {
      // Edge warning indicator before entering screen
      ctx.save();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(CANVAS_WIDTH - 48, h.y - 16, 38, 32, 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', CANVAS_WIDTH - 29, h.y + 6);
      ctx.restore();
      return;
    }

    ctx.save();
    // Motion streak
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(h.x, h.y);
    ctx.lineTo(h.x + 56, h.y - h.vy * 0.08);
    ctx.stroke();

    ctx.translate(h.x, h.y);
    ctx.rotate(h.angle);

    // Silver blade
    ctx.fillStyle = '#e5e7eb';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-28, -6);
    ctx.lineTo(14, -10);
    ctx.lineTo(14, 7);
    ctx.quadraticCurveTo(-8, 8, -28, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Blade glint
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-18, -5);
    ctx.lineTo(10, -7);
    ctx.stroke();

    // Wooden handle
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.roundRect(14, -5, 18, 10, 3);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  drawRollingPin(h) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(h.x + h.w * 0.5, h.y - 16);
    ctx.rotate(h.angle);

    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-24, -13, 48, 26, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#92400e';
    ctx.fillRect(-33, -5, 10, 10);
    ctx.fillRect(23, -5, 10, 10);
    ctx.restore();
  }

  drawSlick(h) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = h.variant === 'gravy' ? '#991b1b' : '#5c3a21';
    ctx.beginPath();
    ctx.ellipse(h.x + h.w * 0.5, h.y + 4, h.w * 0.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = h.variant === 'gravy' ? 'rgba(248, 113, 113, 0.45)' : 'rgba(180, 128, 76, 0.35)';
    ctx.beginPath();
    ctx.ellipse(h.x + h.w * 0.44, h.y + 2, h.w * 0.25, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawPickups(state) {
    const ctx = this.ctx;
    for (const p of state.pickups) {
      if (p.collected) continue;
      const bobY = p.y + Math.sin(state.elapsed * 4.5 + p.bob) * 5;
      ctx.save();
      ctx.translate(p.x, bobY);

      if (p.kind === 'shield') {
        // Shining Pot-Lid Shield
        ctx.fillStyle = 'rgba(96, 165, 250, 0.28)';
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'pepper') {
        // Spice-Pepper Boost
        ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.ellipse(0, 2, 8, 15, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#16a34a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(4, -10);
        ctx.lineTo(10, -17);
        ctx.stroke();
      } else {
        // Corn on the cob
        const isGold = p.kind === 'goldenCorn';
        if (isGold) {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.34)';
          ctx.beginPath();
          ctx.arc(0, 0, 25, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.rotate(-0.45);
        ctx.fillStyle = isGold ? '#facc15' : '#fbbf24';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 9, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Green husks
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(-6, 8, 5, 11, 0.4, 0, Math.PI * 2);
        ctx.ellipse(6, 8, 5, 11, -0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawDecoys(state) {
    const ctx = this.ctx;
    for (const d of state.decoys) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle);
      // Glowing Decoy Corn-Cob Bomb
      ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  drawFarmer(state) {
    const ctx = this.ctx;
    const f = state.farmer;
    const stride = Math.sin(f.stride);

    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(1.08, 1.08);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots & legs
    ctx.strokeStyle = '#3b1f0e';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -24);
    ctx.lineTo(-10 + stride * 14, -5);
    ctx.moveTo(10, -24);
    ctx.lineTo(10 - stride * 14, -5);
    ctx.stroke();

    // Plaid flannel shirt & shoulders
    ctx.fillStyle = '#c83226';
    ctx.strokeStyle = '#45120b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-24, -76, 48, 34, 12);
    ctx.fill();
    ctx.stroke();

    // Denim overalls with straps & brass buttons
    ctx.fillStyle = '#2563eb';
    ctx.strokeStyle = '#172554';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-22, -56, 44, 34, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(-14, -74, 8, 22);
    ctx.fillRect(6, -74, 8, 22);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(-10, -56, 2.8, 0, Math.PI * 2);
    ctx.arc(10, -56, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Angry red-faced head
    ctx.fillStyle = f.state === 'bonked' ? '#fda4af' : '#f88371';
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(4, -93, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Expressive eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(10, -96, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(11.5, -96, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Bushy white mustache & beard
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(9, -82, 12, 8, 0.1, 0, Math.PI);
    ctx.fill();
    ctx.stroke();

    // Furrowed angry brow
    ctx.strokeStyle = '#3f2212';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(2, -103);
    ctx.lineTo(16, -99);
    ctx.stroke();

    // Straw hat (pops up when bonked!)
    ctx.save();
    ctx.translate(2, -109 - f.hatLift);
    ctx.rotate(f.hatAngle);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 4, 28, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-14, -12, 28, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-14, -2, 28, 4);
    ctx.restore();

    // Arm & brandished carving fork
    ctx.save();
    ctx.translate(18, -60 + stride * 4);
    ctx.rotate(f.state === 'lunging' ? 0.35 : -0.2);
    ctx.fillStyle = '#c83226';
    ctx.beginPath();
    ctx.roundRect(-6, -6, 18, 11, 5);
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(4, 12);
    ctx.lineTo(30, -24);
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(30, -24);
    ctx.lineTo(42, -36);
    ctx.moveTo(26, -28);
    ctx.lineTo(37, -41);
    ctx.moveTo(34, -20);
    ctx.lineTo(45, -31);
    ctx.stroke();
    ctx.restore();

    // State indicator bubble ('?' when searching hidden turkey, '!' when lunging, 'BONK!' when stunned)
    if (f.state === 'searching') {
      this.drawSpeechTag('?', '#fbbf24', '#451a03');
    } else if (f.state === 'lunging') {
      this.drawSpeechTag('!', '#ef4444', '#ffffff');
    } else if (f.state === 'bonked') {
      this.drawSpeechTag('BONK!', '#fde047', '#713f12');
    }

    ctx.restore();
  }

  drawSpeechTag(label, bg, fg) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#291509';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-24, -154, 48, 28, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, -135);
    ctx.restore();
  }

  drawTurkey(state) {
    const ctx = this.ctx;
    const p = state.player;

    // Blink during invulnerability
    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 16) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(p.x, p.y);

    // Shadow
    const heightRatio = Math.max(0.35, 1 - (GROUND_Y - p.y) / 260);
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(0, GROUND_Y - p.y + 3, 30 * heightRatio, 8 * heightRatio, 0, 0, Math.PI * 2);
    ctx.fill();

    if (p.hiding) {
      ctx.globalAlpha = 0.72;
    }

    const duckScaleY = (p.ducking ? 0.62 : 1) * 1.18;
    const duckScaleX = (p.ducking ? 1.18 : 1) * 1.18;
    ctx.scale(p.squashX * duckScaleX, p.squashY * duckScaleY);

    // Dash afterimage aura
    if (p.dashTimer > 0 || p.turboTimer > 0) {
      ctx.fillStyle = p.turboTimer > 0 ? 'rgba(239, 68, 68, 0.3)' : 'rgba(251, 191, 36, 0.34)';
      ctx.beginPath();
      ctx.ellipse(-18, -32, 36, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tail fan feathers (7 vibrant autumn colors)
    const featherColors = ['#b91c1c', '#ea580c', '#f59e0b', '#eab308', '#d97706', '#dc2626', '#9a3412'];
    const fanSpread = p.dashTimer > 0 ? 1.35 : 1.0;
    for (let i = 0; i < featherColors.length; i++) {
      const ang = (-0.95 + i * 0.24) * fanSpread;
      ctx.save();
      ctx.translate(-14, -32);
      ctx.rotate(ang);
      ctx.fillStyle = featherColors[i];
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(-16, 0, 18, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Running feet
    const stride = p.grounded ? Math.sin(p.runCycle) * 12 : 6;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(-4 + stride, -2);
    ctx.moveTo(8, -14);
    ctx.lineTo(8 - stride, -2);
    ctx.stroke();

    // Plump chestnut body
    ctx.fillStyle = '#7c2d12';
    ctx.strokeStyle = '#3b1507';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -32, 26, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Warm tan chest highlight
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.ellipse(8, -30, 14, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flapping wing
    ctx.save();
    ctx.translate(-2, -34);
    ctx.rotate(p.wingAngle);
    ctx.fillStyle = '#9a3412';
    ctx.strokeStyle = '#3b1507';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-4, 6, 15, 9, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Neck & head
    ctx.fillStyle = '#9a3412';
    ctx.strokeStyle = '#3b1507';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(20, -52, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Expressive cartoon eye
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(24, -55, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(26, -55, 3, 0, Math.PI * 2);
    ctx.fill();

    // Yellow beak
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(31, -54);
    ctx.lineTo(44, -50);
    ctx.lineTo(31, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Red bobbing wattle / snood
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.ellipse(29, -43 + Math.sin(p.runCycle) * 2, 4.5, 7.5, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Pot-Lid Shield bubble
    if (p.shield) {
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 4;
      ctx.fillStyle = 'rgba(147, 197, 253, 0.22)';
      ctx.beginPath();
      ctx.arc(4, -36, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    if (p.hiding) {
      ctx.save();
      ctx.fillStyle = '#166534';
      ctx.beginPath();
      ctx.roundRect(p.x - 36, p.y - 68, 72, 22, 11);
      ctx.fill();
      ctx.fillStyle = '#ecfdf5';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HIDDEN!', p.x, p.y - 53);
      ctx.restore();
    }
  }

  drawParticles(state) {
    const ctx = this.ctx;
    for (const pt of state.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.angle);
      ctx.fillStyle = pt.color;
      if (pt.kind === 'feather') {
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size, pt.size * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawFloatingTexts(state) {
    const ctx = this.ctx;
    for (const ft of state.floatingTexts) {
      const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${Math.round(18 * ft.scale)}px "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(40, 16, 5, 0.9)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  drawAimTrajectory(state, input) {
    const ctx = this.ctx;
    const startX = state.player.x + 18;
    const startY = state.player.y - 42;
    const dx = input.mouseX - startX;
    const dy = input.mouseY - startY;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = Math.min(820, Math.max(460, dist * 1.45));
    const vx = (dx / dist) * speed;
    const vy = (dy / dist) * speed - 170;

    ctx.save();
    for (let step = 1; step <= 6; step++) {
      const t = step * 0.065;
      const px = startX + vx * t;
      const py = startY + vy * t + 0.5 * PHYSICS.decoyGravity * t * t;
      ctx.fillStyle = state.player.decoyCooldown <= 0 ? 'rgba(254, 240, 138, 0.78)' : 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.arc(px, py, 4.5 - step * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Reticle ring
    ctx.strokeStyle = state.player.decoyCooldown <= 0 ? '#fde047' : '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(input.mouseX, input.mouseY, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawHud(state) {
    const ctx = this.ctx;
    ctx.save();

    // Sleek warm-wood HUD bar at top-left/center (leaves right buttons clean)
    ctx.fillStyle = 'rgba(44, 21, 10, 0.84)';
    ctx.strokeStyle = '#d99b43';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(14, 10, 1020, 56, 14);
    ctx.fill();
    ctx.stroke();

    // Score & Combo
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('SCORE', 30, 27);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px "Trebuchet MS", sans-serif';
    ctx.fillText(Math.floor(state.score).toLocaleString(), 30, 52);

    if (state.combo > 1) {
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.roundRect(140, 20, 62, 26, 13);
      ctx.fill();
      ctx.fillStyle = '#fffbeb';
      ctx.font = '900 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`x${state.combo}`, 171, 38);
      ctx.textAlign = 'left';
    }

    // Distance to Freedom progress bar with 3 biome markers
    const barX = 228;
    const barY = 33;
    const barW = 390;
    const barH = 14;
    const pct = Math.min(1, state.distanceM / GOAL_DISTANCE_M);

    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(`${state.biome.name.toUpperCase()} — ${Math.floor(state.distanceM)}m / ${GOAL_DISTANCE_M}m`, barX, 24);

    ctx.fillStyle = '#1c0f08';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 7);
    ctx.fill();

    const fillGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    fillGrad.addColorStop(0, '#f59e0b');
    fillGrad.addColorStop(0.55, '#ef4444');
    fillGrad.addColorStop(1, '#22c55e');
    ctx.fillStyle = fillGrad;
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(12, barW * pct), barH, 7);
    ctx.fill();

    // Biome milestone notches
    for (const b of BIOMES.slice(1)) {
      const mx = barX + (b.startM / GOAL_DISTANCE_M) * barW;
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(mx - 1, barY - 2, 2, barH + 4);
    }

    // Feather Lives
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('FEATHERS', 645, 25);
    for (let i = 0; i < state.player.maxLives; i++) {
      const active = i < state.player.lives;
      ctx.save();
      ctx.translate(656 + i * 28, 44);
      ctx.rotate(-0.4);
      ctx.fillStyle = active ? '#f59e0b' : 'rgba(255,255,255,0.18)';
      ctx.strokeStyle = active ? '#fff7d6' : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Ability Cooldown Pips: Dash & Decoy
    this.drawCooldownPill(755, 21, 118, 'DASH [SPACE]', 1 - Math.min(1, state.player.dashCooldown / PHYSICS.dashCooldown), '#fb923c');
    this.drawCooldownPill(888, 21, 128, 'DECOY [CLICK]', 1 - Math.min(1, state.player.decoyCooldown / PHYSICS.decoyCooldown), '#facc15');

    ctx.restore();
  }

  drawCooldownPill(x, y, w, label, readyRatio, color) {
    const ctx = this.ctx;
    ctx.fillStyle = '#1c0f08';
    ctx.beginPath();
    ctx.roundRect(x, y, w, 34, 9);
    ctx.fill();

    ctx.fillStyle = readyRatio >= 0.99 ? color : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 23, (w - 6) * Math.max(0.08, readyRatio), 7, 4);
    ctx.fill();

    ctx.fillStyle = readyRatio >= 0.99 ? '#fffbeb' : '#cbd5e1';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText(label, x + 8, y + 16);
  }
}

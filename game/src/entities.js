import { GROUND_Y } from './config.js';

export function createPlayer() {
  return {
    x: 430,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    baseWidth: 68,
    baseHeight: 68,
    duckHeight: 38,
    grounded: true,
    ducking: false,
    hiding: false,
    flapsLeft: 2,
    lives: 3,
    maxLives: 3,
    dashTimer: 0,
    dashCooldown: 0,
    decoyCooldown: 0,
    invulnTimer: 0,
    shield: false,
    turboTimer: 0,
    slickSlowTimer: 0,
    squashX: 1,
    squashY: 1,
    runCycle: 0,
    wingAngle: 0,
    panicLevel: 0,
  };
}

export function createFarmer() {
  return {
    x: 118,
    y: GROUND_Y,
    targetX: 124,
    state: 'chasing', // 'chasing' | 'searching' | 'lunging' | 'bonked'
    stateTimer: 0,
    lungeTimer: 0,
    lungeCooldown: 5.5,
    hatLift: 0,
    hatAngle: 0,
    stride: 0,
    anger: 0.3,
  };
}

export function getPlayerHitbox(player) {
  const w = player.ducking ? 56 : 50;
  const h = player.ducking ? 34 : 56;
  return {
    x: player.x - w * 0.5,
    y: player.y - h,
    w,
    h,
  };
}

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function spawnParticle(particles, opts) {
  particles.push({
    x: opts.x,
    y: opts.y,
    vx: opts.vx ?? 0,
    vy: opts.vy ?? 0,
    size: opts.size ?? 6,
    color: opts.color ?? '#f59e0b',
    kind: opts.kind ?? 'circle',
    life: opts.life ?? 0.6,
    maxLife: opts.life ?? 0.6,
    gravity: opts.gravity ?? 0,
    angle: opts.angle ?? 0,
    spin: opts.spin ?? 0,
  });
}

export function spawnFeatherBurst(particles, x, y, count = 10) {
  const palette = ['#d97706', '#b45309', '#dc2626', '#f59e0b', '#fef3c7'];
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const spd = 110 + Math.random() * 210;
    spawnParticle(particles, {
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 90,
      size: 7 + Math.random() * 6,
      color: palette[i % palette.length],
      kind: 'feather',
      life: 0.65 + Math.random() * 0.35,
      gravity: 420,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 9,
    });
  }
}

export function spawnFloatingText(floatingTexts, x, y, text, color = '#fff7d6', scale = 1) {
  floatingTexts.push({
    x,
    y,
    vy: -62,
    text,
    color,
    scale,
    life: 1.05,
    maxLife: 1.05,
  });
}

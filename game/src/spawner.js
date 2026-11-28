import { CANVAS_WIDTH, GROUND_Y } from './config.js';

export class BiomeDirector {
  constructor() {
    this.nextHazardIn = 1.1;
    this.nextPickupIn = 0.8;
    this.nextKnifeIn = 2.4;
    this.waveIndex = 0;
  }

  reset() {
    this.nextHazardIn = 1.0;
    this.nextPickupIn = 0.7;
    this.nextKnifeIn = 2.2;
    this.waveIndex = 0;
  }

  update(dt, biome, distanceM, hazards, pickups, onKnifeSpawn) {
    this.nextHazardIn -= dt;
    this.nextPickupIn -= dt;
    this.nextKnifeIn -= dt;

    if (this.nextHazardIn <= 0) {
      this.spawnGroundWave(biome, distanceM, hazards, pickups);
      const baseGap = biome.id === 'barnyard' ? 1.55 : biome.id === 'kitchen' ? 1.28 : 1.14;
      this.nextHazardIn = baseGap + Math.random() * 0.55;
    }

    if (this.nextKnifeIn <= 0) {
      this.spawnKnifeWave(biome, distanceM, hazards, onKnifeSpawn);
      const knifeGap = biome.id === 'barnyard' ? 3.2 : biome.id === 'kitchen' ? 2.15 : 1.85;
      this.nextKnifeIn = knifeGap + Math.random() * 0.9;
    }

    if (this.nextPickupIn <= 0) {
      this.spawnCornArc(biome, pickups);
      this.nextPickupIn = 1.9 + Math.random() * 1.1;
    }
  }

  spawnGroundWave(biome, distanceM, hazards, pickups) {
    this.waveIndex += 1;
    const spawnX = CANVAS_WIDTH + 90;
    const roll = Math.random();

    if (biome.id === 'barnyard') {
      if (roll < 0.42) {
        hazards.push({
          id: `hay_${this.waveIndex}`,
          kind: 'haybale',
          x: spawnX,
          y: GROUND_Y,
          w: 84,
          h: 68,
          coverable: true,
          slammed: false,
          grazed: false,
          anim: Math.random() * 6,
        });
        pickups.push({
          kind: 'corn',
          x: spawnX + 42,
          y: GROUND_Y - 125,
          r: 18,
          collected: false,
          bob: Math.random() * 6,
        });
      } else if (roll < 0.76) {
        hazards.push({
          id: `oven_${this.waveIndex}`,
          kind: 'oven',
          x: spawnX,
          y: GROUND_Y,
          w: 78,
          h: 90,
          telegraph: 1.1,
          erupting: false,
          slammed: false,
          grazed: false,
          anim: 0,
        });
      } else {
        hazards.push({
          id: `slick_${this.waveIndex}`,
          kind: 'slick',
          variant: 'mud',
          x: spawnX,
          y: GROUND_Y - 4,
          w: 112,
          h: 18,
          grazed: false,
        });
      }
      return;
    }

    if (biome.id === 'kitchen') {
      if (roll < 0.38) {
        hazards.push({
          id: `oven_${this.waveIndex}`,
          kind: 'oven',
          x: spawnX,
          y: GROUND_Y,
          w: 82,
          h: 96,
          telegraph: 0.95,
          erupting: false,
          slammed: false,
          grazed: false,
          anim: 0,
        });
      } else if (roll < 0.66) {
        hazards.push({
          id: `table_${this.waveIndex}`,
          kind: 'haybale',
          variant: 'crate',
          x: spawnX,
          y: GROUND_Y,
          w: 88,
          h: 72,
          coverable: true,
          slammed: false,
          grazed: false,
          anim: 0,
        });
      } else if (roll < 0.84) {
        hazards.push({
          id: `pin_${this.waveIndex}`,
          kind: 'rollingpin',
          x: spawnX,
          y: GROUND_Y,
          w: 64,
          h: 34,
          vx: -145,
          angle: 0,
          grazed: false,
        });
      } else {
        hazards.push({
          id: `slick_${this.waveIndex}`,
          kind: 'slick',
          variant: 'gravy',
          x: spawnX,
          y: GROUND_Y - 4,
          w: 120,
          h: 18,
          grazed: false,
        });
      }
      return;
    }

    // Pine Sanctuary final stretch (avoid spawning right on top of the finish gate at 2100m)
    if (distanceM > 2010) return;

    if (roll < 0.36) {
      hazards.push({
        id: `oven_${this.waveIndex}`,
        kind: 'oven',
        x: spawnX,
        y: GROUND_Y,
        w: 82,
        h: 96,
        telegraph: 0.8,
        erupting: false,
        slammed: false,
        grazed: false,
        anim: 0,
      });
    } else if (roll < 0.68) {
      hazards.push({
        id: `hay_${this.waveIndex}`,
        kind: 'haybale',
        variant: 'stump',
        x: spawnX,
        y: GROUND_Y,
        w: 84,
        h: 70,
        coverable: true,
        slammed: false,
        grazed: false,
        anim: 0,
      });
    } else {
      hazards.push({
        id: `pin_${this.waveIndex}`,
        kind: 'rollingpin',
        x: spawnX,
        y: GROUND_Y,
        w: 64,
        h: 34,
        vx: -175,
        angle: 0,
        grazed: false,
      });
    }
  }

  spawnKnifeWave(biome, distanceM, hazards, onKnifeSpawn) {
    if (distanceM > 2020) return;
    const isHigh = Math.random() < 0.62;
    const knifeY = isHigh ? GROUND_Y - 56 : GROUND_Y - 128;
    const speed = biome.id === 'barnyard' ? 430 : biome.id === 'kitchen' ? 520 : 590;
    hazards.push({
      id: `knife_${Date.now()}_${Math.random()}`,
      kind: 'knife',
      x: CANVAS_WIDTH + 70,
      y: knifeY,
      w: 58,
      h: 22,
      vx: -speed,
      vy: (Math.random() - 0.5) * 35,
      angle: 0,
      spin: -11.5,
      warningTimer: 0.45,
      parried: false,
      grazed: false,
    });
    if (onKnifeSpawn) onKnifeSpawn();
  }

  spawnCornArc(biome, pickups) {
    const startX = CANVAS_WIDTH + 60;
    const arcHeight = GROUND_Y - 105 - Math.random() * 85;
    const roll = Math.random();

    if (roll < 0.14) {
      pickups.push({
        kind: 'shield',
        x: startX + 30,
        y: arcHeight,
        r: 21,
        collected: false,
        bob: Math.random() * 6,
      });
      return;
    }
    if (roll < 0.25 && biome.id !== 'barnyard') {
      pickups.push({
        kind: 'pepper',
        x: startX + 30,
        y: arcHeight,
        r: 20,
        collected: false,
        bob: Math.random() * 6,
      });
      return;
    }

    const count = 3;
    for (let i = 0; i < count; i++) {
      const golden = i === 1 && Math.random() < 0.32;
      pickups.push({
        kind: golden ? 'goldenCorn' : 'corn',
        x: startX + i * 58,
        y: arcHeight - Math.sin((i / (count - 1)) * Math.PI) * 36,
        r: golden ? 20 : 16,
        collected: false,
        bob: i * 0.9,
      });
    }
  }
}

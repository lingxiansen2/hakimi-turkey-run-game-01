export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const GROUND_Y = 596;

export const GOAL_DISTANCE_M = 2100;
export const METERS_PER_SECOND_BASE = 34;

export const PHYSICS = {
  gravity: 2200,
  jumpVelocity: -760,
  flapVelocity: -620,
  maxFallSpeed: 980,
  moveSpeed: 390,
  dashSpeed: 760,
  dashDuration: 0.24,
  dashCooldown: 1.55,
  decoyCooldown: 0.72,
  decoyGravity: 1120,
  invulnDuration: 1.25,
  playerMinX: 165,
  playerMaxX: 980,
};

export const BIOMES = [
  {
    id: 'barnyard',
    name: 'Golden Barnyard',
    startM: 0,
    endM: 700,
    skyTop: '#f8bd62',
    skyBottom: '#fde6b0',
    groundTop: '#c48136',
    groundBottom: '#784418',
    grassTrim: '#d99b38',
    speedFactor: 1.0,
    bgAsset: 'barnyard',
    accent: '#e07b22',
  },
  {
    id: 'kitchen',
    name: 'Kitchen Gauntlet',
    startM: 700,
    endM: 1450,
    skyTop: '#8a3c22',
    skyBottom: '#f1b379',
    groundTop: '#d7c3a3',
    groundBottom: '#7f5b42',
    grassTrim: '#b34627',
    speedFactor: 1.18,
    bgAsset: 'kitchen',
    accent: '#d64527',
  },
  {
    id: 'sanctuary',
    name: 'Pine Sanctuary',
    startM: 1450,
    endM: 2100,
    skyTop: '#162840',
    skyBottom: '#3c6878',
    groundTop: '#4e6f48',
    groundBottom: '#263a24',
    grassTrim: '#75a365',
    speedFactor: 1.32,
    bgAsset: 'sanctuary',
    accent: '#57b878',
  },
];

export const SCORE_VALUES = {
  corn: 50,
  goldenCorn: 150,
  potLidShield: 100,
  pepperBoost: 120,
  decoyKnifeParry: 180,
  decoyOvenSlam: 140,
  decoyFarmerBonk: 220,
  narrowEscape: 65,
  escapeBonusPerLife: 350,
};

export const STORAGE_KEY = 'feather_and_fury_best_v1';

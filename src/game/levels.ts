import { BiomeName, IslandTheme } from './types';

export const MAX_CAMPAIGN_LEVEL = 1000;

export type LevelId = `level${number}` | 'endless';

export interface LevelDef {
  id: LevelId;
  index: number; // 1..1000 for campaign levels, 0 for endless
  name: string;
  shortLabel: string;
  isEndless: boolean;
  biome: BiomeName;
  primaryTheme: IslandTheme;
  secondaryThemes: IslandTheme[];
  targetDistance: number; // meters (0 for endless)
  baseSpeed: number;
  maxSpeedBonus: number;
  spacingMin: number;
  spacingMax: number;
  gapHalf: number;
  canyonChance: number;
  bobChance: number;
  ringChance: number;
  starGoal: number; // stars needed for 3-star rating
  twoStarGoal: number; // stars needed for 2-star rating
  accentHex: string;
}

const HANDCRAFTED_LEVELS: LevelDef[] = [
  {
    id: 'level1',
    index: 1,
    name: 'Morning Meadows',
    shortLabel: '1',
    isEndless: false,
    biome: 'Azure Morning',
    primaryTheme: 'emerald',
    secondaryThemes: ['citrus', 'emerald'],
    targetDistance: 240,
    baseSpeed: 175,
    maxSpeedBonus: 30,
    spacingMin: 315,
    spacingMax: 425,
    gapHalf: 126,
    canyonChance: 0.16,
    bobChance: 0,
    ringChance: 0.34,
    twoStarGoal: 6,
    starGoal: 12,
    accentHex: '#16a34a',
  },
  {
    id: 'level2',
    index: 2,
    name: 'Sakura Drift',
    shortLabel: '2',
    isEndless: false,
    biome: 'Sakura Breeze',
    primaryTheme: 'sakura',
    secondaryThemes: ['emerald', 'temple'],
    targetDistance: 330,
    baseSpeed: 195,
    maxSpeedBonus: 40,
    spacingMin: 295,
    spacingMax: 400,
    gapHalf: 118,
    canyonChance: 0.25,
    bobChance: 0.12,
    ringChance: 0.38,
    twoStarGoal: 9,
    starGoal: 16,
    accentHex: '#db2777',
  },
  {
    id: 'level3',
    index: 3,
    name: 'Sunlit Archways',
    shortLabel: '3',
    isEndless: false,
    biome: 'Golden Hour',
    primaryTheme: 'temple',
    secondaryThemes: ['citrus', 'sakura'],
    targetDistance: 420,
    baseSpeed: 215,
    maxSpeedBonus: 45,
    spacingMin: 278,
    spacingMax: 380,
    gapHalf: 110,
    canyonChance: 0.32,
    bobChance: 0.22,
    ringChance: 0.36,
    twoStarGoal: 12,
    starGoal: 20,
    accentHex: '#d97706',
  },
  {
    id: 'level4',
    index: 4,
    name: 'Crystal Heights',
    shortLabel: '4',
    isEndless: false,
    biome: 'Starlight Cloudsea',
    primaryTheme: 'crystal',
    secondaryThemes: ['temple', 'sakura'],
    targetDistance: 500,
    baseSpeed: 232,
    maxSpeedBonus: 55,
    spacingMin: 262,
    spacingMax: 360,
    gapHalf: 104,
    canyonChance: 0.36,
    bobChance: 0.34,
    ringChance: 0.34,
    twoStarGoal: 15,
    starGoal: 25,
    accentHex: '#7c3aed',
  },
  {
    id: 'level5',
    index: 5,
    name: 'Sky Sanctuary',
    shortLabel: '5',
    isEndless: false,
    biome: 'Golden Hour',
    primaryTheme: 'citrus',
    secondaryThemes: ['emerald', 'sakura', 'crystal', 'temple'],
    targetDistance: 620,
    baseSpeed: 250,
    maxSpeedBonus: 65,
    spacingMin: 248,
    spacingMax: 342,
    gapHalf: 98,
    canyonChance: 0.42,
    bobChance: 0.38,
    ringChance: 0.38,
    twoStarGoal: 18,
    starGoal: 30,
    accentHex: '#ea580c',
  },
];

const BIOME_CYCLE: {
  biome: BiomeName;
  primary: IslandTheme;
  secondary: IslandTheme[];
  accent: string;
  names: string[];
}[] = [
  {
    biome: 'Azure Morning',
    primary: 'emerald',
    secondary: ['citrus', 'crystal'],
    accent: '#16a34a',
    names: ['Cloud Meadow', 'Breeze Ridge', 'Windmill Isle', 'Emerald Reach'],
  },
  {
    biome: 'Sakura Breeze',
    primary: 'sakura',
    secondary: ['emerald', 'temple'],
    accent: '#db2777',
    names: ['Petal Drift', 'Blossom Gate', 'Lantern Vale', 'Sakura Spire'],
  },
  {
    biome: 'Golden Hour',
    primary: 'temple',
    secondary: ['citrus', 'sakura'],
    accent: '#d97706',
    names: ['Amber Arch', 'Sunlit Terrace', 'Dawn Cliff', 'Golden Sanctum'],
  },
  {
    biome: 'Starlight Cloudsea',
    primary: 'crystal',
    secondary: ['temple', 'emerald'],
    accent: '#7c3aed',
    names: ['Starfall Pass', 'Prism Citadel', 'Lunar Atoll', 'Astral Crown'],
  },
];

export const ENDLESS_LEVEL: LevelDef = {
  id: 'endless',
  index: 0,
  name: 'Endless Sky',
  shortLabel: '∞',
  isEndless: true,
  biome: 'Azure Morning',
  primaryTheme: 'emerald',
  secondaryThemes: ['sakura', 'crystal', 'temple', 'citrus'],
  targetDistance: 0,
  baseSpeed: 185,
  maxSpeedBonus: 260,
  spacingMin: 270,
  spacingMax: 420,
  gapHalf: 116,
  canyonChance: 0.28,
  bobChance: 0.28,
  ringChance: 0.26,
  twoStarGoal: 0,
  starGoal: 0,
  accentHex: '#0284c7',
};

function buildLevel(index: number): LevelDef {
  if (index <= HANDCRAFTED_LEVELS.length) {
    return HANDCRAFTED_LEVELS[index - 1];
  }
  const t = Math.min(1, (index - 1) / (MAX_CAMPAIGN_LEVEL - 1));
  // Smooth curve: ramps up noticeably early and keeps accelerating all the way to Lv 1000
  const speedCurve = Math.pow(t, 0.72);
  const group = BIOME_CYCLE[Math.floor((index - 1) / 5) % BIOME_CYCLE.length];
  const zoneName = group.names[(index - 1) % group.names.length];
  const targetDistance = Math.min(960, Math.round(620 + speedCurve * 340 + ((index % 5) * 12)));
  const baseSpeed = Math.round(252 + speedCurve * 205);
  const maxSpeedBonus = Math.round(65 + speedCurve * 95);
  const spacingMin = Math.max(205, Math.round(248 - speedCurve * 42));
  const spacingMax = Math.max(285, Math.round(342 - speedCurve * 52));
  const gapHalf = Math.max(82, Math.round(98 - speedCurve * 15));
  const starGoal = Math.min(48, Math.round(26 + speedCurve * 20));
  const twoStarGoal = Math.max(10, Math.round(starGoal * 0.58));

  return {
    id: `level${index}` as LevelId,
    index,
    name: `${zoneName} ${index}`,
    shortLabel: `${index}`,
    isEndless: false,
    biome: group.biome,
    primaryTheme: group.primary,
    secondaryThemes: group.secondary,
    targetDistance,
    baseSpeed,
    maxSpeedBonus,
    spacingMin,
    spacingMax,
    gapHalf,
    canyonChance: Math.min(0.62, 0.4 + speedCurve * 0.22),
    bobChance: Math.min(0.62, 0.36 + speedCurve * 0.26),
    ringChance: Math.max(0.24, 0.38 - speedCurve * 0.1),
    twoStarGoal,
    starGoal,
    accentHex: group.accent,
  };
}

export const CAMPAIGN_LEVELS: LevelDef[] = Array.from(
  { length: MAX_CAMPAIGN_LEVEL },
  (_, i) => buildLevel(i + 1)
);

export const LEVELS: LevelDef[] = [...CAMPAIGN_LEVELS, ENDLESS_LEVEL];

export const LEVEL_MAP: Record<string, LevelDef> = LEVELS.reduce(
  (acc, lvl) => {
    acc[lvl.id] = lvl;
    return acc;
  },
  {} as Record<string, LevelDef>
);

export function getLevelDef(id: LevelId): LevelDef {
  return LEVEL_MAP[id] ?? HANDCRAFTED_LEVELS[0];
}

export function getNextLevelId(id: LevelId): LevelId | null {
  if (id === 'endless') return null;
  const lvl = LEVEL_MAP[id];
  if (!lvl || lvl.index < 1 || lvl.index >= MAX_CAMPAIGN_LEVEL) return null;
  return `level${lvl.index + 1}` as LevelId;
}

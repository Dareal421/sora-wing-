import type { LevelId } from './levels';

export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER';

export type CharacterId =
  | 'aoi'
  | 'ren'
  | 'kaito'
  | 'mei'
  | 'haru'
  | 'momo'
  | 'kuro'
  | 'riku'
  | 'hana'
  | 'yumi'
  | 'taro'
  | 'sora'
  | 'nao'
  | 'akane'
  | 'yuki'
  | 'luna'
  | 'zephyr'
  | 'hikari'
  | 'kaze'
  | 'astra';

export type HeroAbilityId = 'shield' | 'doubleStars' | 'slowBreeze' | 'dashNova';

export interface HeroAbility {
  id: HeroAbilityId;
  name: string;
  description: string;
}

export type CharacterRarity = 'Starter' | 'Rare' | 'Epic' | 'Mythic';

export type CharacterUnlockSource = 'starter' | 'shop' | 'wheel';

export type WingStyle = 'angel' | 'sakura' | 'falcon';

export type IslandTheme = 'emerald' | 'sakura' | 'crystal' | 'temple' | 'citrus';

export type BiomeName = 'Azure Morning' | 'Sakura Breeze' | 'Golden Hour' | 'Starlight Cloudsea';

export interface CharacterPalette {
  hair: string;
  hairHighlight: string;
  hairShadow: string;
  eyes: string;
  skin: string;
  skinShadow: string;
  outfitPrimary: string;
  outfitSecondary: string;
  outfitTrim: string;
  scarf: string;
  scarfHighlight: string;
  wingOuter: string;
  wingInner: string;
  wingTip: string;
  wingOutline: string;
  trailGlow: string;
  featherColors: string[];
  accentHex: string;
}

export interface CharacterStats {
  gravity: number;
  flapPower: number;
  holdLift: number;
  maxFallSpeed: number;
  maxRiseSpeed: number;
  dashSpeedBonus: number;
  dashDuration: number;
  dashRechargeRate: number;
  maxHearts?: number;
  starMagnetRadius?: number;
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  title: string;
  trait: string;
  portraitUrl: string;
  wingStyle: WingStyle;
  palette: CharacterPalette;
  stats: CharacterStats;
  rarity: CharacterRarity;
  unlockSource: CharacterUnlockSource;
  shopCost?: number;
  unlockViaWheel?: boolean;
  ability?: HeroAbility;
}

export interface ScarfNode {
  x: number;
  y: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vy: number;
  pitch: number;
  wingPhase: number;
  wingVel: number;
  hearts: number;
  maxHearts: number;
  invulnTimer: number;
  dashTimer: number;
  dashCharge: number; // 0..100
  blinkTimer: number;
  expression: 'normal' | 'happy' | 'dash' | 'hurt';
  expressionTimer: number;
  scarf: ScarfNode[];
  squashY: number;
  shieldActive: boolean;
  shieldCooldown: number;
}

export interface IslandDecor {
  type: 'pine' | 'oak' | 'sakura' | 'torii' | 'windmill' | 'cottage' | 'crystal' | 'arch' | 'lantern' | 'citrus' | 'banner';
  relX: number; // 0..1 across width
  scale: number;
  variant: number;
}

export interface IslandShard {
  offsetX: number;
  offsetY: number;
  size: number;
  phase: number;
}

export interface Island {
  id: number;
  x: number;
  y: number; // Top grassy surface Y (or base anchor)
  width: number;
  height: number; // Total rock body depth downwards
  theme: IslandTheme;
  isBobbing: boolean;
  bobAmp: number;
  bobFreq: number;
  bobPhase: number;
  baseY: number;
  hasWaterfall: boolean;
  waterfallRelX: number;
  waterfallWidth: number;
  topProfile: number[]; // Gentle hill offsets across top
  bottomProfile: number[]; // Jagged cliff depth ratios across bottom
  decor: IslandDecor[];
  shards: IslandShard[];
  nearMissAwarded: boolean;
  passed: boolean;
}

export interface SkyStar {
  id: number;
  x: number;
  y: number;
  collected: boolean;
  phase: number;
  radius: number;
}

export interface SkyRing {
  id: number;
  x: number;
  y: number;
  radiusY: number;
  radiusX: number;
  passed: boolean;
  missed: boolean;
  phase: number;
  color: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
  kind: 'feather' | 'petal' | 'spark' | 'wind' | 'dust' | 'ring';
  color: string;
  alpha: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface CloudPuff {
  x: number;
  y: number;
  scale: number;
  speedFactor: number;
  layer: 0 | 1 | 2; // 0 far, 1 mid, 2 foreground mist
  shape: number;
  opacity: number;
}

export interface DistantBird {
  x: number;
  y: number;
  speed: number;
  phase: number;
  size: number;
}

export interface GoalGate {
  x: number;
  passed: boolean;
}

export interface GameHudSnapshot {
  state: GameState;
  score: number;
  distance: number;
  stars: number;
  combo: number;
  hearts: number;
  maxHearts: number;
  dashCharge: number; // 0..100
  isDashing: boolean;
  biome: BiomeName;
  bestScore: number;
  bestDistance: number;
  totalStars: number;
  selectedCharacter: CharacterId;
  unlockedCharacters: CharacterId[];
  freeSpins: number;
  wheelShards: number;
  wheelPity: number;
  wheelLuckBoost: boolean;
  wheelCooldownUntil: number;
  selectedLevel: LevelId;
  unlockedLevelIndex: number;
  levelStars: Partial<Record<LevelId, number>>;
  targetDistance: number; // 0 for endless
  starGoal: number;
  twoStarGoal: number;
  earnedStars: number; // 0..3 for level complete modal
  newRecord: boolean;
  muted: boolean;
  ringsPassed: number;
  nearMisses: number;
  shieldActive: boolean;
  shieldCooldown: number;
}

export interface SavedProgress {
  bestScore: number;
  bestDistance: number;
  totalStars: number;
  selectedCharacter: CharacterId;
  unlockedCharacters: CharacterId[];
  freeSpins: number;
  wheelShards: number;
  wheelPity: number;
  wheelLuckBoost: boolean;
  wheelCooldownUntil: number;
  selectedLevel: LevelId;
  unlockedLevelIndex: number;
  levelStars: Partial<Record<LevelId, number>>;
  muted: boolean;
}

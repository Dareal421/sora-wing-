import { SoundEngine } from './audio';
import { CHARACTERS, SPIN_COST_STARS, STARTER_CHARACTER_IDS } from './characters';
import { CAMPAIGN_LEVELS, getNextLevelId, LEVEL_MAP, LevelDef, LevelId } from './levels';
import { GameRenderer } from './renderer';
import {
  BiomeName,
  CharacterId,
  CloudPuff,
  DistantBird,
  FloatingText,
  GameHudSnapshot,
  GameState,
  GoalGate,
  Island,
  IslandDecor,
  IslandShard,
  IslandTheme,
  Particle,
  PlayerState,
  SavedProgress,
  SkyRing,
  SkyStar,
} from './types';
import { PITY_MAX, SHARDS_TO_UNLOCK, WHEEL_COOLDOWN_MS, type WheelOutcome } from './wheel';

const STORAGE_KEY = 'sora_wing_progress_v1';
const RING_COLORS = ['#fbbf24', '#38bdf8', '#f472b6', '#34d399'];
const PIXELS_PER_METER = 26;

function isValidLevelId(value: unknown): value is LevelId {
  return typeof value === 'string' && value in LEVEL_MAP;
}

function isValidCharId(value: unknown): value is CharacterId {
  return typeof value === 'string' && value in CHARACTERS;
}

function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedProgress>;
      const rawUnlocked = Array.isArray(parsed.unlockedCharacters)
        ? parsed.unlockedCharacters.filter(isValidCharId)
        : [];
      const unlockedSet = new Set<CharacterId>([
        ...STARTER_CHARACTER_IDS,
        ...rawUnlocked,
      ]);
      const unlockedCharacters = Array.from(unlockedSet);
      const charId: CharacterId =
        isValidCharId(parsed.selectedCharacter) && unlockedSet.has(parsed.selectedCharacter)
          ? parsed.selectedCharacter
          : 'aoi';
      const unlocked = Math.max(
        1,
        Math.min(CAMPAIGN_LEVELS.length, Number(parsed.unlockedLevelIndex) || 1)
      );
      const selectedLevel: LevelId = isValidLevelId(parsed.selectedLevel)
        ? parsed.selectedLevel
        : 'level1';
      const freeSpins =
        typeof parsed.freeSpins === 'number' && Number.isFinite(parsed.freeSpins)
          ? Math.max(0, Math.floor(parsed.freeSpins))
          : 1;
      const wheelShards =
        typeof parsed.wheelShards === 'number' && Number.isFinite(parsed.wheelShards)
          ? Math.max(0, Math.min(SHARDS_TO_UNLOCK - 1, Math.floor(parsed.wheelShards)))
          : 0;
      const wheelPity =
        typeof parsed.wheelPity === 'number' && Number.isFinite(parsed.wheelPity)
          ? Math.max(0, Math.min(PITY_MAX - 1, Math.floor(parsed.wheelPity)))
          : 0;
      const wheelLuckBoost = Boolean(parsed.wheelLuckBoost);
      const rawCooldown =
        typeof parsed.wheelCooldownUntil === 'number' && Number.isFinite(parsed.wheelCooldownUntil)
          ? parsed.wheelCooldownUntil
          : 0;
      // Guard against clock skew pushing cooldown past 10 minutes
      const wheelCooldownUntil =
        rawCooldown > Date.now()
          ? Math.min(rawCooldown, Date.now() + WHEEL_COOLDOWN_MS)
          : 0;
      return {
        bestScore: Number(parsed.bestScore) || 0,
        bestDistance: Number(parsed.bestDistance) || 0,
        totalStars: Number(parsed.totalStars) || 0,
        selectedCharacter: charId,
        unlockedCharacters,
        freeSpins,
        wheelShards,
        wheelPity,
        wheelLuckBoost,
        wheelCooldownUntil,
        selectedLevel,
        unlockedLevelIndex: unlocked,
        levelStars: parsed.levelStars && typeof parsed.levelStars === 'object' ? parsed.levelStars : {},
        muted: Boolean(parsed.muted),
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    bestScore: 0,
    bestDistance: 0,
    totalStars: 0,
    selectedCharacter: 'aoi',
    unlockedCharacters: [...STARTER_CHARACTER_IDS],
    freeSpins: 1,
    wheelShards: 0,
    wheelPity: 0,
    wheelLuckBoost: false,
    wheelCooldownUntil: 0,
    selectedLevel: 'level1',
    unlockedLevelIndex: 1,
    levelStars: {},
    muted: false,
  };
}

function saveProgress(p: SavedProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Ignore storage write errors
  }
}

export class SoraWingEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer = new GameRenderer();
  private sound: SoundEngine;
  private onHudUpdate: (snapshot: GameHudSnapshot) => void;

  private width = 1280;
  private height = 720;
  private dpr = 1;

  private rafId: number | null = null;
  private lastTs = 0;
  private time = 0;
  private hudEmitTimer = 0;

  private state: GameState = 'TITLE_MENU';
  private progress: SavedProgress;
  private selectedCharacter: CharacterId;
  private selectedLevel: LevelId;
  private goalGate: GoalGate | null = null;
  private earnedStars = 0;

  private player: PlayerState;
  private islands: Island[] = [];
  private stars: SkyStar[] = [];
  private rings: SkyRing[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private clouds: CloudPuff[] = [];
  private birds: DistantBird[] = [];

  private nextId = 1;
  private scrollX = 0;
  private distance = 0; // meters
  private bonusScore = 0;
  private starsCollected = 0;
  private starPickupCount = 0;
  private ringsPassed = 0;
  private nearMisses = 0;
  private combo = 0;
  private comboTimer = 0;
  private biome: BiomeName = 'Azure Morning';
  private newRecord = false;

  private isHoldingFlap = false;
  private shakeTimer = 0;
  private shakeMag = 0;
  private spawnXCursor = 640;
  private lastLaneCenterY = 340;
  private petalSpawnTimer = 0;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: GameHudSnapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('2D canvas unavailable');
    this.ctx = ctx;
    this.onHudUpdate = onHudUpdate;

    this.progress = loadProgress();
    this.selectedCharacter = this.progress.selectedCharacter;
    const lvl = LEVEL_MAP[this.progress.selectedLevel];
    this.selectedLevel =
      !lvl || (!lvl.isEndless && lvl.index > this.progress.unlockedLevelIndex)
        ? 'level1'
        : lvl.id;
    this.sound = new SoundEngine(this.progress.muted);

    this.player = this.createInitialPlayer();
    this.resize();
    this.seedAtmosphere();
    this.seedTitleIslands();
    this.emitHud();
  }

  private getCurrentLevel(): LevelDef {
    return LEVEL_MAP[this.selectedLevel];
  }

  private createInitialPlayer(): PlayerState {
    const startX = Math.max(110, Math.min(260, this.width * 0.22));
    const startY = this.height * 0.44;
    const scarf = Array.from({ length: 7 }, (_, i) => ({ x: startX - i * 9, y: startY }));
    const maxHearts = CHARACTERS[this.selectedCharacter]?.stats.maxHearts ?? 3;
    const hasShield = CHARACTERS[this.selectedCharacter]?.ability?.id === 'shield';
    return {
      x: startX,
      y: startY,
      vy: 0,
      pitch: 0,
      wingPhase: 0,
      wingVel: 8,
      hearts: maxHearts,
      maxHearts,
      invulnTimer: 0,
      dashTimer: 0,
      dashCharge: 100,
      blinkTimer: 2.5,
      expression: 'normal',
      expressionTimer: 0,
      scarf,
      squashY: 1,
      shieldActive: hasShield,
      shieldCooldown: 0,
    };
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    let smoothDt = 1 / 60;
    const tick = (ts: number) => {
      const rawDt = (ts - this.lastTs) / 1000;
      this.lastTs = ts;
      const clampedDt = Math.min(0.033, Math.max(0.001, rawDt));
      smoothDt += (clampedDt - smoothDt) * 0.35;

      this.update(smoothDt);
      this.draw();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect?.width || window.innerWidth));
    const h = Math.max(320, Math.floor(rect?.height || window.innerHeight));
    const maxDpr = w < 768 ? 1.5 : 2;
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Keep player X nicely positioned on resize
    this.player.x = Math.max(88, Math.min(270, this.width * 0.22));
    this.player.y = Math.max(60, Math.min(this.height - 90, this.player.y));
  }

  public selectCharacter(id: CharacterId): void {
    if (!this.progress.unlockedCharacters.includes(id)) return;
    this.sound.unlock();
    this.sound.playClick();
    this.selectedCharacter = id;
    this.progress.selectedCharacter = id;
    saveProgress(this.progress);
    const maxHearts = CHARACTERS[id].stats.maxHearts ?? 3;
    this.player.maxHearts = maxHearts;
    this.player.hearts = maxHearts;
    this.player.shieldActive = CHARACTERS[id].ability?.id === 'shield';
    this.player.shieldCooldown = 0;
    this.spawnBurst(this.player.x, this.player.y, CHARACTERS[id].palette.featherColors, 10, 'feather');
    this.emitHud();
  }

  public unlockCharacterWithStars(id: CharacterId): boolean {
    const ch = CHARACTERS[id];
    if (!ch || ch.unlockSource !== 'shop' || !ch.shopCost) return false;
    if (this.progress.unlockedCharacters.includes(id)) {
      this.selectCharacter(id);
      return true;
    }
    if (this.progress.totalStars < ch.shopCost) return false;
    this.sound.unlock();
    this.progress.totalStars -= ch.shopCost;
    this.progress.unlockedCharacters.push(id);
    this.selectedCharacter = id;
    this.progress.selectedCharacter = id;
    const maxHearts = ch.stats.maxHearts ?? 3;
    this.player.maxHearts = maxHearts;
    this.player.hearts = maxHearts;
    this.player.shieldActive = ch.ability?.id === 'shield';
    this.player.shieldCooldown = 0;
    saveProgress(this.progress);
    this.sound.playVictory();
    this.spawnBurst(this.player.x, this.player.y, ch.palette.featherColors, 22, 'feather');
    this.emitHud();
    return true;
  }

  public canSpinWheel(): boolean {
    if (Date.now() < this.progress.wheelCooldownUntil) return false;
    return this.progress.freeSpins > 0 || this.progress.totalStars >= SPIN_COST_STARS;
  }

  public consumeSpinCharge(): boolean {
    this.sound.unlock();
    const now = Date.now();
    if (now < this.progress.wheelCooldownUntil) return false;
    if (this.progress.freeSpins > 0) {
      this.progress.freeSpins -= 1;
      this.progress.wheelCooldownUntil = now + WHEEL_COOLDOWN_MS;
      saveProgress(this.progress);
      this.emitHud();
      return true;
    }
    if (this.progress.totalStars >= SPIN_COST_STARS) {
      this.progress.totalStars -= SPIN_COST_STARS;
      this.progress.wheelCooldownUntil = now + WHEEL_COOLDOWN_MS;
      saveProgress(this.progress);
      this.emitHud();
      return true;
    }
    return false;
  }

  public applyWheelOutcome(outcome: WheelOutcome): void {
    // Luck boost lasts for one spin, unless re-activated by landing on 2× Luck
    this.progress.wheelLuckBoost = outcome.luckActivated;

    if (outcome.unlockedCharId) {
      if (!this.progress.unlockedCharacters.includes(outcome.unlockedCharId)) {
        this.progress.unlockedCharacters.push(outcome.unlockedCharId);
      }
      this.selectedCharacter = outcome.unlockedCharId;
      this.progress.selectedCharacter = outcome.unlockedCharId;
      const maxHearts = CHARACTERS[outcome.unlockedCharId].stats.maxHearts ?? 3;
      this.player.maxHearts = maxHearts;
      this.player.hearts = maxHearts;
      this.player.shieldActive = CHARACTERS[outcome.unlockedCharId].ability?.id === 'shield';
      this.player.shieldCooldown = 0;
      this.progress.wheelPity = 0;
      if (outcome.unlockedViaShards) {
        this.progress.wheelShards = 0;
      }
      this.sound.playVictory();
      this.spawnBurst(
        this.player.x,
        this.player.y,
        CHARACTERS[outcome.unlockedCharId].palette.featherColors,
        24,
        'feather'
      );
    } else {
      this.progress.wheelPity = Math.min(PITY_MAX - 1, this.progress.wheelPity + 1);
      if (outcome.shardsWon > 0) {
        this.progress.wheelShards = Math.min(
          SHARDS_TO_UNLOCK - 1,
          this.progress.wheelShards + outcome.shardsWon
        );
        this.sound.playRing();
      } else if (outcome.bonusSpinsWon > 0) {
        this.progress.freeSpins += outcome.bonusSpinsWon;
        // Landing on +1 Free Spin lets the player draw again right away!
        this.progress.wheelCooldownUntil = 0;
        this.sound.playRing();
      } else if (outcome.luckActivated) {
        this.sound.playRing();
      } else if (outcome.starsWon > 0) {
        this.progress.totalStars += outcome.starsWon;
        this.sound.playRing();
      } else if (outcome.isMiss) {
        this.sound.playClick();
      }
    }
    saveProgress(this.progress);
    this.emitHud();
  }

  public playWheelTick(): void {
    this.sound.unlock();
    this.sound.playTick();
  }

  public playUiClick(): void {
    this.sound.unlock();
    this.sound.playClick();
  }

  public selectLevel(id: LevelId): void {
    const lvl = LEVEL_MAP[id];
    if (!lvl) return;
    if (!lvl.isEndless && lvl.index > this.progress.unlockedLevelIndex) return;
    this.sound.unlock();
    this.sound.playClick();
    this.selectedLevel = id;
    this.progress.selectedLevel = id;
    saveProgress(this.progress);
    if (this.state === 'TITLE_MENU') {
      this.seedTitleIslands();
    }
    this.emitHud();
  }

  public startNextLevel(): void {
    const nextId = getNextLevelId(this.selectedLevel);
    if (nextId) {
      this.selectedLevel = nextId;
      this.progress.selectedLevel = nextId;
      saveProgress(this.progress);
    }
    this.startGame();
  }

  public startGame(): void {
    this.sound.unlock();
    this.sound.playRing();
    this.state = 'PLAYING';
    this.distance = 0;
    this.scrollX = 0;
    this.bonusScore = 0;
    this.starsCollected = 0;
    this.starPickupCount = 0;
    this.ringsPassed = 0;
    this.nearMisses = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.earnedStars = 0;
    this.newRecord = false;
    this.isHoldingFlap = false;
    this.shakeTimer = 0;
    this.shakeMag = 0;
    this.goalGate = null;

    this.player = this.createInitialPlayer();
    this.islands = [];
    this.stars = [];
    this.rings = [];
    this.particles = [];
    this.floatingTexts = [];

    this.lastLaneCenterY = this.height * 0.44;
    this.spawnXCursor = this.width * 0.68;
    // Populate initial welcoming horizon
    this.ensureIslandsAhead();
    this.emitHud();
  }

  public returnToTitle(): void {
    this.sound.unlock();
    this.sound.playClick();
    this.state = 'TITLE_MENU';
    this.isHoldingFlap = false;
    this.goalGate = null;
    this.player = this.createInitialPlayer();
    this.islands = [];
    this.stars = [];
    this.rings = [];
    this.floatingTexts = [];
    this.seedTitleIslands();
    this.emitHud();
  }

  public togglePause(): void {
    if (this.state === 'PLAYING') {
      this.sound.playClick();
      this.state = 'PAUSED';
      this.isHoldingFlap = false;
      this.emitHud();
    } else if (this.state === 'PAUSED') {
      this.sound.playClick();
      this.state = 'PLAYING';
      this.lastTs = performance.now();
      this.emitHud();
    }
  }

  public toggleMute(): void {
    const muted = this.sound.toggleMute();
    this.progress.muted = muted;
    saveProgress(this.progress);
    this.emitHud();
  }

  public pressFlap(): void {
    this.sound.unlock();
    if (this.state !== 'PLAYING') return;
    if (!this.isHoldingFlap) {
      this.triggerFlapImpulse();
    }
    this.isHoldingFlap = true;
  }

  public releaseFlap(): void {
    this.isHoldingFlap = false;
  }

  public triggerDash(): void {
    this.sound.unlock();
    if (this.state !== 'PLAYING') return;
    if (this.player.dashCharge < 100 || this.player.dashTimer > 0) return;

    const charDef = CHARACTERS[this.selectedCharacter];
    this.player.dashCharge = 0;
    this.player.dashTimer = charDef.stats.dashDuration;
    this.player.vy = Math.min(this.player.vy * 0.2, 0);
    this.player.expression = 'dash';
    this.player.expressionTimer = charDef.stats.dashDuration + 0.15;
    this.player.squashY = 0.84;

    this.sound.playDash();
    this.addShake(0.14, 4);
    this.particles.push({
      x: this.player.x,
      y: this.player.y,
      vx: -40,
      vy: 0,
      size: 16,
      life: 0.36,
      maxLife: 0.36,
      rotation: 0,
      vRot: 0,
      kind: 'ring',
      color: '#ffffff',
      alpha: 0.9,
    });
    this.spawnBurst(this.player.x - 10, this.player.y, charDef.palette.featherColors, 12, 'feather');

    // Astra's Dash Nova ability: shockwave vaporizes nearby floating islands into bonus stars!
    if (charDef.ability?.id === 'dashNova') {
      this.particles.push({
        x: this.player.x + 20,
        y: this.player.y,
        vx: 0,
        vy: 0,
        size: 165,
        life: 0.45,
        maxLife: 0.45,
        rotation: 0,
        vRot: 0,
        kind: 'ring',
        color: '#fde047',
        alpha: 0.95,
      });
      let cleared = 0;
      this.islands = this.islands.filter((isl) => {
        const cx = isl.x + isl.width * 0.5;
        const cy = isl.y + isl.height * 0.45;
        const dist = Math.hypot(cx - this.player.x, cy - this.player.y);
        if (dist < 330 && cx > this.player.x - 60) {
          cleared += 1;
          this.spawnBurst(cx, cy, ['#fde047', '#c4b5fd', '#ffffff'], 16, 'spark');
          this.starsCollected += 2;
          this.bonusScore += 40;
          return false;
        }
        return true;
      });
      if (cleared > 0) {
        this.sound.playRing();
        this.addShake(0.22, 7);
        this.floatingTexts.push({
          x: this.player.x + 26,
          y: this.player.y - 34,
          vy: -60,
          text: `Nova! +${cleared * 2}★`,
          color: '#fde047',
          life: 1.0,
          maxLife: 1.0,
          scale: 1.15,
        });
      }
    }

    this.emitHud();
  }

  private triggerFlapImpulse(): void {
    const charDef = CHARACTERS[this.selectedCharacter];
    this.player.vy = Math.min(this.player.vy, 90) - charDef.stats.flapPower * 0.72;
    this.player.vy = Math.max(charDef.stats.maxRiseSpeed, this.player.vy);
    this.player.wingPhase = 0.35;
    this.player.wingVel = 19;
    this.player.squashY = 1.12;
    this.sound.playFlap();
    this.spawnBurst(
      this.player.x - 12,
      this.player.y + 6,
      charDef.palette.featherColors,
      4,
      charDef.wingStyle === 'sakura' ? 'petal' : 'feather'
    );
  }

  private seedAtmosphere(): void {
    this.clouds = [];
    for (let i = 0; i < 6; i++) {
      this.clouds.push({
        x: Math.random() * this.width * 1.3,
        y: 60 + Math.random() * (this.height * 0.55),
        scale: 0.9 + Math.random() * 0.85,
        speedFactor: 0.14 + Math.random() * 0.08,
        layer: 0,
        shape: i % 3,
        opacity: 0.65 + Math.random() * 0.2,
      });
    }
    for (let i = 0; i < 5; i++) {
      this.clouds.push({
        x: Math.random() * this.width * 1.3,
        y: 80 + Math.random() * (this.height * 0.62),
        scale: 0.65 + Math.random() * 0.55,
        speedFactor: 0.28 + Math.random() * 0.12,
        layer: 1,
        shape: (i + 1) % 3,
        opacity: 0.78,
      });
    }
    for (let i = 0; i < 3; i++) {
      this.clouds.push({
        x: Math.random() * this.width * 1.4,
        y: this.height * 0.18 + Math.random() * (this.height * 0.68),
        scale: 0.8 + Math.random() * 0.5,
        speedFactor: 1.25,
        layer: 2,
        shape: 2,
        opacity: 0.22,
      });
    }

    this.birds = [];
    for (let i = 0; i < 5; i++) {
      this.birds.push({
        x: Math.random() * this.width,
        y: 55 + Math.random() * (this.height * 0.35),
        speed: 35 + Math.random() * 35,
        phase: Math.random() * Math.PI * 2,
        size: 6 + Math.random() * 4,
      });
    }
  }

  private seedTitleIslands(): void {
    this.islands = [];
    this.spawnXCursor = this.width * 0.52;
    this.lastLaneCenterY = this.height * 0.42;
    this.ensureIslandsAhead();
  }

  private getCurrentScore(): number {
    return Math.floor(this.distance) + this.bonusScore;
  }

  private getFlightSpeed(): number {
    if (this.state === 'TITLE_MENU') return 170;
    const lvl = this.getCurrentLevel();
    let base: number;
    if (lvl.isEndless) {
      // Smoothly accelerates the farther you fly in Endless Sky
      const ramp = Math.min(1, this.distance / 1500);
      const endlessOverdrive = Math.min(190, Math.log1p(this.distance / 750) * 85);
      base = lvl.baseSpeed + lvl.maxSpeedBonus * ramp + endlessOverdrive;
    } else {
      const progressRatio = Math.min(1, this.distance / Math.max(1, lvl.targetDistance));
      base = lvl.baseSpeed + lvl.maxSpeedBonus * Math.pow(progressRatio, 0.85);
    }
    const charDef = CHARACTERS[this.selectedCharacter];
    const slowedBase = charDef.ability?.id === 'slowBreeze' ? base * 0.78 : base;
    return this.player.dashTimer > 0 ? slowedBase + charDef.stats.dashSpeedBonus : slowedBase;
  }

  private update(dt: number): void {
    this.time += dt;

    if (this.state === 'PAUSED') return;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    const speed =
      this.state === 'GAME_OVER'
        ? 35
        : this.state === 'LEVEL_COMPLETE'
          ? 125
          : this.getFlightSpeed();
    const charDef = CHARACTERS[this.selectedCharacter];

    // Clouds & birds drift continuously
    for (const c of this.clouds) {
      c.x -= speed * c.speedFactor * dt;
      if (c.x < -190 * c.scale) {
        c.x = this.width + 170 * c.scale + Math.random() * 140;
        c.y =
          c.layer === 2
            ? this.height * (0.14 + Math.random() * 0.72)
            : 50 + Math.random() * (this.height * 0.62);
      }
    }
    for (const b of this.birds) {
      b.x -= (b.speed + speed * 0.12) * dt;
      if (b.x < -30) {
        b.x = this.width + 40 + Math.random() * 180;
        b.y = 50 + Math.random() * (this.height * 0.34);
      }
    }

    // Ambient sakura petals during Sakura Breeze biome or when flying as Ren
    this.petalSpawnTimer -= dt;
    if (
      this.petalSpawnTimer <= 0 &&
      (this.biome === 'Sakura Breeze' || this.selectedCharacter === 'ren')
    ) {
      this.petalSpawnTimer = this.biome === 'Sakura Breeze' ? 0.14 : 0.24;
      this.particles.push({
        x: this.width + 16,
        y: Math.random() * this.height * 0.85,
        vx: -(speed * 0.55 + Math.random() * 60),
        vy: 30 + Math.random() * 45,
        size: 4 + Math.random() * 3.5,
        life: 6,
        maxLife: 6,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 4,
        kind: 'petal',
        color: Math.random() > 0.35 ? '#ffc4d9' : '#fff0f6',
        alpha: 0.9,
      });
    }

    // World scroll
    this.scrollX += speed * dt;
    if (this.state === 'PLAYING') {
      this.distance += (speed * dt) / PIXELS_PER_METER;
      const lvl = this.getCurrentLevel();
      if (!lvl.isEndless && !this.goalGate) {
        const remainingPx = (lvl.targetDistance - this.distance) * PIXELS_PER_METER;
        if (remainingPx <= this.width + 260) {
          this.goalGate = { x: this.player.x + Math.max(180, remainingPx), passed: false };
        }
      }
    }

    // Player physics
    if (this.state === 'TITLE_MENU' || this.state === 'LEVEL_COMPLETE') {
      this.updateTitleAutopilot(dt, speed);
    } else if (this.state === 'PLAYING') {
      this.updateActivePlayer(dt, charDef);
    } else if (this.state === 'GAME_OVER') {
      this.player.wingPhase += dt * 2.5;
      this.updateScarf(dt, speed);
    }

    // Move Goal Gate
    if (this.goalGate) {
      this.goalGate.x -= speed * dt;
      if (this.state === 'PLAYING' && !this.goalGate.passed && this.player.x >= this.goalGate.x) {
        this.completeLevel();
      }
    }

    // Update islands
    for (const isl of this.islands) {
      isl.x -= speed * dt;
      if (isl.isBobbing) {
        isl.y = isl.baseY + Math.sin(this.time * isl.bobFreq + isl.bobPhase) * isl.bobAmp;
      }
    }
    this.islands = this.islands.filter((isl) => isl.x + isl.width > -140);

    // Update stars
    for (const s of this.stars) {
      s.x -= speed * dt;
    }
    this.stars = this.stars.filter((s) => !s.collected && s.x > -60);

    // Update rings
    for (const r of this.rings) {
      r.x -= speed * dt;
    }
    this.rings = this.rings.filter((r) => r.x > -90);

    // Spawn upcoming colorful islands ahead
    this.spawnXCursor -= speed * dt;
    if (this.state !== 'LEVEL_COMPLETE') {
      this.ensureIslandsAhead();
    }

    // Update particles
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;
      if (p.kind === 'feather' || p.kind === 'petal') {
        p.vy += 28 * dt;
        p.vx += Math.sin(this.time * 5 + p.rotation) * 20 * dt;
      }
    }
    if (this.particles.length > 120) {
      this.particles.splice(0, this.particles.length - 120);
    }
    this.particles = this.particles.filter((p) => p.life > 0 && p.x > -80);

    // Update floating texts (frame-rate independent drag)
    const drag = Math.pow(0.024, dt);
    for (const ft of this.floatingTexts) {
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= drag;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);

    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Active play collisions & scoring
    if (this.state === 'PLAYING') {
      this.checkCollisions(dt);
    }

    // Throttled HUD state emission (~10Hz) to keep React ultra light during flight
    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.1;
      this.emitHud();
    }
  }

  private updateTitleAutopilot(dt: number, speed: number): void {
    // Gracefully steer toward safe sky gaps ahead on the title screen
    let targetY = this.height * 0.42 + Math.sin(this.time * 1.4) * 38;
    for (const isl of this.islands) {
      if (isl.x + isl.width > this.player.x && isl.x < this.player.x + 280) {
        const midIsland = isl.y + isl.height * 0.5;
        if (midIsland > this.height * 0.5) {
          targetY = Math.max(95, isl.y - 105);
        } else {
          targetY = Math.min(this.height - 135, isl.y + isl.height + 95);
        }
        break;
      }
    }
    const diff = targetY - this.player.y;
    this.player.vy += (diff * 4.5 - this.player.vy * 4.2) * dt;
    this.player.y += this.player.vy * dt;
    this.player.pitch = Math.max(-0.32, Math.min(0.32, this.player.vy * 0.0014));
    this.player.wingPhase += dt * (this.player.vy < -15 ? 11 : 6.2);
    this.player.squashY += (1 - this.player.squashY) * Math.min(1, dt * 10);
    this.updateBlink(dt);
    this.updateScarf(dt, speed);
  }

  private updateActivePlayer(dt: number, charDef: typeof CHARACTERS[CharacterId]): void {
    const p = this.player;
    const stats = charDef.stats;

    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (charDef.ability?.id === 'shield' && !p.shieldActive && p.shieldCooldown > 0) {
      p.shieldCooldown = Math.max(0, p.shieldCooldown - dt);
      if (p.shieldCooldown === 0) {
        p.shieldActive = true;
        this.sound.playRing();
        this.spawnBurst(p.x, p.y, ['#fde047', '#ffffff'], 12, 'spark');
        this.floatingTexts.push({
          x: p.x,
          y: p.y - 30,
          vy: -55,
          text: 'Shield Ready!',
          color: '#fde047',
          life: 0.9,
          maxLife: 0.9,
          scale: 1.02,
        });
      }
    }
    if (charDef.ability?.id === 'slowBreeze' && Math.random() < 0.18 * (dt * 60)) {
      this.particles.push({
        x: p.x - 14,
        y: p.y + (Math.random() - 0.5) * 32,
        vx: -140 - Math.random() * 60,
        vy: (Math.random() - 0.5) * 20,
        size: 10 + Math.random() * 8,
        life: 0.45,
        maxLife: 0.45,
        rotation: 0,
        vRot: 0,
        kind: 'wind',
        color: '#99f6e4',
        alpha: 0.5,
      });
    }
    if (p.expressionTimer > 0) {
      p.expressionTimer = Math.max(0, p.expressionTimer - dt);
      if (p.expressionTimer === 0) p.expression = 'normal';
    }

    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      p.vy *= Math.pow(0.08, dt);
      if (Math.random() < 0.55 * (dt * 60)) {
        this.particles.push({
          x: p.x - 18,
          y: p.y + (Math.random() - 0.5) * 26,
          vx: -260 - Math.random() * 140,
          vy: (Math.random() - 0.5) * 30,
          size: 4 + Math.random() * 3,
          life: 0.35,
          maxLife: 0.35,
          rotation: Math.random() * Math.PI,
          vRot: 5,
          kind: 'spark',
          color: Math.random() > 0.4 ? '#ffffff' : charDef.palette.wingTip,
          alpha: 0.9,
        });
      }
    } else {
      // Passive dash recharge
      p.dashCharge = Math.min(100, p.dashCharge + stats.dashRechargeRate * dt);

      if (this.isHoldingFlap) {
        p.vy -= stats.holdLift * dt;
      } else {
        p.vy += stats.gravity * dt;
      }
      p.vy = Math.max(stats.maxRiseSpeed, Math.min(stats.maxFallSpeed, p.vy));
    }

    p.y += p.vy * dt;

    // Sky ceiling & cloud floor danger bounds: going super high or super low costs a heart!
    const ceilingY = 30;
    const floorY = this.height - 34;
    if (p.y < ceilingY) {
      p.y = ceilingY;
      p.vy = 220;
      if (p.invulnTimer <= 0) {
        this.applyDamage(220, 'Too High!');
      } else {
        this.spawnBurst(p.x, ceilingY + 8, ['#ffffff', '#bae6fd'], 6, 'dust');
      }
    } else if (p.y > floorY) {
      p.y = floorY;
      p.vy = -275;
      this.spawnBurst(p.x, floorY + 12, ['#ffffff', '#e0f2fe'], 8, 'dust');
      if (p.invulnTimer <= 0) {
        this.applyDamage(-275, 'Too Low!');
      }
    }

    // Dynamic wing flap cadence & pitch tilt
    const targetWingVel = this.isHoldingFlap || p.vy < -30 ? 15.5 : 5.4;
    p.wingVel += (targetWingVel - p.wingVel) * Math.min(1, dt * 8);
    p.wingPhase += p.wingVel * dt;

    const targetPitch = Math.max(-0.38, Math.min(0.42, p.vy * 0.00125));
    p.pitch += (targetPitch - p.pitch) * Math.min(1, dt * 11);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 10);

    // Subtle trail wind line
    if (Math.random() < (p.dashTimer > 0 ? 0.42 : 0.12) * (dt * 60)) {
      this.particles.push({
        x: p.x - 22,
        y: p.y + (Math.random() - 0.5) * 18,
        vx: -210 - Math.random() * 90,
        vy: (Math.random() - 0.5) * 12,
        size: p.dashTimer > 0 ? 22 : 12,
        life: 0.28,
        maxLife: 0.28,
        rotation: 0,
        vRot: 0,
        kind: 'wind',
        color: p.dashTimer > 0 ? '#ffffff' : charDef.palette.trailGlow,
        alpha: 0.75,
      });
    }

    this.updateBlink(dt);
    this.updateScarf(dt, this.getFlightSpeed());
  }

  private updateBlink(dt: number): void {
    this.player.blinkTimer -= dt;
    if (this.player.blinkTimer <= 0) {
      this.player.blinkTimer = 2.6 + Math.random() * 2.8;
    }
  }

  private updateScarf(dt: number, speed: number): void {
    const scarf = this.player.scarf;
    if (scarf.length === 0) return;

    scarf[0].x = this.player.x + 2;
    scarf[0].y = this.player.y - 3;

    const segLen = 9.5;
    for (let i = 1; i < scarf.length; i++) {
      const prev = scarf[i - 1];
      const curr = scarf[i];
      curr.x -= speed * 0.22 * dt;
      curr.y += Math.sin(this.time * 13 - i * 0.9) * 52 * dt;

      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const dist = Math.hypot(dx, dy) || 1;
      curr.x = prev.x + (dx / dist) * segLen;
      curr.y = prev.y + (dy / dist) * segLen;
    }
  }

  private ensureIslandsAhead(): void {
    const horizon = this.width + 420;
    const lvl = this.getCurrentLevel();
    while (this.spawnXCursor < horizon) {
      // Keep the final stretch before the Goal Gate clear and celebratory!
      if (this.state === 'PLAYING' && !lvl.isEndless) {
        const remainingPx = (lvl.targetDistance - this.distance) * PIXELS_PER_METER;
        const gateX = this.player.x + remainingPx;
        if (this.goalGate && this.spawnXCursor > this.goalGate.x - 360) break;
        if (!this.goalGate && this.spawnXCursor > gateX - 360) break;
      }
      this.spawnIslandFormation();
    }
  }

  private spawnIslandFormation(): void {
    const h = this.height;
    const isTitle = this.state === 'TITLE_MENU';
    const lvl = this.getCurrentLevel();
    const diff = isTitle
      ? 0.08
      : lvl.isEndless
        ? Math.min(1, this.distance / 1100)
        : Math.min(1, this.distance / Math.max(1, lvl.targetDistance));

    const spacing =
      lvl.spacingMin +
      Math.random() * (lvl.spacingMax - lvl.spacingMin) -
      (lvl.isEndless ? diff * 55 : diff * 20);
    const x = this.spawnXCursor;

    const roll = Math.random();
    const minLaneY = 115;
    const maxLaneY = h - 135;

    // Gentle lane continuity so player always has a fair, joyful path
    let laneCenterY = this.lastLaneCenterY + (Math.random() - 0.5) * 190;
    laneCenterY = Math.max(minLaneY, Math.min(maxLaneY, laneCenterY));
    this.lastLaneCenterY = laneCenterY;

    const gapHalf = Math.max(
      90,
      (isTitle ? 128 : lvl.gapHalf) - (lvl.isEndless ? diff * 22 : diff * 8)
    );

    if (roll < lvl.canyonChance && h >= 520 && !isTitle) {
      // Twin canyon pair (top floating cliff + bottom meadow island)
      const topBottom = Math.max(90, laneCenterY - gapHalf);
      const topH = 85 + Math.random() * 65;
      const topW = 155 + Math.random() * 65;
      this.islands.push(
        this.makeIsland(x, topBottom - topH, topW, topH, this.pickTheme(), false, false)
      );

      const botTop = Math.min(h - 90, laneCenterY + gapHalf);
      const botH = 100 + Math.random() * 75;
      const botW = 175 + Math.random() * 75;
      this.islands.push(
        this.makeIsland(
          x + (Math.random() - 0.5) * 40,
          botTop,
          botW,
          botH,
          this.pickTheme(),
          false,
          Math.random() < 0.55
        )
      );

      // Inviting Breeze Hoop right inside the scenic canyon!
      if (Math.random() < 0.68) {
        this.rings.push({
          id: this.nextId++,
          x: x + topW * 0.5,
          y: (topBottom + botTop) * 0.5,
          radiusX: 16,
          radiusY: 46,
          passed: false,
          missed: false,
          phase: Math.random() * Math.PI * 2,
          color: RING_COLORS[Math.floor(Math.random() * RING_COLORS.length)],
        });
      } else {
        this.spawnStarArc(x - 10, (topBottom + botTop) * 0.5, 3, 44, 0);
      }

      this.spawnXCursor += Math.max(topW, botW) + spacing * 0.85;
      return;
    }

    // Single lush floating island placed either high or low around the safe lane
    const placeHigh = laneCenterY > h * 0.5;
    const width = 165 + Math.random() * 115;
    const rockHeight = 90 + Math.random() * 75;
    const y = placeHigh
      ? Math.max(58, Math.min(laneCenterY - gapHalf - rockHeight, h * 0.34))
      : Math.min(h - 115, Math.max(laneCenterY + gapHalf * 0.82, h * 0.52));

    const canBob =
      !isTitle &&
      width < 215 &&
      (lvl.isEndless ? diff > 0.18 && Math.random() < 0.28 + diff * 0.18 : Math.random() < lvl.bobChance);
    const theme = this.pickTheme();
    const hasWaterfall = !canBob && Math.random() < 0.58;

    const island = this.makeIsland(x, y, width, rockHeight, theme, canBob, hasWaterfall);
    this.islands.push(island);

    // Place a friendly curved star arc guiding the player around the island
    if (!isTitle) {
      const arcY = placeHigh
        ? Math.min(h - 115, y + rockHeight + 82)
        : Math.max(92, y - 92);
      const count = 3 + (Math.random() < 0.5 ? 1 : 0);
      this.spawnStarArc(x + 25, arcY, count, 48, placeHigh ? 22 : -22);

      // Occasional floating Breeze Hoop before next island
      if (Math.random() < lvl.ringChance) {
        this.rings.push({
          id: this.nextId++,
          x: x + width + spacing * 0.45,
          y: Math.max(115, Math.min(h - 125, arcY + (Math.random() - 0.5) * 60)),
          radiusX: 16,
          radiusY: 44,
          passed: false,
          missed: false,
          phase: Math.random() * Math.PI * 2,
          color: RING_COLORS[Math.floor(Math.random() * RING_COLORS.length)],
        });
      }
    }

    this.spawnXCursor += width + spacing;
  }

  private pickTheme(): IslandTheme {
    const lvl = this.getCurrentLevel();
    if (!lvl.isEndless) {
      if (Math.random() < 0.65) return lvl.primaryTheme;
      return lvl.secondaryThemes[Math.floor(Math.random() * lvl.secondaryThemes.length)];
    }
    if (this.biome === 'Sakura Breeze' && Math.random() < 0.45) return 'sakura';
    if (this.biome === 'Starlight Cloudsea' && Math.random() < 0.45) return 'crystal';
    if (this.biome === 'Golden Hour' && Math.random() < 0.4) return 'temple';
    return lvl.secondaryThemes[Math.floor(Math.random() * lvl.secondaryThemes.length)];
  }

  private makeIsland(
    x: number,
    y: number,
    width: number,
    height: number,
    theme: IslandTheme,
    isBobbing: boolean,
    hasWaterfall: boolean
  ): Island {
    const topProfile: number[] = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const arch = -Math.sin(t * Math.PI) * (5 + Math.random() * 8);
      topProfile.push(arch);
    }

    const bottomProfile: number[] = [];
    const bottomSegs = 6;
    for (let i = 0; i <= bottomSegs; i++) {
      const t = i / bottomSegs;
      const bell = Math.sin(t * Math.PI);
      const jag = 0.72 + Math.random() * 0.34;
      bottomProfile.push(Math.max(0.18, bell * jag));
    }

    const decor: IslandDecor[] = [];
    const slots = Math.max(2, Math.min(4, Math.floor(width / 62)));
    for (let i = 0; i < slots; i++) {
      const relX = (i + 0.5) / slots + (Math.random() - 0.5) * 0.08;
      let type: IslandDecor['type'] = 'pine';
      if (theme === 'emerald') {
        const opts: IslandDecor['type'][] = ['pine', 'oak', 'windmill', 'cottage'];
        type = opts[Math.floor(Math.random() * (i === 1 ? 4 : 2))];
      } else if (theme === 'sakura') {
        const opts: IslandDecor['type'][] = ['sakura', 'torii', 'lantern'];
        type = i === 1 && Math.random() < 0.75 ? 'torii' : opts[Math.random() < 0.7 ? 0 : 2];
      } else if (theme === 'crystal') {
        type = Math.random() < 0.78 ? 'crystal' : 'lantern';
      } else if (theme === 'temple') {
        type = i === 1 ? 'arch' : Math.random() < 0.55 ? 'banner' : 'lantern';
      } else {
        type = i === 1 && Math.random() < 0.45 ? 'banner' : 'citrus';
      }
      decor.push({
        type,
        relX: Math.max(0.14, Math.min(0.86, relX)),
        scale: 0.8 + Math.random() * 0.34,
        variant: Math.floor(Math.random() * 10),
      });
    }

    const shards: IslandShard[] = [];
    const shardCount = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < shardCount; i++) {
      shards.push({
        offsetX: (Math.random() - 0.5) * width * 0.72,
        offsetY: 16 + Math.random() * 38,
        size: 6 + Math.random() * 8,
        phase: Math.random() * Math.PI * 2,
      });
    }

    return {
      id: this.nextId++,
      x,
      y,
      baseY: y,
      width,
      height,
      theme,
      isBobbing,
      bobAmp: isBobbing ? 16 + Math.random() * 16 : 0,
      bobFreq: 1.5 + Math.random() * 0.8,
      bobPhase: Math.random() * Math.PI * 2,
      hasWaterfall,
      waterfallRelX: 0.28 + Math.random() * 0.44,
      waterfallWidth: 14 + Math.random() * 12,
      topProfile,
      bottomProfile,
      decor,
      shards,
      nearMissAwarded: false,
      passed: false,
    };
  }

  private spawnStarArc(
    startX: number,
    baseY: number,
    count: number,
    gapX: number,
    curve: number
  ): void {
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0.5;
      const offsetY = Math.sin(t * Math.PI) * curve;
      this.stars.push({
        id: this.nextId++,
        x: startX + i * gapX,
        y: Math.max(66, Math.min(this.height - 96, baseY + offsetY)),
        collected: false,
        phase: i * 0.55 + Math.random(),
        radius: 13.5,
      });
    }
  }

  private checkCollisions(dt: number): void {
    const p = this.player;
    // Forgiving inner character hitbox (~60% of visual size)
    const hitR = 14;
    const nearMissR = 38;

    // 1. Stars (frame-rate independent Star Magnet pull)
    const magnetRadius = CHARACTERS[this.selectedCharacter].stats.starMagnetRadius ?? 0;
    for (const s of this.stars) {
      if (s.collected) continue;
      let dist = Math.hypot(p.x - s.x, p.y - s.y);
      if (magnetRadius > 0 && dist < magnetRadius && dist > 1) {
        const pull = Math.min(dist, (1 - dist / magnetRadius) * 450 * dt);
        s.x += ((p.x - s.x) / dist) * pull;
        s.y += ((p.y - s.y) / dist) * pull;
        dist = Math.hypot(p.x - s.x, p.y - s.y);
      }
      if (dist < hitR + s.radius + 10) {
        s.collected = true;
        this.starPickupCount += 1;
        const hasStarBonus =
          CHARACTERS[this.selectedCharacter].ability?.id === 'doubleStars';
        const bonusStar = hasStarBonus && this.starPickupCount % 4 === 0 ? 1 : 0;
        this.starsCollected += 1 + bonusStar;
        this.comboTimer = 2.6;
        const pts = (10 + Math.min(20, this.combo * 2)) + (bonusStar ? 10 : 0);
        this.bonusScore += pts;
        this.combo += 1;
        p.dashCharge = Math.min(100, p.dashCharge + 10);
        p.expression = 'happy';
        p.expressionTimer = 0.38;

        this.sound.playStar(this.combo - 1);
        this.spawnBurst(s.x, s.y, ['#ffe047', '#fff8d6', '#fbbf24'], bonusStar ? 11 : 7, 'spark');
        this.floatingTexts.push({
          x: s.x,
          y: s.y - 10,
          vy: -55,
          text: bonusStar ? `+1★ Bonus! +${pts}` : `+${pts}`,
          color: bonusStar ? '#fde047' : '#ffe066',
          life: 0.72,
          maxLife: 0.72,
          scale: bonusStar ? 1.04 : 0.9,
        });
      }
    }

    // 2. Sky Rings (Breeze Hoops)
    for (const r of this.rings) {
      if (r.passed) continue;
      const dx = Math.abs(p.x - r.x);
      const dy = Math.abs(p.y - r.y);
      if (dx < 26 && dy < r.radiusY + 6) {
        r.passed = true;
        this.ringsPassed += 1;
        this.bonusScore += 50;
        p.dashCharge = Math.min(100, p.dashCharge + 35);
        p.expression = 'happy';
        p.expressionTimer = 0.65;
        this.sound.playRing();
        this.spawnBurst(r.x, r.y, [r.color, '#ffffff', '#ffe066'], 14, 'spark');
        this.particles.push({
          x: r.x,
          y: r.y,
          vx: -30,
          vy: 0,
          size: 20,
          life: 0.42,
          maxLife: 0.42,
          rotation: 0,
          vRot: 0,
          kind: 'ring',
          color: r.color,
          alpha: 0.95,
        });
        this.floatingTexts.push({
          x: r.x,
          y: r.y - 26,
          vy: -65,
          text: 'Breeze! +50',
          color: '#ffffff',
          life: 0.95,
          maxLife: 0.95,
          scale: 1.08,
        });
      }
    }

    // 3. Floating Islands (forgiving rock body bounds, never punish grazing tree leaves/waterfalls!)
    for (const isl of this.islands) {
      const rx1 = isl.x + 12;
      const rx2 = isl.x + isl.width - 12;
      const ry1 = isl.y + 8;
      // Taper collision bottom smoothly like the floating rock cone
      const relX = Math.max(0, Math.min(1, (p.x - isl.x) / Math.max(1, isl.width)));
      const localDepth = Math.max(0.28, Math.sin(relX * Math.PI) * 0.86);
      const ry2 = isl.y + 12 + isl.height * localDepth;

      const closestX = Math.max(rx1, Math.min(p.x, rx2));
      const closestY = Math.max(ry1, Math.min(p.y, ry2));
      const dist = Math.hypot(p.x - closestX, p.y - closestY);

      if (dist < hitR) {
        if (p.dashTimer > 0) {
          // Dashing safely skims right through with sparkle bounce!
          if (!isl.nearMissAwarded) {
            isl.nearMissAwarded = true;
            this.bonusScore += 20;
            this.spawnBurst(p.x + 12, p.y, ['#ffffff', '#ffe066'], 8, 'spark');
          }
        } else if (p.invulnTimer <= 0) {
          this.handlePlayerHit(isl);
        }
      } else if (!isl.nearMissAwarded && dist < nearMissR && p.x > isl.x + isl.width * 0.35) {
        isl.nearMissAwarded = true;
        this.nearMisses += 1;
        this.bonusScore += 15;
        p.dashCharge = Math.min(100, p.dashCharge + 15);
        this.sound.playNearMiss();
        this.floatingTexts.push({
          x: p.x + 10,
          y: p.y - 28,
          vy: -50,
          text: 'Close! +15',
          color: '#a5f3fc',
          life: 0.78,
          maxLife: 0.78,
          scale: 0.92,
        });
      }
    }
  }

  private handlePlayerHit(isl: Island): void {
    const islCenterY = isl.y + isl.height * 0.45;
    const bounceVy = this.player.y < islCenterY ? -255 : 220;
    this.applyDamage(bounceVy);
  }

  private applyDamage(bounceVy: number, reasonLabel?: string): void {
    if (this.state !== 'PLAYING') return;
    const p = this.player;
    const charDef = CHARACTERS[this.selectedCharacter];
    // Zephyr's Shield Aura absorbs 1 hit and recharges every 20 seconds
    if (p.shieldActive) {
      p.shieldActive = false;
      p.shieldCooldown = 20;
      p.invulnTimer = 1.5;
      p.expression = 'happy';
      p.expressionTimer = 0.6;
      p.vy = bounceVy;
      this.sound.playRing();
      this.addShake(0.18, 6);
      this.spawnBurst(p.x, p.y, ['#fde047', '#ffffff', '#93c5fd'], 18, 'spark');
      this.floatingTexts.push({
        x: p.x,
        y: Math.max(46, p.y - 28),
        vy: bounceVy > 0 ? 50 : -58,
        text: 'Shield!',
        color: '#fde047',
        life: 0.95,
        maxLife: 0.95,
        scale: 1.12,
      });
      this.emitHud();
      return;
    }
    p.hearts -= 1;
    p.invulnTimer = 1.6;
    p.expression = 'hurt';
    p.expressionTimer = 0.85;
    p.squashY = 0.78;
    this.combo = 0;

    // Bounce cleanly away from the hazard so the player never gets trapped
    p.vy = bounceVy;

    this.sound.playHit();
    this.addShake(0.28, 9);
    this.spawnBurst(p.x, p.y, charDef.palette.featherColors, 16, 'feather');

    if (p.hearts <= 0) {
      this.endGame();
    } else {
      this.floatingTexts.push({
        x: p.x,
        y: Math.max(48, Math.min(this.height - 62, p.y - 24)),
        vy: bounceVy > 0 ? 48 : -58,
        text: reasonLabel ? `${reasonLabel} (${p.hearts} Left)` : `${p.hearts} Left`,
        color: '#fda4af',
        life: 0.9,
        maxLife: 0.9,
        scale: 1,
      });
    }
    this.emitHud();
  }

  private completeLevel(): void {
    const lvl = this.getCurrentLevel();
    if (this.goalGate) this.goalGate.passed = true;
    this.state = 'LEVEL_COMPLETE';
    this.isHoldingFlap = false;
    this.distance = lvl.targetDistance;
    this.bonusScore += 150 + this.player.hearts * 50;
    this.player.expression = 'happy';
    this.player.expressionTimer = 2.5;

    // 1 star for clearing, 2 for twoStarGoal, 3 for starGoal
    let stars = 1;
    if (this.starsCollected >= lvl.twoStarGoal) stars = 2;
    if (this.starsCollected >= lvl.starGoal) stars = 3;
    this.earnedStars = stars;

    const prevBestStars = this.progress.levelStars[lvl.id] || 0;
    if (stars > prevBestStars) {
      this.progress.levelStars[lvl.id] = stars;
    }
    if (lvl.index >= this.progress.unlockedLevelIndex && lvl.index < CAMPAIGN_LEVELS.length) {
      this.progress.unlockedLevelIndex = lvl.index + 1;
    }

    const finalScore = this.getCurrentScore();
    if (finalScore > this.progress.bestScore) {
      this.progress.bestScore = finalScore;
      this.newRecord = true;
    }
    if (Math.floor(this.distance) > this.progress.bestDistance) {
      this.progress.bestDistance = Math.floor(this.distance);
    }
    this.progress.totalStars += this.starsCollected;
    // Every cleared level rewards a bonus Free Spin!
    this.progress.freeSpins += 1;
    saveProgress(this.progress);

    this.sound.playVictory();
    this.spawnBurst(this.player.x, this.player.y, ['#ffe047', '#ffffff', '#f472b6', '#38bdf8'], 28, 'spark');
    this.spawnBurst(this.player.x, this.player.y, ['#ffd4e3', '#bae6fd', '#fde68a'], 18, 'petal');
    this.emitHud();
  }

  private endGame(): void {
    this.state = 'GAME_OVER';
    this.isHoldingFlap = false;
    this.sound.playGameOver();

    const finalScore = this.getCurrentScore();
    const finalDist = Math.floor(this.distance);

    if (finalScore > this.progress.bestScore) {
      this.progress.bestScore = finalScore;
      this.newRecord = true;
    }
    if (finalDist > this.progress.bestDistance) {
      this.progress.bestDistance = finalDist;
      this.newRecord = true;
    }
    this.progress.totalStars += this.starsCollected;
    saveProgress(this.progress);
    this.emitHud();
  }

  private addShake(duration: number, magnitude: number): void {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeMag = Math.max(this.shakeMag, magnitude);
  }

  private spawnBurst(
    x: number,
    y: number,
    colors: string[],
    count: number,
    kind: Particle['kind']
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd - 40,
        vy: Math.sin(ang) * spd,
        size: kind === 'spark' ? 5 + Math.random() * 4 : 4.5 + Math.random() * 3.5,
        life: 0.45 + Math.random() * 0.4,
        maxLife: 0.85,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 9,
        kind,
        color: colors[i % colors.length],
        alpha: 0.96,
      });
    }
  }

  private draw(): void {
    let sx = 0;
    let sy = 0;
    if (this.shakeTimer > 0) {
      sx = (Math.random() - 0.5) * 2 * this.shakeMag * (this.shakeTimer / 0.28);
      sy = (Math.random() - 0.5) * 2 * this.shakeMag * (this.shakeTimer / 0.28);
    }

    const lvl = this.getCurrentLevel();
    const currentBiome = this.renderer.render(
      this.ctx,
      this.width,
      this.height,
      this.time,
      this.distance,
      this.scrollX,
      this.player,
      CHARACTERS[this.selectedCharacter],
      this.islands,
      this.stars,
      this.rings,
      this.particles,
      this.floatingTexts,
      this.clouds,
      this.birds,
      sx,
      sy,
      lvl.isEndless ? undefined : lvl.biome,
      this.goalGate
    );
    this.biome = currentBiome;
  }

  private emitHud(): void {
    const lvl = this.getCurrentLevel();
    this.onHudUpdate({
      state: this.state,
      score: this.getCurrentScore(),
      distance: Math.floor(this.distance),
      stars: this.starsCollected,
      combo: this.combo,
      hearts: this.player.hearts,
      maxHearts: this.player.maxHearts,
      dashCharge: Math.round(this.player.dashCharge),
      isDashing: this.player.dashTimer > 0,
      biome: this.biome,
      bestScore: this.progress.bestScore,
      bestDistance: this.progress.bestDistance,
      totalStars: this.progress.totalStars,
      selectedCharacter: this.selectedCharacter,
      unlockedCharacters: [...this.progress.unlockedCharacters],
      freeSpins: this.progress.freeSpins,
      wheelShards: this.progress.wheelShards,
      wheelPity: this.progress.wheelPity,
      wheelLuckBoost: this.progress.wheelLuckBoost,
      wheelCooldownUntil: this.progress.wheelCooldownUntil,
      selectedLevel: this.selectedLevel,
      unlockedLevelIndex: this.progress.unlockedLevelIndex,
      levelStars: { ...this.progress.levelStars },
      targetDistance: lvl.targetDistance,
      starGoal: lvl.starGoal,
      twoStarGoal: lvl.twoStarGoal,
      earnedStars: this.earnedStars,
      newRecord: this.newRecord,
      muted: this.sound.isMuted(),
      ringsPassed: this.ringsPassed,
      nearMisses: this.nearMisses,
      shieldActive: this.player.shieldActive,
      shieldCooldown: Math.ceil(this.player.shieldCooldown),
    });
  }
}

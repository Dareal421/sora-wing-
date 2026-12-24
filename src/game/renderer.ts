import { HERO_SKY_BACKDROP_URL } from './characters';
import {
  BiomeName,
  CharacterDef,
  CloudPuff,
  DistantBird,
  FloatingText,
  GoalGate,
  Island,
  IslandDecor,
  IslandTheme,
  Particle,
  PlayerState,
  SkyRing,
  SkyStar,
} from './types';

interface Rgb {
  r: number;
  g: number;
  b: number;
}

interface BiomePalette {
  name: BiomeName;
  skyTop: Rgb;
  skyMid: Rgb;
  skyHorizon: Rgb;
  cloudLight: Rgb;
  cloudShade: Rgb;
  sunColor: Rgb;
  rayAlpha: number;
  nightAlpha: number;
  backdropAlpha: number;
}

const BIOMES: BiomePalette[] = [
  {
    name: 'Azure Morning',
    skyTop: { r: 22, g: 118, b: 204 },
    skyMid: { r: 86, g: 184, b: 245 },
    skyHorizon: { r: 224, g: 246, b: 255 },
    cloudLight: { r: 255, g: 255, b: 255 },
    cloudShade: { r: 176, g: 214, b: 240 },
    sunColor: { r: 255, g: 248, b: 209 },
    rayAlpha: 0.16,
    nightAlpha: 0,
    backdropAlpha: 0.28,
  },
  {
    name: 'Sakura Breeze',
    skyTop: { r: 96, g: 122, b: 206 },
    skyMid: { r: 222, g: 162, b: 204 },
    skyHorizon: { r: 255, g: 226, b: 210 },
    cloudLight: { r: 255, g: 246, b: 248 },
    cloudShade: { r: 217, g: 174, b: 202 },
    sunColor: { r: 255, g: 235, b: 214 },
    rayAlpha: 0.14,
    nightAlpha: 0,
    backdropAlpha: 0.12,
  },
  {
    name: 'Golden Hour',
    skyTop: { r: 44, g: 76, b: 148 },
    skyMid: { r: 217, g: 126, b: 108 },
    skyHorizon: { r: 255, g: 214, b: 132 },
    cloudLight: { r: 255, g: 242, b: 212 },
    cloudShade: { r: 176, g: 112, b: 132 },
    sunColor: { r: 255, g: 218, b: 120 },
    rayAlpha: 0.22,
    nightAlpha: 0.15,
    backdropAlpha: 0.08,
  },
  {
    name: 'Starlight Cloudsea',
    skyTop: { r: 18, g: 31, b: 74 },
    skyMid: { r: 46, g: 64, b: 128 },
    skyHorizon: { r: 118, g: 120, b: 186 },
    cloudLight: { r: 212, g: 218, b: 248 },
    cloudShade: { r: 82, g: 94, b: 148 },
    sunColor: { r: 245, g: 248, b: 255 },
    rayAlpha: 0.05,
    nightAlpha: 1,
    backdropAlpha: 0.05,
  },
];

interface ThemeColors {
  grassTop: string;
  grassMid: string;
  grassEdge: string;
  rockLight: string;
  rockMid: string;
  rockDark: string;
  outline: string;
  water: string;
  waterFoam: string;
  accent: string;
}

const ISLAND_PALETTES: Record<IslandTheme, ThemeColors> = {
  emerald: {
    grassTop: '#7be05b',
    grassMid: '#46b84e',
    grassEdge: '#278244',
    rockLight: '#c48f65',
    rockMid: '#966547',
    rockDark: '#5e3d35',
    outline: '#362629',
    water: '#53d0ff',
    waterFoam: '#e8fbff',
    accent: '#ef4444',
  },
  sakura: {
    grassTop: '#90df8b',
    grassMid: '#59be6f',
    grassEdge: '#35855c',
    rockLight: '#d1a3a8',
    rockMid: '#9e7080',
    rockDark: '#634457',
    outline: '#3d2536',
    water: '#7ad8ff',
    waterFoam: '#fff2f7',
    accent: '#ff8fb8',
  },
  crystal: {
    grassTop: '#6ce8d6',
    grassMid: '#31b8b8',
    grassEdge: '#1e7f91',
    rockLight: '#9197d1',
    rockMid: '#6368a3',
    rockDark: '#3f4273',
    outline: '#24254a',
    water: '#8bf2ff',
    waterFoam: '#efffff',
    accent: '#c084fc',
  },
  temple: {
    grassTop: '#c4e065',
    grassMid: '#86ba4c',
    grassEdge: '#548738',
    rockLight: '#e3be8a',
    rockMid: '#b88b5d',
    rockDark: '#7a563d',
    outline: '#3d2b22',
    water: '#63d8ff',
    waterFoam: '#fffbe6',
    accent: '#f59e0b',
  },
  citrus: {
    grassTop: '#a3e657',
    grassMid: '#5ec443',
    grassEdge: '#2f8a3c',
    rockLight: '#e39671',
    rockMid: '#ba6c50',
    rockDark: '#78413a',
    outline: '#3b2124',
    water: '#4cd3f2',
    waterFoam: '#e8fcff',
    accent: '#fb923c',
  },
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return {
    r: Math.round(lerp(a.r, b.r, t)),
    g: Math.round(lerp(a.g, b.g, t)),
    b: Math.round(lerp(a.b, b.b, t)),
  };
}

function rgbCss(c: Rgb, alpha = 1): string {
  return alpha >= 1
    ? `rgb(${c.r}, ${c.g}, ${c.b})`
    : `rgba(${c.r}, ${c.g}, ${c.b}, ${alpha.toFixed(3)})`;
}

export function getBiomeState(
  distance: number,
  fixedBiome?: BiomeName
): {
  name: BiomeName;
  skyTop: Rgb;
  skyMid: Rgb;
  skyHorizon: Rgb;
  cloudLight: Rgb;
  cloudShade: Rgb;
  sunColor: Rgb;
  rayAlpha: number;
  nightAlpha: number;
  backdropAlpha: number;
} {
  if (fixedBiome) {
    const found = BIOMES.find((b) => b.name === fixedBiome) ?? BIOMES[0];
    return {
      name: found.name,
      skyTop: found.skyTop,
      skyMid: found.skyMid,
      skyHorizon: found.skyHorizon,
      cloudLight: found.cloudLight,
      cloudShade: found.cloudShade,
      sunColor: found.sunColor,
      rayAlpha: found.rayAlpha,
      nightAlpha: found.nightAlpha,
      backdropAlpha: found.backdropAlpha,
    };
  }

  // Each biome lasts ~380m with smooth transition over last 120m
  const cycleLength = 380 * BIOMES.length;
  const wrapped = ((distance % cycleLength) + cycleLength) % cycleLength;
  const idx = Math.floor(wrapped / 380);
  const nextIdx = (idx + 1) % BIOMES.length;
  const local = wrapped - idx * 380;
  const blendStart = 260;
  const rawT = local > blendStart ? (local - blendStart) / (380 - blendStart) : 0;
  const t = rawT * rawT * (3 - 2 * rawT); // smoothstep

  const a = BIOMES[idx];
  const b = BIOMES[nextIdx];
  return {
    name: rawT > 0.5 ? b.name : a.name,
    skyTop: lerpRgb(a.skyTop, b.skyTop, t),
    skyMid: lerpRgb(a.skyMid, b.skyMid, t),
    skyHorizon: lerpRgb(a.skyHorizon, b.skyHorizon, t),
    cloudLight: lerpRgb(a.cloudLight, b.cloudLight, t),
    cloudShade: lerpRgb(a.cloudShade, b.cloudShade, t),
    sunColor: lerpRgb(a.sunColor, b.sunColor, t),
    rayAlpha: lerp(a.rayAlpha, b.rayAlpha, t),
    nightAlpha: lerp(a.nightAlpha, b.nightAlpha, t),
    backdropAlpha: lerp(a.backdropAlpha, b.backdropAlpha, t),
  };
}

interface BgStar {
  x: number;
  y: number;
  size: number;
  phase: number;
}

export class GameRenderer {
  private backdropImg: HTMLImageElement | null = null;
  private backdropLoaded = false;
  private bgStars: BgStar[] = [];

  constructor() {
    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.onload = () => {
        this.backdropLoaded = true;
      };
      img.onerror = () => {
        this.backdropLoaded = false;
      };
      img.src = HERO_SKY_BACKDROP_URL;
      this.backdropImg = img;
    }

    // Seed gentle background stars for twilight biome
    for (let i = 0; i < 65; i++) {
      this.bgStars.push({
        x: Math.random(),
        y: Math.random() * 0.72,
        size: 1 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
    distance: number,
    scrollX: number,
    player: PlayerState,
    character: CharacterDef,
    islands: Island[],
    stars: SkyStar[],
    rings: SkyRing[],
    particles: Particle[],
    floatingTexts: FloatingText[],
    clouds: CloudPuff[],
    birds: DistantBird[],
    shakeX: number,
    shakeY: number,
    fixedBiome?: BiomeName,
    goalGate: GoalGate | null = null
  ): BiomeName {
    const biome = getBiomeState(distance, fixedBiome);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, rgbCss(biome.skyTop));
    skyGrad.addColorStop(0.56, rgbCss(biome.skyMid));
    skyGrad.addColorStop(1, rgbCss(biome.skyHorizon));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-20, -20, w + 40, h + 40);

    // 2. Soft painted distant anime sky backdrop (subtle crossfade)
    if (this.backdropLoaded && this.backdropImg && biome.backdropAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = biome.backdropAlpha;
      const imgAspect = this.backdropImg.width / Math.max(1, this.backdropImg.height);
      const drawH = h * 1.05;
      const drawW = Math.max(w * 1.1, drawH * imgAspect);
      const pan = ((scrollX * 0.04) % drawW + drawW) % drawW;
      ctx.drawImage(this.backdropImg, -pan, -h * 0.02, drawW, drawH);
      ctx.drawImage(this.backdropImg, drawW - pan - 1, -h * 0.02, drawW, drawH);
      ctx.restore();
    }

    // 3. Twilight stars & pastel aurora
    if (biome.nightAlpha > 0.02) {
      this.drawNightSky(ctx, w, h, time, biome.nightAlpha);
    }

    // 4. Sun or Crescent Moon + diagonal volumetric shafts
    this.drawCelestialBody(ctx, w, h, time, biome);

    // 5. Far clouds (layer 0) & distant soaring birds
    for (const c of clouds) {
      if (c.layer === 0) {
        this.drawCloud(ctx, c, biome.cloudLight, biome.cloudShade);
      }
    }
    this.drawBirds(ctx, birds, time, biome.nightAlpha);

    // 6. Mid clouds (layer 1)
    for (const c of clouds) {
      if (c.layer === 1) {
        this.drawCloud(ctx, c, biome.cloudLight, biome.cloudShade);
      }
    }

    // 7. Distant cloud sea deck at very bottom for grounding & softness
    this.drawCloudSeaFloor(ctx, w, h, scrollX, biome.cloudLight, biome.cloudShade);

    // 8. Back halves of Sky Rings (so player flies smoothly through them)
    for (const ring of rings) {
      this.drawSkyRingHalf(ctx, ring, time, 'back');
    }

    // 8b. Back half of golden Finish Goal Gate
    if (goalGate) {
      this.drawGoalGate(ctx, goalGate, h, time, 'back');
    }

    // 9. Colorful Floating Islands
    for (const isl of islands) {
      this.drawIsland(ctx, isl, time, biome.nightAlpha);
    }

    // 10. Collectibles: Sky Stars
    for (const star of stars) {
      if (!star.collected) {
        this.drawSkyStar(ctx, star, time);
      }
    }

    // 11. Background particles (wind streaks, trail sparkles, dust)
    for (const p of particles) {
      if (p.kind === 'wind' || p.kind === 'dust' || p.kind === 'ring') {
        this.drawParticle(ctx, p);
      }
    }

    // 12. Playable Anime Winged Character
    this.drawPlayer(ctx, player, character, time);

    // 13. Front halves of Sky Rings
    for (const ring of rings) {
      this.drawSkyRingHalf(ctx, ring, time, 'front');
    }

    // 13b. Front banner pillar of golden Finish Goal Gate
    if (goalGate) {
      this.drawGoalGate(ctx, goalGate, h, time, 'front');
    }

    // 14. Foreground particles (feathers, sakura petals, sparks)
    for (const p of particles) {
      if (p.kind !== 'wind' && p.kind !== 'dust' && p.kind !== 'ring') {
        this.drawParticle(ctx, p);
      }
    }

    // 15. Foreground translucent mist clouds (layer 2)
    for (const c of clouds) {
      if (c.layer === 2) {
        this.drawCloud(ctx, c, biome.cloudLight, biome.cloudShade);
      }
    }

    // 16. Floating bonus score texts
    this.drawFloatingTexts(ctx, floatingTexts);

    // 17. Subtle wind speed lines at screen edges when dashing
    if (player.dashTimer > 0) {
      this.drawDashLines(ctx, w, h, time, character.palette.trailGlow);
    }

    ctx.restore();
    return biome.name;
  }

  private drawNightSky(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
    alpha: number
  ): void {
    ctx.save();
    // Soft pastel aurora ribbon
    ctx.globalAlpha = alpha * 0.22;
    const auroraGrad = ctx.createLinearGradient(0, h * 0.08, w, h * 0.42);
    auroraGrad.addColorStop(0, 'rgba(110, 231, 183, 0)');
    auroraGrad.addColorStop(0.32, 'rgba(110, 231, 183, 0.85)');
    auroraGrad.addColorStop(0.65, 'rgba(167, 139, 250, 0.75)');
    auroraGrad.addColorStop(1, 'rgba(244, 114, 182, 0)');
    ctx.fillStyle = auroraGrad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.28);
    for (let x = 0; x <= w; x += 60) {
      const wave = Math.sin(x * 0.004 + time * 0.45) * 32 + Math.cos(x * 0.002 - time * 0.28) * 18;
      ctx.lineTo(x, h * 0.24 + wave);
    }
    for (let x = w; x >= 0; x -= 60) {
      const wave = Math.sin(x * 0.004 + time * 0.45) * 32 + Math.cos(x * 0.002 - time * 0.28) * 18;
      ctx.lineTo(x, h * 0.36 + wave);
    }
    ctx.closePath();
    ctx.fill();

    // Twinkling stars
    for (const st of this.bgStars) {
      const twinkle = 0.45 + 0.55 * Math.sin(time * 2.2 + st.phase);
      ctx.globalAlpha = alpha * twinkle * 0.9;
      ctx.fillStyle = '#fffce8';
      ctx.beginPath();
      ctx.arc(st.x * w, st.y * h, st.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawCelestialBody(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
    biome: ReturnType<typeof getBiomeState>
  ): void {
    const cx = w * 0.78;
    const cy = h * 0.2;

    ctx.save();
    // Soft sun/moon halo
    const glow = ctx.createRadialGradient(cx, cy, 12, cx, cy, 190);
    glow.addColorStop(0, rgbCss(biome.sunColor, 0.85));
    glow.addColorStop(0.28, rgbCss(biome.sunColor, 0.26));
    glow.addColorStop(1, rgbCss(biome.sunColor, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 190, 0, Math.PI * 2);
    ctx.fill();

    if (biome.nightAlpha < 0.6) {
      // Sun disc
      ctx.fillStyle = rgbCss(biome.sunColor, 0.96);
      ctx.beginPath();
      ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Crescent moon
      ctx.fillStyle = '#fffce8';
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgbCss(biome.skyTop, 0.95);
      ctx.beginPath();
      ctx.arc(cx + 12, cy - 8, 25, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gentle diagonal volumetric sunbeams
    if (biome.rayAlpha > 0.02) {
      ctx.globalAlpha = biome.rayAlpha;
      ctx.fillStyle = '#fff9db';
      for (let i = 0; i < 3; i++) {
        const offset = i * 160 + Math.sin(time * 0.22 + i) * 28;
        ctx.beginPath();
        ctx.moveTo(cx - 20 + offset * 0.4, -20);
        ctx.lineTo(cx + 75 + offset * 0.4, -20);
        ctx.lineTo(cx - 260 + offset * 0.55, h + 40);
        ctx.lineTo(cx - 390 + offset * 0.55, h + 40);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawCloud(
    ctx: CanvasRenderingContext2D,
    c: CloudPuff,
    light: Rgb,
    shade: Rgb
  ): void {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale, c.scale);
    ctx.globalAlpha = c.opacity;

    const puffs =
      c.shape === 0
        ? [
            { x: -46, y: 10, r: 28 },
            { x: -16, y: -6, r: 38 },
            { x: 24, y: 2, r: 32 },
            { x: 52, y: 14, r: 24 },
          ]
        : c.shape === 1
          ? [
              { x: -58, y: 12, r: 25 },
              { x: -24, y: -2, r: 34 },
              { x: 10, y: -12, r: 42 },
              { x: 46, y: 2, r: 31 },
              { x: 74, y: 14, r: 22 },
            ]
          : [
              { x: -34, y: 6, r: 24 },
              { x: 0, y: -4, r: 30 },
              { x: 34, y: 8, r: 22 },
            ];

    // Shaded lower rim
    ctx.fillStyle = rgbCss(shade);
    ctx.beginPath();
    for (const p of puffs) {
      ctx.moveTo(p.x + p.r, p.y + 6);
      ctx.arc(p.x, p.y + 6, p.r, 0, Math.PI * 2);
    }
    ctx.fill();

    // Sunlit top puff
    ctx.fillStyle = rgbCss(light);
    ctx.beginPath();
    for (const p of puffs) {
      ctx.moveTo(p.x + p.r * 0.96, p.y);
      ctx.arc(p.x, p.y, p.r * 0.96, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.restore();
  }

  private drawCloudSeaFloor(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    scrollX: number,
    light: Rgb,
    shade: Rgb
  ): void {
    const baseY = h - 14;
    const spacing = 120;
    const offset = ((scrollX * 0.25) % spacing + spacing) % spacing;

    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = rgbCss(shade);
    ctx.beginPath();
    ctx.moveTo(-spacing, h + 40);
    for (let x = -spacing - offset; x <= w + spacing * 2; x += spacing) {
      ctx.arc(x, baseY + 14, 72, Math.PI, 0, false);
    }
    ctx.lineTo(w + spacing * 2, h + 40);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = rgbCss(light);
    ctx.beginPath();
    ctx.moveTo(-spacing, h + 40);
    for (let x = -spacing - offset; x <= w + spacing * 2; x += spacing) {
      ctx.arc(x + 18, baseY + 22, 62, Math.PI, 0, false);
    }
    ctx.lineTo(w + spacing * 2, h + 40);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawBirds(
    ctx: CanvasRenderingContext2D,
    birds: DistantBird[],
    time: number,
    nightAlpha: number
  ): void {
    if (nightAlpha > 0.7) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const b of birds) {
      const flap = Math.sin(time * 6.5 + b.phase) * b.size * 0.65;
      ctx.beginPath();
      ctx.moveTo(b.x - b.size, b.y + flap);
      ctx.quadraticCurveTo(b.x - b.size * 0.45, b.y - b.size * 0.45, b.x, b.y);
      ctx.quadraticCurveTo(b.x + b.size * 0.45, b.y - b.size * 0.45, b.x + b.size, b.y + flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawIsland(
    ctx: CanvasRenderingContext2D,
    isl: Island,
    time: number,
    nightAlpha: number
  ): void {
    const pal = ISLAND_PALETTES[isl.theme];
    const hw = isl.width / 2;
    const cx = isl.x + hw;
    const topY = isl.y;
    const segments = isl.bottomProfile.length - 1;

    ctx.save();

    // Orbiting mini rock shards underneath
    for (const sh of isl.shards) {
      const bob = Math.sin(time * 2.1 + sh.phase) * 5;
      const sx = cx + sh.offsetX;
      const sy = topY + isl.height + sh.offsetY + bob;
      ctx.fillStyle = pal.rockMid;
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy - sh.size * 0.6);
      ctx.lineTo(sx + sh.size * 0.7, sy - sh.size * 0.1);
      ctx.lineTo(sx + sh.size * 0.25, sy + sh.size * 0.8);
      ctx.lineTo(sx - sh.size * 0.55, sy + sh.size * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Grass cap on larger shards
      if (sh.size > 9) {
        ctx.fillStyle = pal.grassTop;
        ctx.beginPath();
        ctx.ellipse(sx, sy - sh.size * 0.42, sh.size * 0.62, sh.size * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Dangling vines
    ctx.strokeStyle = pal.grassEdge;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const vx = isl.x + isl.width * (0.2 + i * 0.3);
      const sway = Math.sin(time * 2.3 + isl.id + i * 1.4) * 5;
      const vLen = 18 + ((isl.id * 17 + i * 13) % 24);
      const startY = topY + Math.min(28, isl.height * 0.3);
      ctx.beginPath();
      ctx.moveTo(vx, startY);
      ctx.quadraticCurveTo(vx + sway * 0.6, startY + vLen * 0.55, vx + sway, startY + vLen);
      ctx.stroke();
    }

    // Waterfall pouring off the island edge into mist
    if (isl.hasWaterfall) {
      const wx = isl.x + isl.width * isl.waterfallRelX;
      const ww = isl.waterfallWidth;
      const fallLen = 190;
      const grad = ctx.createLinearGradient(0, topY + 6, 0, topY + fallLen);
      grad.addColorStop(0, pal.water);
      grad.addColorStop(0.55, pal.water);
      grad.addColorStop(1, 'rgba(232, 251, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(wx - ww / 2, topY + 6, ww, fallLen);

      // Animated white foam streaks
      ctx.fillStyle = pal.waterFoam;
      for (let i = 0; i < 3; i++) {
        const ly = ((time * 135 + i * 56) % (fallLen - 30)) + topY + 8;
        const alpha = 1 - (ly - topY) / fallLen;
        ctx.globalAlpha = Math.max(0, alpha * 0.85);
        ctx.fillRect(wx - ww * 0.3 + i * (ww * 0.25), ly, 3.5, 22);
      }
      ctx.globalAlpha = 1;
      // Top lip splash foam
      ctx.fillStyle = pal.waterFoam;
      ctx.beginPath();
      ctx.ellipse(wx, topY + 10, ww * 0.68, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rocky underside cliff polygon
    const rockPath = new Path2D();
    rockPath.moveTo(isl.x + 2, topY + 12);
    rockPath.lineTo(isl.x + isl.width - 2, topY + 12);
    for (let i = segments; i >= 0; i--) {
      const px = isl.x + (i / segments) * isl.width;
      const py = topY + 14 + isl.bottomProfile[i] * isl.height;
      rockPath.lineTo(px, py);
    }
    rockPath.closePath();

    // Fill rock base with smooth shadow gradient
    const rockGrad = ctx.createLinearGradient(isl.x, topY + 12, isl.x, topY + isl.height + 16);
    rockGrad.addColorStop(0, pal.rockLight);
    rockGrad.addColorStop(0.45, pal.rockMid);
    rockGrad.addColorStop(1, pal.rockDark);
    ctx.fillStyle = rockGrad;
    ctx.fill(rockPath);

    // Stylized anime rock facets (light left, deep right)
    ctx.save();
    ctx.clip(rockPath);
    ctx.fillStyle = pal.rockLight;
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.moveTo(isl.x, topY + 10);
    ctx.lineTo(isl.x + isl.width * 0.42, topY + 10);
    ctx.lineTo(isl.x + isl.width * 0.34, topY + isl.height + 20);
    ctx.lineTo(isl.x, topY + isl.height + 20);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.rockDark;
    ctx.globalAlpha = 0.38;
    ctx.beginPath();
    ctx.moveTo(isl.x + isl.width * 0.64, topY + 10);
    ctx.lineTo(isl.x + isl.width, topY + 10);
    ctx.lineTo(isl.x + isl.width, topY + isl.height + 20);
    ctx.lineTo(isl.x + isl.width * 0.52, topY + isl.height + 20);
    ctx.closePath();
    ctx.fill();

    // Subtle horizontal stratum band
    ctx.strokeStyle = pal.outline;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(isl.x, topY + isl.height * 0.42);
    ctx.quadraticCurveTo(cx, topY + isl.height * 0.5, isl.x + isl.width, topY + isl.height * 0.38);
    ctx.stroke();

    // Optional crystal clusters poking through underside for crystal theme
    if (isl.theme === 'crystal') {
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.moveTo(cx - 18, topY + isl.height * 0.65);
      ctx.lineTo(cx - 6, topY + isl.height + 22);
      ctx.lineTo(cx + 4, topY + isl.height * 0.65);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Crisp cel outline around rock underside
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.stroke(rockPath);

    // Top decorations (trees, cottages, torii, windmills, crystals, arches)
    for (const d of isl.decor) {
      const dx = isl.x + isl.width * d.relX;
      const hillOffset = this.sampleTopOffset(isl.topProfile, d.relX);
      this.drawIslandDecor(ctx, d, dx, topY + hillOffset + 4, time, pal, nightAlpha);
    }

    // Lush overhanging grassy cap drawn cleanly over rock seam
    const capPath = new Path2D();
    const topSegs = isl.topProfile.length - 1;
    capPath.moveTo(isl.x - 4, topY + 12);
    for (let i = 0; i <= topSegs; i++) {
      const px = isl.x + (i / topSegs) * isl.width;
      const py = topY + isl.topProfile[i];
      capPath.lineTo(px, py);
    }
    capPath.lineTo(isl.x + isl.width + 4, topY + 12);
    // Scalloped overhanging turf fringe
    const scallops = Math.max(4, Math.floor(isl.width / 28));
    for (let i = scallops; i >= 0; i--) {
      const sx = isl.x + (i / scallops) * isl.width;
      const dip = 16 + ((i * 7 + isl.id * 3) % 10);
      const midX = sx - isl.width / scallops / 2;
      if (i > 0) {
        capPath.quadraticCurveTo(midX, topY + dip + 7, sx - isl.width / scallops, topY + 16);
      }
    }
    capPath.closePath();

    const grassGrad = ctx.createLinearGradient(0, topY - 12, 0, topY + 26);
    grassGrad.addColorStop(0, pal.grassTop);
    grassGrad.addColorStop(0.6, pal.grassMid);
    grassGrad.addColorStop(1, pal.grassEdge);
    ctx.fillStyle = grassGrad;
    ctx.fill(capPath);

    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2.6;
    ctx.stroke(capPath);

    // Sunlit top grass rim highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= topSegs; i++) {
      const px = isl.x + (i / topSegs) * isl.width;
      const py = topY + isl.topProfile[i] + 3;
      if (i === 0) ctx.moveTo(px + 4, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Subtle tiny wildflowers on meadow & sakura islands
    if (isl.theme === 'emerald' || isl.theme === 'sakura' || isl.theme === 'citrus') {
      const count = Math.min(5, Math.floor(isl.width / 42));
      for (let i = 0; i < count; i++) {
        const fx = isl.x + 22 + ((isl.id * 31 + i * 47) % Math.max(10, isl.width - 44));
        const fy = topY + this.sampleTopOffset(isl.topProfile, (fx - isl.x) / isl.width) + 6;
        ctx.fillStyle = i % 2 === 0 ? '#fff7c2' : isl.theme === 'sakura' ? '#ffb3d1' : '#ff9466';
        ctx.beginPath();
        ctx.arc(fx, fy, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private sampleTopOffset(profile: number[], relX: number): number {
    const clamped = Math.max(0, Math.min(1, relX));
    const idx = clamped * (profile.length - 1);
    const i0 = Math.floor(idx);
    const i1 = Math.min(profile.length - 1, i0 + 1);
    return lerp(profile[i0], profile[i1], idx - i0);
  }

  private drawIslandDecor(
    ctx: CanvasRenderingContext2D,
    d: IslandDecor,
    x: number,
    y: number,
    time: number,
    pal: ThemeColors,
    nightAlpha: number
  ): void {
    const s = d.scale;
    const sway = Math.sin(time * 1.9 + d.relX * 10 + d.variant) * 2.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    switch (d.type) {
      case 'pine': {
        ctx.fillStyle = '#734b38';
        ctx.fillRect(-4, -14, 8, 18);
        ctx.fillStyle = '#2d8a4e';
        ctx.beginPath();
        ctx.moveTo(sway * 0.5, -52);
        ctx.lineTo(19, -24);
        ctx.lineTo(-19, -24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#48b861';
        ctx.beginPath();
        ctx.moveTo(sway, -40);
        ctx.lineTo(23, -10);
        ctx.lineTo(-23, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'oak':
      case 'citrus': {
        ctx.fillStyle = '#7c533c';
        ctx.beginPath();
        ctx.moveTo(-4, 4);
        ctx.lineTo(-2, -26);
        ctx.lineTo(4, -26);
        ctx.lineTo(6, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const c1 = d.type === 'citrus' ? '#38b062' : '#40ad4c';
        const c2 = d.type === 'citrus' ? '#6be078' : '#7ee05e';
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(-11 + sway * 0.5, -30, 14, 0, Math.PI * 2);
        ctx.arc(12 + sway * 0.5, -28, 13, 0, Math.PI * 2);
        ctx.arc(sway, -41, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc(-4 + sway * 0.7, -42, 10, 0, Math.PI * 2);
        ctx.fill();

        if (d.type === 'citrus') {
          ctx.fillStyle = '#ff922b';
          ctx.beginPath();
          ctx.arc(-9 + sway * 0.5, -28, 3.2, 0, Math.PI * 2);
          ctx.arc(8 + sway * 0.5, -36, 3.2, 0, Math.PI * 2);
          ctx.arc(11 + sway * 0.5, -22, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'sakura': {
        ctx.fillStyle = '#6e454b';
        ctx.beginPath();
        ctx.moveTo(-5, 4);
        ctx.quadraticCurveTo(-2, -16, -6, -30);
        ctx.lineTo(2, -30);
        ctx.quadraticCurveTo(4, -14, 7, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ff99bd';
        ctx.beginPath();
        ctx.arc(-14 + sway * 0.5, -34, 15, 0, Math.PI * 2);
        ctx.arc(14 + sway * 0.5, -32, 14, 0, Math.PI * 2);
        ctx.arc(sway, -45, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffd1e3';
        ctx.beginPath();
        ctx.arc(-5 + sway * 0.7, -47, 11, 0, Math.PI * 2);
        ctx.arc(9 + sway * 0.7, -38, 7, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'torii': {
        // Vermilion anime shrine gate
        ctx.fillStyle = '#d93829';
        ctx.fillRect(-17, -36, 6, 40);
        ctx.strokeRect(-17, -36, 6, 40);
        ctx.fillRect(11, -36, 6, 40);
        ctx.strokeRect(11, -36, 6, 40);
        // Lower bar
        ctx.fillRect(-21, -28, 42, 5);
        ctx.strokeRect(-21, -28, 42, 5);
        // Curved top beam
        ctx.beginPath();
        ctx.moveTo(-26, -42);
        ctx.quadraticCurveTo(0, -35, 26, -42);
        ctx.lineTo(23, -34);
        ctx.quadraticCurveTo(0, -29, -23, -34);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Dark cap
        ctx.fillStyle = '#2d2633';
        ctx.beginPath();
        ctx.moveTo(-27, -43);
        ctx.quadraticCurveTo(0, -37, 27, -43);
        ctx.lineTo(26, -40);
        ctx.quadraticCurveTo(0, -34, -26, -40);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'cottage': {
        // Cozy red-roofed sky cottage
        ctx.fillStyle = '#fdf3df';
        ctx.fillRect(-18, -22, 36, 26);
        ctx.strokeRect(-18, -22, 36, 26);
        // Door
        ctx.fillStyle = '#8b5a3c';
        ctx.fillRect(-4, -11, 8, 15);
        ctx.strokeRect(-4, -11, 8, 15);
        // Glowing warm window
        ctx.fillStyle = nightAlpha > 0.3 ? '#ffe066' : '#8ad8ff';
        ctx.fillRect(8, -15, 7, 7);
        ctx.strokeRect(8, -15, 7, 7);
        // Roof
        ctx.fillStyle = '#e0564a';
        ctx.beginPath();
        ctx.moveTo(-24, -20);
        ctx.lineTo(0, -39);
        ctx.lineTo(24, -20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'windmill': {
        ctx.fillStyle = '#f8f0dc';
        ctx.beginPath();
        ctx.moveTo(-12, 4);
        ctx.lineTo(-7, -38);
        ctx.lineTo(7, -38);
        ctx.lineTo(12, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#4a8fe7';
        ctx.beginPath();
        ctx.arc(0, -38, 8, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Spinning sails
        ctx.save();
        ctx.translate(0, -32);
        ctx.rotate(time * 1.45 + d.variant);
        ctx.strokeStyle = pal.outline;
        ctx.fillStyle = '#fffdf7';
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.fillRect(-2, -26, 9, 22);
          ctx.strokeRect(-2, -26, 9, 22);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -28);
          ctx.stroke();
        }
        ctx.fillStyle = '#d99b3d';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'crystal': {
        const cMain = d.variant % 2 === 0 ? '#7ef0ff' : '#d896ff';
        const cLight = d.variant % 2 === 0 ? '#d8fbff' : '#f5d9ff';
        ctx.fillStyle = cMain;
        ctx.beginPath();
        ctx.moveTo(-10, 4);
        ctx.lineTo(-14, -22);
        ctx.lineTo(-4, -36);
        ctx.lineTo(4, -18);
        ctx.lineTo(8, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = cLight;
        ctx.beginPath();
        ctx.moveTo(2, 4);
        ctx.lineTo(8, -26);
        ctx.lineTo(16, -18);
        ctx.lineTo(13, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'arch': {
        ctx.fillStyle = '#f2e8cf';
        ctx.fillRect(-20, -34, 8, 38);
        ctx.strokeRect(-20, -34, 8, 38);
        ctx.fillRect(12, -34, 8, 38);
        ctx.strokeRect(12, -34, 8, 38);
        ctx.beginPath();
        ctx.moveTo(-24, -34);
        ctx.lineTo(24, -34);
        ctx.lineTo(20, -44);
        ctx.lineTo(-20, -44);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#d99b3d';
        ctx.beginPath();
        ctx.arc(0, -39, 4, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'lantern': {
        ctx.strokeStyle = pal.outline;
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.lineTo(0, -28);
        ctx.lineTo(10, -28);
        ctx.lineTo(10, -21);
        ctx.stroke();
        const glow = 0.75 + 0.25 * Math.sin(time * 4 + d.variant);
        ctx.save();
        ctx.globalAlpha = 0.45 * glow;
        ctx.fillStyle = '#ffd43b';
        ctx.beginPath();
        ctx.arc(10, -14, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#ff922b';
        ctx.beginPath();
        ctx.ellipse(10, -14, 6, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'banner': {
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.lineTo(0, -42);
        ctx.stroke();
        const wave = Math.sin(time * 5 + d.variant) * 5;
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.moveTo(0, -40);
        ctx.quadraticCurveTo(14, -42 + wave, 26, -34 + wave * 0.7);
        ctx.lineTo(19, -31 + wave * 0.5);
        ctx.lineTo(26, -26 + wave * 0.7);
        ctx.quadraticCurveTo(14, -30 + wave, 0, -27);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
    }

    ctx.restore();
  }

  private drawSkyStar(ctx: CanvasRenderingContext2D, star: SkyStar, time: number): void {
    const bob = Math.sin(time * 3.6 + star.phase) * 5;
    const pulse = 1 + Math.sin(time * 4.5 + star.phase) * 0.1;
    const r = star.radius * pulse;

    ctx.save();
    ctx.translate(star.x, star.y + bob);

    // Warm outer halo
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.1);
    glow.addColorStop(0, 'rgba(255, 240, 140, 0.85)');
    glow.addColorStop(1, 'rgba(255, 200, 50, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Crisp 5-point anime star
    ctx.rotate(Math.sin(time * 2.1 + star.phase) * 0.25);
    ctx.fillStyle = '#ffe047';
    ctx.strokeStyle = '#9c5200';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.46;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright center sparkle
    ctx.fillStyle = '#fffdf0';
    ctx.beginPath();
    ctx.arc(-r * 0.16, -r * 0.16, r * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawSkyRingHalf(
    ctx: CanvasRenderingContext2D,
    ring: SkyRing,
    time: number,
    half: 'back' | 'front'
  ): void {
    const bob = Math.sin(time * 2.4 + ring.phase) * 4;
    const scale = ring.passed ? 1.15 : 1;
    const alpha = ring.passed ? 0.35 : 0.94;

    ctx.save();
    ctx.translate(ring.x, ring.y + bob);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;

    const startAng = half === 'back' ? Math.PI * 0.5 : -Math.PI * 0.5;
    const endAng = half === 'back' ? Math.PI * 1.5 : Math.PI * 0.5;

    // Outer glow ring
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = 13;
    ctx.globalAlpha = alpha * 0.32;
    ctx.beginPath();
    ctx.ellipse(0, 0, ring.radiusX, ring.radiusY, 0, startAng, endAng);
    ctx.stroke();

    // Solid rim
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#fffbe6';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, ring.radiusX, ring.radiusY, 0, startAng, endAng);
    ctx.stroke();

    ctx.strokeStyle = ring.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, ring.radiusX, ring.radiusY, 0, startAng, endAng);
    ctx.stroke();

    ctx.restore();
  }

  private drawPlayer(
    ctx: CanvasRenderingContext2D,
    player: PlayerState,
    character: CharacterDef,
    time: number
  ): void {
    // Invulnerability blink after graze
    if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 14) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      this.drawPlayerBody(ctx, player, character, time);
      ctx.restore();
      return;
    }

    this.drawPlayerBody(ctx, player, character, time);
  }

  private drawPlayerBody(
    ctx: CanvasRenderingContext2D,
    player: PlayerState,
    character: CharacterDef,
    time: number
  ): void {
    const pal = character.palette;
    const outline = '#262335';

    // Dash aura glow behind character
    if (player.dashTimer > 0) {
      ctx.save();
      const aura = ctx.createRadialGradient(player.x, player.y, 4, player.x, player.y, 58);
      aura.addColorStop(0, pal.trailGlow);
      aura.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(player.x, player.y, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Golden Shield Aura bubble (Zephyr Hero ability)
    if (player.shieldActive) {
      ctx.save();
      const pulse = 1 + Math.sin(time * 5.2) * 0.06;
      const r = 34 * pulse;
      const sg = ctx.createRadialGradient(player.x, player.y, r * 0.45, player.x, player.y, r);
      sg.addColorStop(0, 'rgba(253, 224, 71, 0.06)');
      sg.addColorStop(0.82, 'rgba(253, 224, 71, 0.24)');
      sg.addColorStop(1, 'rgba(255, 255, 255, 0.52)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(player.x, player.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }

    // Physics-driven flowing scarf/ribbon in world space
    if (player.scarf.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Outline pass
      ctx.strokeStyle = outline;
      ctx.lineWidth = 11.5;
      ctx.beginPath();
      ctx.moveTo(player.scarf[0].x, player.scarf[0].y);
      for (let i = 1; i < player.scarf.length; i++) {
        ctx.lineTo(player.scarf[i].x, player.scarf[i].y);
      }
      ctx.stroke();
      // Main scarf color
      ctx.strokeStyle = pal.scarf;
      ctx.lineWidth = 7.5;
      ctx.stroke();
      // Bright highlight stripe
      ctx.strokeStyle = pal.scarfHighlight;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(player.scarf[0].x, player.scarf[0].y - 1.5);
      for (let i = 1; i < player.scarf.length - 1; i++) {
        ctx.lineTo(player.scarf[i].x, player.scarf[i].y - 1.5);
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.pitch);
    ctx.scale(1 / player.squashY, player.squashY);

    const flapAngle = Math.sin(player.wingPhase);
    const wingBeat = flapAngle * 0.72;

    // 1. Back Wing (slightly smaller, deeper shade)
    ctx.save();
    ctx.translate(-6, -4);
    ctx.rotate(-0.45 + wingBeat * 0.85);
    this.drawWing(ctx, character.wingStyle, pal, true, time);
    ctx.restore();

    // 2. Trailing legs & boots tucked into dynamic flight pose
    ctx.save();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';

    const kick = Math.sin(time * 5.2) * 2.5;
    // Back leg
    ctx.fillStyle = pal.outfitSecondary;
    ctx.beginPath();
    ctx.moveTo(-14, 7);
    ctx.lineTo(-27, 15 + kick * 0.5);
    ctx.lineTo(-24, 21 + kick * 0.5);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front leg
    ctx.fillStyle = character.id === 'ren' ? pal.outfitPrimary : '#3a4966';
    ctx.beginPath();
    ctx.moveTo(-10, 9);
    ctx.lineTo(-23, 21 - kick * 0.5);
    ctx.lineTo(-18, 26 - kick * 0.5);
    ctx.lineTo(-6, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Small boots
    ctx.fillStyle = pal.outfitTrim;
    ctx.beginPath();
    ctx.ellipse(-26, 18 + kick * 0.5, 5, 3.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-21, 24 - kick * 0.5, 5.2, 3.4, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. Torso / Tunic / Kimono flying horizontally forward
    ctx.save();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.3;
    ctx.fillStyle = pal.outfitPrimary;
    ctx.beginPath();
    ctx.moveTo(6, -6);
    ctx.quadraticCurveTo(-5, -10, -18, 1);
    ctx.lineTo(-14, 15);
    ctx.quadraticCurveTo(-2, 14, 8, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Flowing coat/kimono hem detail
    ctx.fillStyle = pal.outfitSecondary;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-22, 6 + Math.sin(time * 8) * 1.8);
    ctx.lineTo(-18, 16);
    ctx.lineTo(-9, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold/trim sash & collar
    ctx.fillStyle = pal.outfitTrim;
    ctx.beginPath();
    ctx.moveTo(4, -5);
    ctx.lineTo(1, 7);
    ctx.lineTo(-4, 9);
    ctx.lineTo(0, -4);
    ctx.closePath();
    ctx.fill();

    // Scarf neck wrap
    ctx.fillStyle = pal.scarf;
    ctx.beginPath();
    ctx.ellipse(5, -2, 8.5, 5.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Reaching forward arm
    ctx.fillStyle = pal.outfitPrimary;
    ctx.beginPath();
    ctx.moveTo(5, 2);
    ctx.lineTo(18, 8);
    ctx.lineTo(15, 13);
    ctx.lineTo(2, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hand
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(18, 10, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 4. Anime Head & Expressive Face
    ctx.save();
    ctx.translate(10, -11);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;

    // Back fluttering hair mass
    const hairSway = Math.sin(time * 9.5) * 2.2 - player.vy * 0.012;
    ctx.fillStyle = pal.hairShadow;
    ctx.beginPath();
    if (character.id === 'ren') {
      ctx.moveTo(-4, -10);
      ctx.quadraticCurveTo(-24, -4 + hairSway, -29, 8 + hairSway);
      ctx.quadraticCurveTo(-20, 12 + hairSway, -11, 6);
      ctx.closePath();
    } else if (character.id === 'aoi') {
      ctx.moveTo(-4, -11);
      ctx.quadraticCurveTo(-22, -6 + hairSway, -24, 5 + hairSway);
      ctx.quadraticCurveTo(-15, 10 + hairSway, -8, 6);
      ctx.closePath();
    } else {
      ctx.moveTo(-2, -12);
      ctx.lineTo(-22, -8 + hairSway);
      ctx.lineTo(-15, -1 + hairSway * 0.6);
      ctx.lineTo(-24, 3 + hairSway);
      ctx.lineTo(-9, 6);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    // Face shape (soft anime jawline facing right)
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.moveTo(-6, -12);
    ctx.quadraticCurveTo(11, -13, 13, -1);
    ctx.quadraticCurveTo(14, 7, 6, 11);
    ctx.quadraticCurveTo(-5, 12, -9, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rosy cheek blush
    ctx.fillStyle = 'rgba(255, 128, 148, 0.45)';
    ctx.beginPath();
    ctx.ellipse(6.5, 4.5, 3.2, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Expressive Eye
    const isBlinking = player.blinkTimer > 0 && player.blinkTimer < 0.13;
    ctx.save();
    ctx.translate(6.5, 0);
    if (isBlinking || player.expression === 'happy') {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(0, 1, 3.3, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (player.expression === 'hurt') {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-2.5, -2);
      ctx.lineTo(2.5, 0.5);
      ctx.lineTo(-2.5, 3);
      ctx.stroke();
    } else {
      // Big bright anime iris
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.6, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.eyes;
      ctx.beginPath();
      ctx.ellipse(0.8, 0.2, 2.7, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1b1626';
      ctx.beginPath();
      ctx.arc(1.2, 0.3, 1.3, 0, Math.PI * 2);
      ctx.fill();
      // Sparkle catchlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-0.2, -1.6, 1.25, 0, Math.PI * 2);
      ctx.fill();
      // Crisp top eyelash
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -0.5, 4, Math.PI * 1.05, Math.PI * 1.9);
      ctx.stroke();
    }
    ctx.restore();

    // Mouth
    ctx.strokeStyle = '#994c54';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (player.expression === 'hurt') {
      ctx.ellipse(9, 7, 1.8, 1.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.arc(8.5, 5.5, 2.6, 0.2, Math.PI * 0.65);
      ctx.stroke();
    }

    // Hair cap & bangs
    ctx.fillStyle = pal.hair;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(0, -4, 13.2, Math.PI * 0.85, Math.PI * 2.02);
    // Cute forward anime fringe
    ctx.lineTo(13, -3);
    ctx.lineTo(8, -5);
    ctx.lineTo(5, 1);
    ctx.lineTo(1, -5);
    ctx.lineTo(-4, 2);
    ctx.quadraticCurveTo(-13, 3, -12, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glossy anime hair highlight arc
    ctx.strokeStyle = pal.hairHighlight;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-1, -6, 9, Math.PI * 1.12, Math.PI * 1.72);
    ctx.stroke();

    // Ren's golden blossom hairpin
    if (character.id === 'ren') {
      ctx.fillStyle = '#ffd1e3';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-5, -6, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(-5, -6, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 5. Front Wing (foreground hero wing!)
    ctx.save();
    ctx.translate(-5, -2);
    ctx.rotate(-0.2 + wingBeat);
    this.drawWing(ctx, character.wingStyle, pal, false, time);
    ctx.restore();

    ctx.restore();
  }

  private drawWing(
    ctx: CanvasRenderingContext2D,
    style: CharacterDef['wingStyle'],
    pal: CharacterDef['palette'],
    isBack: boolean,
    time: number
  ): void {
    ctx.save();
    if (isBack) {
      ctx.scale(0.86, 0.86);
      ctx.globalAlpha = 0.88;
    }

    ctx.strokeStyle = pal.wingOutline;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';

    if (style === 'angel') {
      // Feathered sweeping angel wing with layered primaries
      ctx.fillStyle = isBack ? pal.wingInner : pal.wingOuter;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-18, -22, -46, -24);
      ctx.quadraticCurveTo(-36, -12, -42, -9);
      ctx.quadraticCurveTo(-30, -3, -36, 2);
      ctx.quadraticCurveTo(-24, 5, -28, 10);
      ctx.quadraticCurveTo(-14, 11, -18, 14);
      ctx.quadraticCurveTo(-6, 11, 0, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner azure feather gradient accent
      ctx.fillStyle = pal.wingTip;
      ctx.globalAlpha = isBack ? 0.5 : 0.72;
      ctx.beginPath();
      ctx.moveTo(-14, -10);
      ctx.quadraticCurveTo(-30, -18, -42, -21);
      ctx.quadraticCurveTo(-33, -12, -37, -8);
      ctx.quadraticCurveTo(-26, -3, -30, 1);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = isBack ? 0.88 : 1;

      // Crisp feather rib lines
      ctx.strokeStyle = pal.wingOutline;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-8, -3);
      ctx.lineTo(-32, -13);
      ctx.moveTo(-8, 1);
      ctx.lineTo(-27, -2);
      ctx.moveTo(-6, 5);
      ctx.lineTo(-20, 7);
      ctx.stroke();
    } else if (style === 'sakura') {
      // Translucent glowing blossom fairy wing
      const shimmer = 0.78 + 0.16 * Math.sin(time * 6);
      ctx.globalAlpha = isBack ? 0.68 : shimmer;

      // Upper petal lobe
      const grad = ctx.createLinearGradient(0, 0, -44, -24);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.55, pal.wingOuter);
      grad.addColorStop(1, pal.wingTip);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-16, -26, -42, -30, -48, -12);
      ctx.bezierCurveTo(-50, -2, -28, 6, -4, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lower petal lobe
      ctx.beginPath();
      ctx.moveTo(-2, 3);
      ctx.bezierCurveTo(-16, 2, -34, 10, -28, 20);
      ctx.bezierCurveTo(-22, 26, -8, 18, -2, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Delicate glowing veins
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4, -1);
      ctx.quadraticCurveTo(-22, -14, -40, -13);
      ctx.moveTo(-4, 0);
      ctx.quadraticCurveTo(-20, -4, -36, -3);
      ctx.stroke();
    } else {
      // Sleek swept-back Storm Falcon wing with golden primary tips
      ctx.fillStyle = isBack ? pal.wingInner : pal.wingOuter;
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(-16, -18);
      ctx.lineTo(-50, -20);
      ctx.lineTo(-34, -8);
      ctx.lineTo(-43, -4);
      ctx.lineTo(-27, 4);
      ctx.lineTo(-31, 9);
      ctx.lineTo(-12, 9);
      ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden tips on primaries
      ctx.fillStyle = pal.wingTip;
      ctx.beginPath();
      ctx.moveTo(-34, -19);
      ctx.lineTo(-50, -20);
      ctx.lineTo(-36, -9);
      ctx.lineTo(-43, -4);
      ctx.lineTo(-29, 2);
      ctx.lineTo(-24, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawParticle(ctx: CanvasRenderingContext2D, p: Particle): void {
    const t = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.globalAlpha = p.alpha * t;

    if (p.kind === 'feather') {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = 'rgba(42, 77, 117, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'petal') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.quadraticCurveTo(p.size * 0.9, 0, 0, p.size);
      ctx.quadraticCurveTo(-p.size * 0.9, 0, 0, -p.size);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(ang) * p.size, Math.sin(ang) * p.size);
        ctx.lineTo(Math.cos(ang + Math.PI / 4) * p.size * 0.32, Math.sin(ang + Math.PI / 4) * p.size * 0.32);
      }
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'wind') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-p.size, 0);
      ctx.lineTo(p.size, 0);
      ctx.stroke();
    } else if (p.kind === 'ring') {
      const expand = (1 - t) * 34 + p.size;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3.5 * t;
      ctx.beginPath();
      ctx.arc(0, 0, expand, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * (0.5 + 0.5 * (1 - t)), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of texts) {
      const t = Math.max(0, ft.life / ft.maxLife);
      ctx.globalAlpha = Math.min(1, t * 1.4);
      const fontSize = Math.round(20 * ft.scale);
      ctx.font = `800 ${fontSize}px "Bricolage Grotesque", system-ui, sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(20, 28, 48, 0.72)';
      ctx.lineJoin = 'round';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  private drawDashLines(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
    color: string
  ): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineWidth = 3;
    for (let i = 0; i < 10; i++) {
      const y = ((i * 97 + time * 140) % h);
      const x = w - (((time * 1800 + i * 213) % (w + 260)) - 130);
      const len = 70 + (i % 3) * 45;
      ctx.globalAlpha = 0.25 + (i % 2) * 0.18;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawGoalGate(
    ctx: CanvasRenderingContext2D,
    gate: GoalGate,
    h: number,
    time: number,
    layer: 'back' | 'front'
  ): void {
    const gx = gate.x;
    const pillarW = 16;
    const outline = '#5e3c14';

    ctx.save();
    if (layer === 'back') {
      // Shimmering vertical finish light curtain spanning the entire sky lane
      const glow = ctx.createLinearGradient(gx - 38, 0, gx + 38, 0);
      glow.addColorStop(0, 'rgba(255, 224, 102, 0)');
      glow.addColorStop(0.5, gate.passed ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 224, 102, 0.34)');
      glow.addColorStop(1, 'rgba(255, 224, 102, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(gx - 38, 0, 76, h);

      // Rising floating golden sparkles inside gate
      ctx.fillStyle = '#fff9c4';
      for (let i = 0; i < 10; i++) {
        const sy = h - (((time * 72 + i * 74) % h));
        const sx = gx + Math.sin(time * 2.5 + i * 1.3) * 18;
        ctx.globalAlpha = 0.55 + 0.35 * Math.sin(time * 4 + i);
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Back ivory pillar
      ctx.fillStyle = '#f8f0d8';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.6;
      ctx.fillRect(gx - pillarW * 0.5 - 12, 34, pillarW, h - 54);
      ctx.strokeRect(gx - pillarW * 0.5 - 12, 34, pillarW, h - 54);
      ctx.restore();
      return;
    }

    // Front layer: top sky arch ribbon + glowing star crest + fluttering banners
    const topY = 44;
    const archGrad = ctx.createLinearGradient(gx - 40, topY - 20, gx + 40, topY + 20);
    archGrad.addColorStop(0, '#ffd43b');
    archGrad.addColorStop(0.5, '#fff3bf');
    archGrad.addColorStop(1, '#f59f00');

    // Horizontal checkered/golden ribbon flags
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const wave = Math.sin(time * 5.2 + i * 1.6) * 8;
      ctx.fillStyle = i === 0 ? '#f06459' : '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(gx, topY + 12);
      ctx.quadraticCurveTo(gx + side * 38, topY + 22 + wave, gx + side * 66, topY + 14 + wave);
      ctx.lineTo(gx + side * 56, topY + 24 + wave * 0.8);
      ctx.lineTo(gx + side * 68, topY + 34 + wave);
      ctx.quadraticCurveTo(gx + side * 36, topY + 36 + wave, gx, topY + 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Arch crest cap
    ctx.fillStyle = archGrad;
    ctx.beginPath();
    ctx.roundRect(gx - 38, topY - 12, 76, 28, 14);
    ctx.fill();
    ctx.stroke();

    // Central golden star emblem
    ctx.fillStyle = '#ffe047';
    ctx.strokeStyle = '#9c5200';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? 15 : 7;
      const px = gx + Math.cos(ang) * rad;
      const py = topY + 2 + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp floating banner text above gate
    ctx.font = '800 18px "Bricolage Grotesque", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(30, 27, 46, 0.82)';
    ctx.strokeText('FINISH', gx, topY - 26);
    ctx.fillStyle = '#fff9db';
    ctx.fillText('FINISH', gx, topY - 26);

    ctx.restore();
  }
}

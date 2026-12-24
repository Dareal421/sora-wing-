import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Backpack,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Smartphone,
  Sparkles,
  Star,
  Users,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { InstallAppModal } from './components/InstallAppModal';
import { InventoryModal } from './components/InventoryModal';
import { SpinWheelModal } from './components/SpinWheelModal';
import { CHARACTER_LIST, CHARACTERS, RARITY_COLORS, STARTER_CHARACTER_IDS } from './game/characters';
import { SoraWingEngine } from './game/engine';
import {
  CAMPAIGN_LEVELS,
  ENDLESS_LEVEL,
  getNextLevelId,
  LEVEL_MAP,
  MAX_CAMPAIGN_LEVEL,
} from './game/levels';
import { GameHudSnapshot } from './game/types';
import { formatCooldown } from './game/wheel';
import { usePWAInstall } from './hooks/usePWAInstall';

const INITIAL_HUD: GameHudSnapshot = {
  state: 'TITLE_MENU',
  score: 0,
  distance: 0,
  stars: 0,
  combo: 0,
  hearts: 3,
  maxHearts: 3,
  dashCharge: 100,
  isDashing: false,
  biome: 'Azure Morning',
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
  targetDistance: 240,
  starGoal: 12,
  twoStarGoal: 6,
  earnedStars: 0,
  newRecord: false,
  muted: false,
  ringsPassed: 0,
  nearMisses: 0,
  shieldActive: false,
  shieldCooldown: 0,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SoraWingEngine | null>(null);
  const [hud, setHud] = useState<GameHudSnapshot>(INITIAL_HUD);
  const hudStateRef = useRef<GameHudSnapshot['state']>('TITLE_MENU');
  const [downloaded, setDownloaded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [showWheel, setShowWheel] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [levelPage, setLevelPage] = useState(0);
  const showWheelRef = useRef(false);
  const showInventoryRef = useRef(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const { isInstallable, isInstalled, isIOS, isAndroid, isInIframe, install } =
    usePWAInstall();

  useEffect(() => {
    hudStateRef.current = hud.state;
  }, [hud.state]);

  useEffect(() => {
    const lvl = LEVEL_MAP[hud.selectedLevel];
    if (lvl && !lvl.isEndless && lvl.index >= 1) {
      setLevelPage(Math.floor((lvl.index - 1) / 4));
    }
  }, [hud.selectedLevel]);

  useEffect(() => {
    showWheelRef.current = showWheel;
  }, [showWheel]);

  useEffect(() => {
    showInventoryRef.current = showInventory;
  }, [showInventory]);

  useEffect(() => {
    if (hud.wheelCooldownUntil <= Date.now()) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= hud.wheelCooldownUntil) {
        window.clearInterval(id);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [hud.wheelCooldownUntil]);

  const handleDownloadGame = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const res = await fetch('/sora-wing.html');
      if (!res.ok) throw new Error('Download unavailable');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sora-wing.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2600);
    } catch {
      const a = document.createElement('a');
      a.href = '/sora-wing.html';
      a.download = 'sora-wing.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } finally {
      setDownloading(false);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new SoraWingEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.start();

    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      if (showWheelRef.current) {
        if (e.code === 'Escape') {
          e.preventDefault();
          setShowWheel(false);
        }
        return;
      }

      if (showInventoryRef.current) {
        if (e.code === 'Escape') {
          e.preventDefault();
          setShowInventory(false);
        }
        return;
      }

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        engine.pressFlap();
      } else if (e.code === 'Enter') {
        if (hudStateRef.current === 'TITLE_MENU' || hudStateRef.current === 'GAME_OVER') {
          e.preventDefault();
          engine.startGame();
        } else if (hudStateRef.current === 'LEVEL_COMPLETE') {
          e.preventDefault();
          engine.startNextLevel();
        }
      } else if (
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowRight' ||
        e.code === 'KeyE'
      ) {
        e.preventDefault();
        engine.triggerDash();
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        e.preventDefault();
        engine.togglePause();
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        engine.toggleMute();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        engine.releaseFlap();
      }
    };

    const handleBlur = () => engine.releaseFlap();

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (hud.state !== 'PLAYING') return;
    if (e.button === 2) {
      engineRef.current?.triggerDash();
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    engineRef.current?.pressFlap();
  };

  const handleCanvasPointerUp = () => {
    engineRef.current?.releaseFlap();
  };

  const activeChar = CHARACTERS[hud.selectedCharacter];
  const activeLevel = LEVEL_MAP[hud.selectedLevel] ?? CAMPAIGN_LEVELS[0];
  const nextLevelId = getNextLevelId(hud.selectedLevel);
  const maxPage = Math.ceil(MAX_CAMPAIGN_LEVEL / 4) - 1;
  const pageLevels = [
    ...CAMPAIGN_LEVELS.slice(levelPage * 4, levelPage * 4 + 4),
    ENDLESS_LEVEL,
  ];
  const dashReady = hud.dashCharge >= 100 && !hud.isDashing;
  const levelProgress =
    hud.targetDistance > 0
      ? Math.min(100, Math.round((hud.distance / hud.targetDistance) * 100))
      : 0;

  return (
    <div
      className="relative h-[100dvh] w-screen overflow-hidden bg-[#1e74c9]"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Full-viewport live game canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        className="block h-full w-full cursor-pointer touch-none"
        aria-label="Sora Wing flying game canvas"
      />

      {/* Active Play HUD — minimal, tidy, top-edge */}
      {hud.state !== 'TITLE_MENU' && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-4 px-4 pt-3 sm:px-6 sm:pt-4">
          {/* Left: Hearts & Dash Gauge */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3 rounded-xl bg-slate-950/55 px-3 py-2 text-white">
              <div className="flex items-center gap-1" aria-label={`Hearts: ${hud.hearts} of ${hud.maxHearts}`}>
                {Array.from({ length: hud.maxHearts }, (_, i) => (
                  <Heart
                    key={i}
                    className={`h-5 w-5 transition-transform duration-150 ${
                      i < hud.hearts
                        ? 'fill-rose-400 text-rose-100 scale-100'
                        : 'fill-slate-800/60 text-slate-400/70 scale-90'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-semibold tabular-nums text-white/95 whitespace-nowrap">
                {hud.hearts}/{hud.maxHearts}
              </span>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl bg-slate-950/55 px-3 py-1.5 text-white">
              <Wind
                className={`h-4 w-4 shrink-0 ${dashReady ? 'text-amber-300' : 'text-sky-200/80'}`}
              />
              <div className="h-2 w-24 overflow-hidden rounded-full bg-white/25 sm:w-28">
                <div
                  className={`h-full rounded-full transition-all duration-100 ${
                    hud.isDashing
                      ? 'bg-white'
                      : dashReady
                        ? 'bg-amber-300'
                        : 'bg-sky-300'
                  }`}
                  style={{ width: `${hud.isDashing ? 100 : hud.dashCharge}%` }}
                />
              </div>
              <span className="text-xs font-medium tabular-nums text-white/95 whitespace-nowrap">
                {hud.isDashing ? 'Dash' : dashReady ? 'Ready' : `${hud.dashCharge}%`}
              </span>
            </div>

            {activeChar.ability && (
              <div className="flex items-center gap-1.5 rounded-xl bg-slate-950/55 px-3 py-1 text-xs font-semibold text-amber-200">
                <Shield className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span className="tabular-nums whitespace-nowrap">
                  {activeChar.ability.id === 'shield'
                    ? hud.shieldActive
                      ? 'Shield Ready'
                      : `Shield ${hud.shieldCooldown}s`
                    : activeChar.ability.id === 'doubleStars'
                      ? '×1.25 Stars'
                      : activeChar.ability.id === 'slowBreeze'
                        ? 'Slow −22%'
                        : 'Dash Nova'}
                </span>
              </div>
            )}
          </div>

          {/* Right: Score, Distance, Stars + Utility buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-3 rounded-xl bg-slate-950/55 px-4 py-2 text-white sm:flex">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-xl font-bold tabular-nums leading-none">
                  {hud.score.toLocaleString()}
                </span>
                <span className="text-xs text-white/80">pts</span>
              </div>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <span className="text-sm font-semibold tabular-nums text-white/95 whitespace-nowrap">
                {hud.distance} m
              </span>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <div className="flex items-center gap-1 text-sm font-semibold tabular-nums text-amber-200 whitespace-nowrap">
                <Star className="h-4 w-4 fill-amber-300 text-amber-200" />
                {hud.stars}
              </div>
            </div>

            {/* Compact mobile score */}
            <div className="flex items-center gap-2 rounded-xl bg-slate-950/55 px-3 py-2 text-white sm:hidden">
              <span className="font-display text-lg font-bold tabular-nums leading-none">
                {hud.score.toLocaleString()}
              </span>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <span className="text-xs font-semibold tabular-nums">{hud.distance}m</span>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                aria-label={hud.muted ? 'Unmute sound' : 'Mute sound'}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950/55 text-white transition-colors hover:bg-slate-950/75"
              >
                {hud.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                aria-label={hud.state === 'PAUSED' ? 'Resume game' : 'Pause game'}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950/55 text-white transition-colors hover:bg-slate-950/75"
              >
                {hud.state === 'PAUSED' ? (
                  <Play className="h-5 w-5 fill-current" />
                ) : (
                  <Pause className="h-5 w-5 fill-current" />
                )}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Mobile/pointer controls: Dash on left, UP (jump) on right */}
      {hud.state === 'PLAYING' && (
        <>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              engineRef.current?.triggerDash();
            }}
            disabled={!dashReady}
            className={`fixed bottom-5 left-5 z-20 flex h-14 min-w-[96px] select-none touch-none items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold shadow-lg transition-all duration-150 whitespace-nowrap shrink-0 ${
              dashReady
                ? 'bg-amber-300 text-slate-950 hover:bg-amber-200 active:scale-95'
                : 'bg-slate-950/55 text-white/65'
            }`}
          >
            <Wind className="h-4 w-4" />
            Dash
          </button>

          <button
            type="button"
            aria-label="Jump up"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              engineRef.current?.pressFlap();
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              engineRef.current?.releaseFlap();
            }}
            onPointerCancel={() => engineRef.current?.releaseFlap()}
            onPointerLeave={() => engineRef.current?.releaseFlap()}
            className="fixed bottom-5 right-5 z-20 flex h-14 min-w-[96px] select-none touch-none items-center justify-center gap-1.5 rounded-2xl bg-white/95 px-5 font-display text-sm font-extrabold text-slate-950 shadow-lg ring-2 ring-white/80 transition-transform duration-100 active:scale-95 active:bg-sky-200 whitespace-nowrap shrink-0"
          >
            <ArrowUp className="h-5 w-5 stroke-[2.6]" />
            UP
          </button>
        </>
      )}

      {/* Subtle quiet Level Progress / Biome indicator tucked above Dash button */}
      {hud.state === 'PLAYING' && (
        <div className="pointer-events-none fixed bottom-22 left-5 z-10 flex flex-col gap-1.5">
          {!activeLevel.isEndless && (
            <div className="flex items-center gap-2 rounded-xl bg-slate-950/55 px-3 py-1.5 text-white">
              <span className="text-xs font-semibold whitespace-nowrap">
                Level {activeLevel.index}
              </span>
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/25 sm:w-32">
                <div
                  className="h-full rounded-full bg-amber-300 transition-all duration-150"
                  style={{ width: `${levelProgress}%` }}
                />
              </div>
              <span className="text-xs font-medium tabular-nums text-white/90 whitespace-nowrap">
                {Math.min(hud.distance, hud.targetDistance)}/{hud.targetDistance} m
              </span>
            </div>
          )}
          <div className="text-xs font-medium text-white/90 hud-text-shadow">
            {activeLevel.isEndless ? hud.biome : activeLevel.name}
            {hud.combo >= 2 && (
              <>
                <span className="mx-1.5 text-white/60" aria-hidden="true">
                  ·
                </span>
                <span className="font-semibold text-amber-200">Streak x{hud.combo}</span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Title Screen Overlay floating cleanly over live sky canvas */}
      {hud.state === 'TITLE_MENU' && (
        <div className="fixed inset-0 z-30 flex flex-col justify-between overflow-y-auto bg-gradient-to-b from-slate-950/30 via-slate-950/15 to-slate-950/45 px-4 py-4 sm:px-10 sm:py-6">
          {/* Minimal top utility row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 rounded-xl bg-slate-950/35 px-3 py-2 text-xs font-semibold text-white backdrop-blur-sm tabular-nums">
              <Star className="h-4 w-4 fill-amber-300 text-amber-200" />
              <span>{hud.totalStars.toLocaleString()} stars</span>
              {hud.freeSpins > 0 && (
                <>
                  <span className="text-white/45" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-amber-200">
                    {hud.freeSpins} free spin{hud.freeSpins === 1 ? '' : 's'}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2">
              {!isInstalled && (
                <button
                  type="button"
                  onClick={() => setShowInstallModal(true)}
                  className="flex h-10 items-center gap-1.5 rounded-xl bg-slate-950/40 px-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-slate-950/60 whitespace-nowrap shrink-0"
                >
                  <Smartphone className="h-4 w-4 text-amber-200" />
                  Get App
                </button>
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                aria-label={hud.muted ? 'Unmute sound' : 'Mute sound'}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950/35 text-white backdrop-blur-sm transition-colors hover:bg-slate-950/55"
              >
                {hud.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Center Title + Prominent Play Button + Flyers + Levels + Secondary Actions */}
          <div className="mx-auto my-auto flex w-full max-w-4xl flex-col items-center gap-3.5 py-2 text-center sm:gap-4">
            <div className="flex flex-col items-center gap-1.5">
              <div className="flex items-center justify-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="Sora Wing app icon"
                  className="h-12 w-12 rounded-[22%] shadow-[0_8px_20px_rgba(15,23,42,0.35)] ring-2 ring-white/85 sm:h-14 sm:w-14"
                />
                <h1
                  className="font-display text-4xl font-extrabold tracking-tight text-white hud-text-shadow sm:text-5xl"
                  style={{ textWrap: 'balance' }}
                >
                  Sora Wing
                </h1>
              </div>
              <p className="max-w-md text-xs font-medium text-white/95 hud-text-shadow sm:text-sm">
                Soar between colorful floating islands and unlock winged flyers.
              </p>
            </div>

            {/* Hero Play Button — unmistakable primary action */}
            <button
              type="button"
              onClick={() => engineRef.current?.startGame()}
              className="group inline-flex h-15 min-w-[220px] items-center justify-center gap-3 rounded-2xl bg-amber-300 px-12 font-display text-2xl font-extrabold tracking-wide text-slate-950 shadow-[0_14px_34px_rgba(15,23,42,0.34),0_0_0_4px_rgba(255,255,255,0.85)] transition-all duration-150 hover:scale-[1.04] hover:bg-amber-200 active:scale-[0.98] whitespace-nowrap shrink-0 sm:h-16 sm:min-w-[260px]"
            >
              <Play className="h-6 w-6 fill-slate-950 transition-transform duration-150 group-hover:translate-x-0.5" />
              PLAY
            </button>

            {/* Equipped Flyer Card + Open Full 16-Flyer Inventory */}
            <div className="flex w-full max-w-lg items-center gap-3 rounded-2xl border border-white/60 bg-white/90 p-2.5 text-left shadow-lg backdrop-blur-sm">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-sky-100 ring-2 ring-amber-300">
                <img
                  src={activeChar.portraitUrl}
                  alt={activeChar.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-display text-base font-bold text-slate-900">
                    {activeChar.name}
                  </span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold leading-none ${RARITY_COLORS[activeChar.rarity].bg} ${RARITY_COLORS[activeChar.rarity].text}`}
                  >
                    {activeChar.rarity}
                  </span>
                </div>
                <p className="truncate text-xs font-medium text-slate-600">
                  {activeChar.title} · {activeChar.trait}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.playUiClick();
                  setShowInventory(true);
                }}
                className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 font-display text-xs font-bold text-white shadow-sm transition-all hover:bg-slate-800 active:scale-[0.98] whitespace-nowrap tabular-nums sm:px-4 sm:text-sm"
              >
                <Backpack className="h-4 w-4 text-amber-300" />
                Inventory ({hud.unlockedCharacters.length}/{CHARACTER_LIST.length})
              </button>
            </div>

            {/* Paged Level Selector Strip (1,000 levels + Endless Sky) */}
            <div className="flex w-full flex-col items-center gap-2">
              <div className="flex w-full max-w-lg items-center justify-center gap-1.5">
                <button
                  type="button"
                  disabled={levelPage <= 0}
                  onClick={() => setLevelPage((p) => Math.max(0, p - 1))}
                  aria-label="Previous levels"
                  className="flex h-13 w-9 shrink-0 items-center justify-center rounded-xl border border-white/50 bg-white/75 text-slate-900 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {pageLevels.map((lvl) => {
                  const locked = !lvl.isEndless && lvl.index > hud.unlockedLevelIndex;
                  const selected = hud.selectedLevel === lvl.id;
                  const earned = hud.levelStars[lvl.id] || 0;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      disabled={locked}
                      onClick={() => engineRef.current?.selectLevel(lvl.id)}
                      aria-label={
                        locked
                          ? `Level ${lvl.index} ${lvl.name} locked`
                          : lvl.isEndless
                            ? 'Endless Sky mode'
                            : `Level ${lvl.index} ${lvl.name}`
                      }
                      aria-pressed={selected}
                      className={`flex h-13 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl border transition-all duration-150 min-w-0 ${
                        locked
                          ? 'cursor-not-allowed border-white/25 bg-slate-950/30 text-white/50'
                          : selected
                            ? 'scale-[1.04] border-amber-300 bg-white text-slate-950 shadow-lg ring-2 ring-amber-300/70'
                            : 'border-white/50 bg-white/75 text-slate-900 hover:bg-white/95'
                      }`}
                    >
                      {locked ? (
                        <span className="flex flex-col items-center gap-0.5">
                          <Lock className="h-3.5 w-3.5" />
                          <span className="text-[9px] font-semibold tabular-nums leading-none">
                            {lvl.index}
                          </span>
                        </span>
                      ) : (
                        <>
                          <span className="font-display text-xs font-bold leading-none whitespace-nowrap tabular-nums sm:text-sm">
                            {lvl.isEndless ? '∞' : lvl.index}
                          </span>
                          {!lvl.isEndless ? (
                            <span className="flex items-center gap-0.5">
                              {[1, 2, 3].map((n) => (
                                <Star
                                  key={n}
                                  className={`h-2.5 w-2.5 ${
                                    n <= earned
                                      ? 'fill-amber-400 text-amber-500'
                                      : 'fill-slate-300/80 text-slate-300'
                                  }`}
                                />
                              ))}
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium leading-none text-slate-600">
                              Free
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={levelPage >= maxPage}
                  onClick={() => setLevelPage((p) => Math.min(maxPage, p + 1))}
                  aria-label="Next levels"
                  className="flex h-13 w-9 shrink-0 items-center justify-center rounded-xl border border-white/50 bg-white/75 text-slate-900 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="text-xs font-medium text-white/95 hud-text-shadow">
                {activeLevel.isEndless ? (
                  <span>Endless Sky · Islands speed up the farther you fly</span>
                ) : (
                  <span className="tabular-nums">
                    Lv {activeLevel.index}/{MAX_CAMPAIGN_LEVEL} · {activeLevel.name} ·{' '}
                    {activeLevel.targetDistance} m · {activeLevel.starGoal}★ for 3/3
                  </span>
                )}
              </div>
            </div>

            {/* Secondary actions: Spin Wheel & Download */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.playUiClick();
                  setShowWheel(true);
                }}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-violet-600/95 px-5 font-display text-sm font-bold text-white shadow-lg transition-all duration-150 hover:scale-[1.02] hover:bg-violet-500 active:scale-[0.98] whitespace-nowrap shrink-0 sm:h-12 sm:text-base"
              >
                <Sparkles className="h-4 w-4" />
                {hud.wheelCooldownUntil > nowMs
                  ? `Spin (${formatCooldown(hud.wheelCooldownUntil - nowMs)})`
                  : hud.freeSpins > 0
                    ? `Spin Wheel (${hud.freeSpins})`
                    : 'Spin Wheel'}
              </button>
              <button
                type="button"
                onClick={() => setShowInstallModal(true)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/60 bg-white/85 px-5 font-display text-sm font-bold text-slate-900 shadow-lg backdrop-blur-sm transition-all duration-150 hover:bg-white active:scale-[0.98] whitespace-nowrap shrink-0 sm:h-12 sm:text-base"
              >
                <Download className="h-4 w-4" />
                {downloaded ? 'Saved!' : 'Download App'}
              </button>
            </div>
          </div>

          {/* Quiet controls & best record footer */}
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center text-xs font-medium text-white/90 hud-text-shadow sm:text-sm">
            <span>Hold Space or click to fly</span>
            <span aria-hidden="true">·</span>
            <span>Shift to dash</span>
            <span aria-hidden="true">·</span>
            <span>P to pause</span>
            {hud.bestScore > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums text-amber-200">
                  Best {hud.bestScore.toLocaleString()} pts ({hud.bestDistance} m)
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Character Inventory Modal (all 16 flyers) */}
      <InventoryModal
        open={showInventory}
        selectedCharacter={hud.selectedCharacter}
        unlockedCharacters={hud.unlockedCharacters}
        totalStars={hud.totalStars}
        onClose={() => setShowInventory(false)}
        onSelect={(id) => engineRef.current?.selectCharacter(id)}
        onUnlockWithStars={(id) =>
          engineRef.current?.unlockCharacterWithStars(id) ?? false
        }
        onOpenWheel={() => {
          setShowInventory(false);
          setShowWheel(true);
        }}
        onPlayNow={() => {
          setShowInventory(false);
          engineRef.current?.startGame();
        }}
      />

      {/* Sky Spin Wheel Modal */}
      <SpinWheelModal
        open={showWheel}
        unlockedCharacters={hud.unlockedCharacters}
        freeSpins={hud.freeSpins}
        totalStars={hud.totalStars}
        wheelShards={hud.wheelShards}
        wheelPity={hud.wheelPity}
        wheelLuckBoost={hud.wheelLuckBoost}
        wheelCooldownUntil={hud.wheelCooldownUntil}
        onClose={() => setShowWheel(false)}
        onConsumeSpin={() => engineRef.current?.consumeSpinCharge() ?? false}
        onApplyOutcome={(outcome) => engineRef.current?.applyWheelOutcome(outcome)}
        onTick={() => engineRef.current?.playWheelTick()}
        onFlyNow={() => {
          setShowWheel(false);
          engineRef.current?.startGame();
        }}
      />

      {/* Install App Modal showing the phone home-screen icon */}
      <InstallAppModal
        open={showInstallModal}
        isInstallable={isInstallable}
        isIOS={isIOS}
        isAndroid={isAndroid}
        isInIframe={isInIframe}
        downloading={downloading}
        downloaded={downloaded}
        onClose={() => setShowInstallModal(false)}
        onInstall={async () => {
          const accepted = await install();
          if (accepted) setShowInstallModal(false);
        }}
        onDownloadOffline={handleDownloadGame}
      />

      {/* Pause Modal */}
      {hud.state === 'PAUSED' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/40 px-4 backdrop-blur-sm">
          <div className="flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl bg-white/95 p-7 text-center shadow-2xl">
            <div className="flex flex-col gap-1">
              <h2 className="font-display text-3xl font-bold text-slate-900">Paused</h2>
              <p className="text-sm text-slate-600 tabular-nums">
                {activeChar.name}
                <span className="mx-1.5 text-slate-400" aria-hidden="true">
                  ·
                </span>
                {hud.distance} m
                <span className="mx-1.5 text-slate-400" aria-hidden="true">
                  ·
                </span>
                {hud.score.toLocaleString()} pts
              </p>
            </div>

            <div className="flex w-full flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-300 font-display text-base font-bold text-slate-950 transition-colors hover:bg-amber-200 whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-slate-950" />
                Resume
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.startGame()}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-100 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-200 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                Restart Run
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
              >
                <Users className="h-4 w-4" />
                Change Flyer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Level Complete Modal */}
      {hud.state === 'LEVEL_COMPLETE' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/45 px-4 backdrop-blur-sm">
          <div className="flex w-full max-w-md flex-col items-center gap-5 rounded-3xl bg-white/95 p-7 text-center shadow-2xl">
            <div className="flex flex-col items-center gap-1">
              <span className="text-xs font-semibold text-amber-700">
                Level {activeLevel.index} Cleared · +1 Free Spin
              </span>
              <h2 className="font-display text-3xl font-bold text-slate-900">
                {activeLevel.name}
              </h2>
            </div>

            <div className="flex items-center justify-center gap-2" aria-label={`Earned ${hud.earnedStars} out of 3 stars`}>
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`h-10 w-10 transition-transform duration-200 ${
                    n <= hud.earnedStars
                      ? 'scale-105 fill-amber-400 text-amber-500'
                      : 'scale-90 fill-slate-200 text-slate-300'
                  }`}
                />
              ))}
            </div>

            <div className="grid w-full grid-cols-3 gap-4 border-y border-slate-200/80 py-4">
              <div className="flex flex-col items-center">
                <span className="text-xs font-medium text-slate-500">Score</span>
                <span className="font-display text-xl font-bold tabular-nums text-slate-900">
                  {hud.score.toLocaleString()}
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs font-medium text-slate-500">Stars</span>
                <span className="font-display text-xl font-bold tabular-nums text-amber-600">
                  {hud.stars}/{hud.starGoal}
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs font-medium text-slate-500">Hearts</span>
                <span className="font-display text-xl font-bold tabular-nums text-rose-500">
                  {hud.hearts}/{hud.maxHearts}
                </span>
              </div>
            </div>

            <div className="flex w-full flex-col gap-2.5">
              <div className="flex w-full gap-2.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToTitle()}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-200 whitespace-nowrap"
                >
                  Levels
                </button>
                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.playUiClick();
                    setShowWheel(true);
                  }}
                  className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-3 text-sm font-bold text-white transition-colors hover:bg-violet-500 whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4" />
                  Spin
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.startGame()}
                  className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-200 whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4" />
                  Replay
                </button>
              </div>
              {nextLevelId ? (
                <button
                  type="button"
                  onClick={() => engineRef.current?.startNextLevel()}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-300 px-4 font-display text-base font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-200 whitespace-nowrap"
                >
                  Next Level
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.selectLevel('endless');
                    engineRef.current?.startGame();
                  }}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-300 px-4 font-display text-base font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-200 whitespace-nowrap"
                >
                  Endless Sky
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {hud.state === 'GAME_OVER' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/45 px-4 backdrop-blur-sm">
          <div className="flex w-full max-w-md flex-col items-center gap-6 rounded-3xl bg-white/95 p-7 text-center shadow-2xl">
            <div className="flex flex-col items-center gap-1">
              {hud.newRecord && (
                <span className="text-xs font-semibold text-amber-700">New Best Flight</span>
              )}
              <h2 className="font-display text-3xl font-bold text-slate-900">
                Flight Complete
              </h2>
              <p className="text-sm text-slate-600">
                {activeChar.name}
                <span className="mx-1.5 text-slate-400" aria-hidden="true">
                  ·
                </span>
                {hud.biome}
              </p>
            </div>

            <div className="grid w-full grid-cols-2 gap-x-6 gap-y-4 border-y border-slate-200/80 py-5">
              <div className="flex flex-col items-center">
                <span className="text-xs font-medium text-slate-500">Score</span>
                <span className="font-display text-2xl font-bold tabular-nums text-slate-900">
                  {hud.score.toLocaleString()}
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs font-medium text-slate-500">Distance</span>
                <span className="font-display text-2xl font-bold tabular-nums text-slate-900">
                  {hud.distance} m
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs font-medium text-slate-500">Stars</span>
                <span className="font-display text-xl font-bold tabular-nums text-amber-600">
                  {hud.stars}
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs font-medium text-slate-500">Best Score</span>
                <span className="font-display text-xl font-bold tabular-nums text-slate-700">
                  {hud.bestScore.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex w-full flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-slate-100 px-5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-200 whitespace-nowrap"
              >
                <Users className="h-4 w-4" />
                Change Flyer
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.startGame()}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-300 px-5 font-display text-base font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-200 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                Play Again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

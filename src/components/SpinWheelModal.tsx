import { useEffect, useRef, useState } from 'react';
import { Clock, Gem, RefreshCw, ShieldAlert, Sparkles, Star, X, Zap } from 'lucide-react';
import { CHARACTERS, SPIN_COST_STARS, WHEEL_UNLOCKABLE_IDS } from '../game/characters';
import { CharacterId } from '../game/types';
import {
  formatCooldown,
  pickWeightedSliceIndex,
  PITY_MAX,
  resolveWheelOutcome,
  SHARDS_TO_UNLOCK,
  WHEEL_SLICES,
  WheelOutcome,
} from '../game/wheel';

interface SpinWheelModalProps {
  open: boolean;
  unlockedCharacters: CharacterId[];
  freeSpins: number;
  totalStars: number;
  wheelShards: number;
  wheelPity: number;
  wheelLuckBoost: boolean;
  wheelCooldownUntil: number;
  onClose: () => void;
  onConsumeSpin: () => boolean;
  onApplyOutcome: (outcome: WheelOutcome) => void;
  onTick: () => void;
  onFlyNow: () => void;
}

const SLICE_COUNT = WHEEL_SLICES.length;
const SLICE_ANGLE = (Math.PI * 2) / SLICE_COUNT;

export function SpinWheelModal({
  open,
  unlockedCharacters,
  freeSpins,
  totalStars,
  wheelShards,
  wheelPity,
  wheelLuckBoost,
  wheelCooldownUntil,
  onClose,
  onConsumeSpin,
  onApplyOutcome,
  onTick,
  onFlyNow,
}: SpinWheelModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotationRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastSliceRef = useRef(-1);

  const [spinning, setSpinning] = useState(false);
  const [outcome, setOutcome] = useState<WheelOutcome | null>(null);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const cooldownLeftMs = Math.max(0, wheelCooldownUntil - nowMs);
  const onCooldown = cooldownLeftMs > 0;
  const canSpin = !onCooldown && (freeSpins > 0 || totalStars >= SPIN_COST_STARS);
  const remainingLocked = WHEEL_UNLOCKABLE_IDS.filter(
    (id) => !unlockedCharacters.includes(id)
  ).length;
  const isPityNext = wheelPity + 1 >= PITY_MAX && remainingLocked > 0;

  const drawWheel = (angle: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 292;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const r = 128;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    for (let i = 0; i < SLICE_COUNT; i++) {
      const slice = WHEEL_SLICES[i];
      const start = -Math.PI / 2 + i * SLICE_ANGLE - SLICE_ANGLE / 2;
      const end = start + SLICE_ANGLE;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, start, end);
      ctx.closePath();
      ctx.fillStyle = slice.color;
      ctx.fill();

      // Highlight rare character wedges with a thin golden inner arc
      if (slice.kind === 'character') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, r - 3, start + 0.02, end - 0.02);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Label inside wedge
      ctx.save();
      ctx.rotate(start + SLICE_ANGLE / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = slice.textColor;
      ctx.font = '800 12.5px "Bricolage Grotesque", system-ui, sans-serif';
      ctx.fillText(slice.label, r - 12, -4);
      ctx.globalAlpha = 0.88;
      ctx.font = '600 9.5px "DM Sans", system-ui, sans-serif';
      ctx.fillText(slice.subLabel, r - 12, 9);
      ctx.restore();
    }

    // Outer gold rim
    ctx.beginPath();
    ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
    ctx.strokeStyle = wheelLuckBoost || isPityNext ? '#5eead4' : '#fcd34d';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = wheelLuckBoost || isPityNext ? '#0f766e' : '#92400e';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Decorative pin bulbs around rim
    for (let i = 0; i < SLICE_COUNT; i++) {
      const a = -Math.PI / 2 + i * SLICE_ANGLE - SLICE_ANGLE / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4), 3.2, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#fef08a';
      ctx.fill();
    }

    // Center hub button
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#fff9db';
    ctx.fill();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Golden 5-point star in center hub
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? 11 : 5;
      if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Top pointer triangle (stationary)
    ctx.save();
    ctx.translate(cx, 12);
    ctx.fillStyle = '#f43f5e';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 21);
    ctx.lineTo(-13, -4);
    ctx.lineTo(13, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  useEffect(() => {
    if (open) {
      setOutcome(null);
      setPortraitFailed(false);
      setNowMs(Date.now());
      drawWheel(rotationRef.current);
    } else if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      setSpinning(false);
    }
  }, [open, wheelLuckBoost, isPityNext]);

  useEffect(() => {
    if (!open || wheelCooldownUntil <= Date.now()) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, wheelCooldownUntil]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  if (!open) return null;

  const handleSpin = () => {
    if (spinning || !canSpin) return;
    const paid = onConsumeSpin();
    if (!paid) return;

    setOutcome(null);
    setPortraitFailed(false);
    setSpinning(true);

    const spinState = {
      unlockedCharacters,
      shards: wheelShards,
      pity: wheelPity,
      luckBoost: wheelLuckBoost,
    };

    const targetIndex = pickWeightedSliceIndex(spinState);
    const resolved = resolveWheelOutcome(targetIndex, spinState);

    const currentMod = ((rotationRef.current % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const desiredMod =
      ((Math.PI * 2 - targetIndex * SLICE_ANGLE) % (Math.PI * 2) + Math.PI * 2) %
      (Math.PI * 2);
    const deltaMod = (desiredMod - currentMod + Math.PI * 2) % (Math.PI * 2);
    const jitter = (Math.random() - 0.5) * SLICE_ANGLE * 0.42;
    const extraTurns = 7 * Math.PI * 2;
    const startAngle = rotationRef.current;
    const endAngle = startAngle + extraTurns + deltaMod + jitter;
    const duration = 4800; // Suspenseful slow glide past the thin character wedges
    const startTs = performance.now();
    lastSliceRef.current = -1;

    const step = (ts: number) => {
      const t = Math.min(1, (ts - startTs) / duration);
      // Long dramatic quartic ease-out
      const eased = 1 - Math.pow(1 - t, 4.2);
      const angle = startAngle + (endAngle - startAngle) * eased;
      rotationRef.current = angle;
      drawWheel(angle);

      const norm = ((-angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const sliceAtTop = Math.floor((norm + SLICE_ANGLE / 2) / SLICE_ANGLE) % SLICE_COUNT;
      if (sliceAtTop !== lastSliceRef.current) {
        lastSliceRef.current = sliceAtTop;
        onTick();
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        setSpinning(false);
        setOutcome(resolved);
        onApplyOutcome(resolved);
      }
    };

    rafRef.current = requestAnimationFrame(step);
  };

  const wonChar = outcome?.unlockedCharId ? CHARACTERS[outcome.unlockedCharId] : null;
  const shardPct = Math.min(100, Math.round((wheelShards / SHARDS_TO_UNLOCK) * 100));
  const pityPct = Math.min(100, Math.round((wheelPity / PITY_MAX) * 100));

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-slate-950/55 px-4 py-4 backdrop-blur-sm">
      <div className="relative my-auto flex w-full max-w-md flex-col items-center gap-3 rounded-3xl bg-white/95 p-5 text-center shadow-2xl sm:p-6">
        <button
          type="button"
          onClick={onClose}
          disabled={spinning}
          aria-label="Close spin wheel"
          className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center gap-0.5">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Sky Spin Wheel
          </h2>
          <p className="text-xs font-medium text-slate-600 tabular-nums">
            {onCooldown && !spinning
              ? `Next draw in ${formatCooldown(cooldownLeftMs)}`
              : freeSpins > 0
                ? `${freeSpins} free spin${freeSpins === 1 ? '' : 's'}`
                : `${SPIN_COST_STARS} stars per spin`}
            <span className="mx-1.5 text-slate-400" aria-hidden="true">
              ·
            </span>
            {totalStars} stars
            <span className="mx-1.5 text-slate-400" aria-hidden="true">
              ·
            </span>
            {remainingLocked > 0 ? `${remainingLocked} left` : 'All unlocked'}
          </p>
        </div>

        {/* Progress bars: Character Shards & Guarantee Meter */}
        <div className="grid w-full grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1 rounded-xl bg-emerald-50 px-3 py-2 text-left ring-1 ring-emerald-200/80">
            <div className="flex items-center justify-between text-[11px] font-bold text-emerald-900 tabular-nums">
              <span className="flex items-center gap-1">
                <Gem className="h-3.5 w-3.5 text-emerald-600" />
                Shards
              </span>
              <span>
                {wheelShards}/{SHARDS_TO_UNLOCK}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-200/70">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-200"
                style={{ width: `${shardPct}%` }}
              />
            </div>
          </div>

          <div
            className={`flex flex-col gap-1 rounded-xl px-3 py-2 text-left ring-1 ${
              isPityNext
                ? 'bg-amber-50 ring-amber-300'
                : 'bg-slate-50 ring-slate-200/80'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-800 tabular-nums">
              <span>{isPityNext ? 'Guaranteed!' : 'Pity'}</span>
              <span>
                {wheelPity}/{PITY_MAX}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  isPityNext ? 'bg-amber-400' : 'bg-violet-500'
                }`}
                style={{ width: `${isPityNext ? 100 : pityPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Wheel Canvas */}
        <div className="relative flex items-center justify-center">
          <canvas ref={canvasRef} className="block h-[292px] w-[292px]" />
        </div>

        {/* Active Boost / Odds Info */}
        {wheelLuckBoost && !spinning && (
          <div className="flex items-center gap-1.5 rounded-xl bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 ring-1 ring-teal-200">
            <Zap className="h-3.5 w-3.5 fill-teal-500 text-teal-600" />
            2× Luck Active — Double flyer odds this spin!
          </div>
        )}

        {/* Reward Result Panel */}
        {outcome ? (
          <div
            className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left ring-1 ${
              wonChar
                ? 'bg-amber-50 ring-amber-300'
                : outcome.isMiss
                  ? 'bg-slate-100 ring-slate-200'
                  : outcome.shardsWon > 0
                    ? 'bg-emerald-50 ring-emerald-200'
                    : outcome.luckActivated
                      ? 'bg-teal-50 ring-teal-200'
                      : outcome.bonusSpinsWon > 0
                        ? 'bg-pink-50 ring-pink-200'
                        : 'bg-amber-50/80 ring-amber-200/80'
            }`}
          >
            {wonChar ? (
              <div className="h-13 w-13 shrink-0 overflow-hidden rounded-xl bg-sky-100 ring-2 ring-amber-300">
                {!portraitFailed ? (
                  <img
                    src={wonChar.portraitUrl}
                    alt={`${wonChar.name}, ${wonChar.title}`}
                    referrerPolicy="no-referrer"
                    onError={() => setPortraitFailed(true)}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div
                    className="flex h-full w-full items-center justify-center font-display text-xl font-bold text-white"
                    style={{ background: wonChar.palette.accentHex }}
                  >
                    {wonChar.name[0]}
                  </div>
                )}
              </div>
            ) : (
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  outcome.isMiss
                    ? 'bg-slate-300 text-slate-700'
                    : outcome.shardsWon > 0
                      ? 'bg-emerald-500 text-white'
                      : outcome.luckActivated
                        ? 'bg-teal-500 text-white'
                        : outcome.bonusSpinsWon > 0
                          ? 'bg-pink-500 text-white'
                          : 'bg-amber-300 text-slate-950'
                }`}
              >
                {outcome.isMiss ? (
                  <ShieldAlert className="h-5 w-5" />
                ) : outcome.shardsWon > 0 ? (
                  <Gem className="h-5 w-5" />
                ) : outcome.luckActivated ? (
                  <Zap className="h-5 w-5 fill-current" />
                ) : outcome.bonusSpinsWon > 0 ? (
                  <RefreshCw className="h-5 w-5" />
                ) : (
                  <Star className="h-5 w-5 fill-slate-950" />
                )}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="font-display text-base font-bold text-slate-900">
                {outcome.headline}
              </div>
              <div className="truncate text-xs text-slate-600">{outcome.detail}</div>
            </div>
            {wonChar && (
              <button
                type="button"
                onClick={onFlyNow}
                className="shrink-0 rounded-xl bg-amber-300 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-200 whitespace-nowrap"
              >
                Play
              </button>
            )}
          </div>
        ) : (
          <p className="text-[11px] font-medium text-slate-500 tabular-nums">
            Odds: Rare {wheelLuckBoost ? '12%' : '6%'} · Epic{' '}
            {wheelLuckBoost ? '6%' : '3%'} · Mythic {wheelLuckBoost ? '3%' : '1.5%'} · 5 Shards = Unlock
          </p>
        )}

        <div className="flex w-full gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={spinning}
            className="h-12 rounded-xl bg-slate-100 px-5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-200 disabled:opacity-40 whitespace-nowrap"
          >
            Back
          </button>
          <button
            type="button"
            onClick={handleSpin}
            disabled={spinning || !canSpin}
            className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-xl font-display text-base font-bold transition-all whitespace-nowrap tabular-nums ${
              spinning
                ? 'bg-amber-200 text-slate-700'
                : onCooldown
                  ? 'cursor-not-allowed bg-slate-200 text-slate-600'
                  : canSpin
                    ? isPityNext
                      ? 'bg-gradient-to-r from-amber-300 to-yellow-300 text-slate-950 shadow-md ring-2 ring-amber-400 hover:brightness-105 active:scale-[0.98]'
                      : 'bg-amber-300 text-slate-950 shadow-sm hover:bg-amber-200 active:scale-[0.98]'
                    : 'cursor-not-allowed bg-slate-200 text-slate-500'
            }`}
          >
            {onCooldown && !spinning ? (
              <Clock className="h-4 w-4" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {spinning
              ? 'Spinning...'
              : onCooldown
                ? `Wait ${formatCooldown(cooldownLeftMs)}`
                : freeSpins > 0
                  ? isPityNext
                    ? 'Guaranteed Spin'
                    : 'Spin Free'
                  : canSpin
                    ? isPityNext
                      ? `Guaranteed (${SPIN_COST_STARS} ★)`
                      : `Spin (${SPIN_COST_STARS} ★)`
                    : `Need ${SPIN_COST_STARS} ★`}
          </button>
        </div>
      </div>
    </div>
  );
}

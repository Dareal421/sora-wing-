import { useMemo, useState } from 'react';
import {
  Check,
  Heart,
  Lock,
  Magnet,
  Play,
  Shield,
  Sparkles,
  Star,
  Wind,
  X,
} from 'lucide-react';
import {
  CHARACTER_LIST,
  CHARACTERS,
  RARITY_COLORS,
} from '../game/characters';
import { CharacterDef, CharacterId } from '../game/types';

type InventoryFilter = 'all' | 'owned' | 'shop' | 'wheel';

interface InventoryModalProps {
  open: boolean;
  selectedCharacter: CharacterId;
  unlockedCharacters: CharacterId[];
  totalStars: number;
  onClose: () => void;
  onSelect: (id: CharacterId) => void;
  onUnlockWithStars: (id: CharacterId) => boolean;
  onOpenWheel: () => void;
  onPlayNow: () => void;
}

function FlyerTile({
  char,
  isEquipped,
  isUnlocked,
  isPreviewed,
  onClick,
}: {
  char: CharacterDef;
  isEquipped: boolean;
  isUnlocked: boolean;
  isPreviewed: boolean;
  onClick: () => void;
}) {
  const [imgErr, setImgErr] = useState(false);
  const rc = RARITY_COLORS[char.rarity];

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border text-left transition-all duration-150 ${
        isPreviewed
          ? 'border-amber-400 bg-white shadow-md ring-2 ring-amber-300'
          : isEquipped
            ? 'border-emerald-400 bg-emerald-50/40'
            : isUnlocked
              ? 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
              : 'border-slate-200/80 bg-slate-50/80 hover:border-slate-300'
      }`}
    >
      <div className="relative aspect-square w-full overflow-hidden bg-sky-100">
        {!imgErr ? (
          <img
            src={char.portraitUrl}
            alt={`${char.name}, ${char.title}`}
            referrerPolicy="no-referrer"
            onError={() => setImgErr(true)}
            className={`h-full w-full object-cover object-top transition-transform duration-200 ${
              isUnlocked ? 'group-hover:scale-105' : 'opacity-50 grayscale-[35%]'
            }`}
          />
        ) : (
          <div
            className={`flex h-full w-full items-center justify-center font-display text-2xl font-bold text-white ${
              isUnlocked ? '' : 'opacity-50'
            }`}
            style={{
              background: `linear-gradient(135deg, ${char.palette.hair}, ${char.palette.scarf})`,
            }}
          >
            {char.name[0]}
          </div>
        )}

        {!isUnlocked && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/25">
            <Lock className="h-5 w-5 text-white drop-shadow" />
          </div>
        )}

        {isEquipped && (
          <div className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
            <Check className="h-3.5 w-3.5 stroke-[3]" />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-0.5 p-2">
        <div className="flex items-center justify-between gap-1">
          <span className="truncate font-display text-xs font-bold text-slate-900">
            {char.name}
          </span>
          <span
            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-bold leading-none ${rc.bg} ${rc.text}`}
          >
            {char.rarity}
          </span>
        </div>
        <span className="truncate text-[10px] font-medium text-slate-500 tabular-nums">
          {isUnlocked
            ? char.trait
            : char.unlockSource === 'shop'
              ? `★ ${char.shopCost?.toLocaleString()}`
              : 'Spin Wheel'}
        </span>
      </div>
    </button>
  );
}

export function InventoryModal({
  open,
  selectedCharacter,
  unlockedCharacters,
  totalStars,
  onClose,
  onSelect,
  onUnlockWithStars,
  onOpenWheel,
  onPlayNow,
}: InventoryModalProps) {
  const [filter, setFilter] = useState<InventoryFilter>('all');
  const [previewId, setPreviewId] = useState<CharacterId>(selectedCharacter);

  const filtered = useMemo(() => {
    return CHARACTER_LIST.filter((c) => {
      const owned = unlockedCharacters.includes(c.id);
      if (filter === 'owned') return owned;
      if (filter === 'shop') return c.unlockSource === 'shop';
      if (filter === 'wheel') return c.unlockSource === 'wheel';
      return true;
    });
  }, [filter, unlockedCharacters]);

  if (!open) return null;

  const active = CHARACTERS[previewId] ?? CHARACTERS[selectedCharacter];
  const isUnlocked = unlockedCharacters.includes(active.id);
  const isEquipped = selectedCharacter === active.id;
  const rc = RARITY_COLORS[active.rarity];
  const hearts = active.stats.maxHearts ?? 3;
  const magnet = active.stats.starMagnetRadius ?? 0;
  const glidePct = Math.round(Math.min(100, ((1020 - active.stats.gravity) / 340) * 100));
  const dashPct = Math.round(
    Math.min(100, ((active.stats.dashSpeedBonus - 200) / 180) * 100)
  );
  const canAfford =
    active.unlockSource === 'shop' &&
    typeof active.shopCost === 'number' &&
    totalStars >= active.shopCost;

  const handleTileClick = (id: CharacterId) => {
    setPreviewId(id);
    if (unlockedCharacters.includes(id)) {
      onSelect(id);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5">
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white/97 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-4">
          <div className="flex flex-col">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Flyer Inventory
            </h2>
            <p className="text-xs font-medium text-slate-500 tabular-nums">
              {unlockedCharacters.length}/{CHARACTER_LIST.length} unlocked ·{' '}
              <span className="font-bold text-amber-600">
                ★ {totalStars.toLocaleString()} stars
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inventory"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Filter tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-2.5">
          {(
            [
              ['all', `All (${CHARACTER_LIST.length})`],
              ['owned', `Owned (${unlockedCharacters.length})`],
              [
                'shop',
                `Star Shop (${CHARACTER_LIST.filter((c) => c.unlockSource === 'shop').length})`,
              ],
              [
                'wheel',
                `Wheel (${CHARACTER_LIST.filter((c) => c.unlockSource === 'wheel').length})`,
              ],
            ] as [InventoryFilter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                filter === key
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body: Preview Panel + Scrollable 16-Flyer Grid */}
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 sm:flex-row sm:p-5">
          {/* Selected Flyer Detail Panel */}
          <div className="flex w-full shrink-0 flex-col gap-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/80 sm:w-64">
            <div className="flex items-center gap-3 sm:flex-col sm:items-stretch">
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-sky-100 shadow-sm sm:h-48 sm:w-full">
                <img
                  src={active.portraitUrl}
                  alt={active.name}
                  referrerPolicy="no-referrer"
                  className={`h-full w-full object-cover object-top ${
                    isUnlocked ? '' : 'opacity-65 grayscale-[30%]'
                  }`}
                />
                <span
                  className={`absolute left-2 top-2 rounded-lg px-2 py-0.5 text-[10px] font-bold shadow-sm ring-1 ${rc.bg} ${rc.text} ${rc.ring}`}
                >
                  {active.rarity}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="font-display text-xl font-bold text-slate-900 leading-tight">
                  {active.name}
                </h3>
                <p className="text-xs font-medium text-slate-500">{active.title}</p>
                <p className="mt-1 text-xs font-bold text-amber-700">{active.trait}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 ring-1 ring-slate-200">
                    <Heart className="h-3 w-3 fill-rose-400 text-rose-500" />
                    {hearts}
                  </span>
                  {magnet > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 ring-1 ring-slate-200">
                      <Magnet className="h-3 w-3 text-violet-600" />
                      {magnet}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 capitalize ring-1 ring-slate-200">
                    <Wind className="h-3 w-3 text-sky-600" />
                    {active.wingStyle}
                  </span>
                </div>
              </div>
            </div>

            {active.ability && (
              <div className="rounded-xl bg-amber-50 p-2.5 text-left ring-1 ring-amber-200/80">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                  <Shield className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>Hero Ability: {active.ability.name}</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-amber-800/90">
                  {active.ability.description}
                </p>
              </div>
            )}

            {/* Compact stat bars */}
            <div className="flex flex-col gap-2 text-[11px] font-semibold text-slate-600">
              <div>
                <div className="mb-0.5 flex justify-between">
                  <span>Glide</span>
                  <span className="tabular-nums">{glidePct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-sky-500"
                    style={{ width: `${Math.max(20, glidePct)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="mb-0.5 flex justify-between">
                  <span>Dash Power</span>
                  <span className="tabular-nums">{dashPct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-amber-400"
                    style={{ width: `${Math.max(20, dashPct)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Action button */}
            <div className="mt-auto flex flex-col gap-2">
              {isUnlocked ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(active.id);
                      onPlayNow();
                    }}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-300 font-display text-sm font-bold text-slate-950 shadow-sm hover:bg-amber-200 active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 fill-slate-950" />
                    {isEquipped ? `Play as ${active.name}` : `Equip & Play`}
                  </button>
                  {!isEquipped && (
                    <button
                      type="button"
                      onClick={() => onSelect(active.id)}
                      className="flex h-10 w-full items-center justify-center rounded-xl bg-white text-xs font-bold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-100"
                    >
                      Equip
                    </button>
                  )}
                </>
              ) : active.unlockSource === 'shop' ? (
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onUnlockWithStars(active.id)}
                  className={`flex h-11 w-full items-center justify-center gap-1.5 rounded-xl font-display text-sm font-bold transition-all ${
                    canAfford
                      ? 'bg-amber-300 text-slate-950 shadow-sm hover:bg-amber-200 active:scale-[0.98]'
                      : 'cursor-not-allowed bg-slate-200 text-slate-500'
                  }`}
                >
                  <Star className="h-4 w-4 fill-current" />
                  {canAfford
                    ? `Unlock (${active.shopCost?.toLocaleString()} ★)`
                    : `Need ${active.shopCost?.toLocaleString()} ★`}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenWheel}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 font-display text-sm font-bold text-white shadow-sm hover:bg-violet-500 active:scale-[0.98]"
                >
                  <Sparkles className="h-4 w-4" />
                  Win on Spin Wheel
                </button>
              )}
            </div>
          </div>

          {/* 16-Flyer Grid */}
          <div className="grid min-w-0 flex-1 grid-cols-3 content-start gap-2.5 sm:grid-cols-4">
            {filtered.map((char) => (
              <FlyerTile
                key={char.id}
                char={char}
                isEquipped={selectedCharacter === char.id}
                isUnlocked={unlockedCharacters.includes(char.id)}
                isPreviewed={active.id === char.id}
                onClick={() => handleTileClick(char.id)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

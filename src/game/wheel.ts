import { CHARACTERS, WHEEL_UNLOCKABLE_IDS } from './characters';
import { CharacterId, CharacterRarity } from './types';

export const SHARDS_TO_UNLOCK = 5;
export const PITY_MAX = 20;
export const WHEEL_COOLDOWN_MS = 10 * 60 * 1000;

export function formatCooldown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export type WheelRarityTier = Exclude<CharacterRarity, 'Starter'>;

export const CHARACTER_RARITY: Partial<Record<CharacterId, WheelRarityTier>> = {
  hana: 'Rare',
  yumi: 'Rare',
  taro: 'Rare',
  sora: 'Epic',
  nao: 'Epic',
  akane: 'Epic',
  yuki: 'Mythic',
  luna: 'Mythic',
};

export type WheelSliceKind =
  | 'character'
  | 'shard'
  | 'stars'
  | 'bonus_spin'
  | 'luck'
  | 'miss';

export interface WheelSlice {
  id: string;
  label: string;
  subLabel: string;
  color: string;
  textColor: string;
  kind: WheelSliceKind;
  rarity?: WheelRarityTier;
  stars?: number;
}

// 12-wedge wheel with Rare/Epic/Mythic flyer pools, shards, misses, luck boost, and bonus spins
export const WHEEL_SLICES: WheelSlice[] = [
  {
    id: 'mythic',
    label: 'Mythic',
    subLabel: 'Flyer',
    color: '#312e81',
    textColor: '#fef08a',
    kind: 'character',
    rarity: 'Mythic',
  },
  {
    id: 'miss1',
    label: 'Miss',
    subLabel: 'No Prize',
    color: '#475569',
    textColor: '#f1f5f9',
    kind: 'miss',
  },
  {
    id: 'stars5',
    label: '+5 ★',
    subLabel: 'Stars',
    color: '#fbbf24',
    textColor: '#0f172a',
    kind: 'stars',
    stars: 5,
  },
  {
    id: 'shard1',
    label: '+1 Shard',
    subLabel: 'Collect 5',
    color: '#059669',
    textColor: '#ffffff',
    kind: 'shard',
  },
  {
    id: 'rare',
    label: 'Rare',
    subLabel: 'Flyer',
    color: '#7c3aed',
    textColor: '#ffffff',
    kind: 'character',
    rarity: 'Rare',
  },
  {
    id: 'stars8',
    label: '+8 ★',
    subLabel: 'Stars',
    color: '#38bdf8',
    textColor: '#0f172a',
    kind: 'stars',
    stars: 8,
  },
  {
    id: 'miss2',
    label: 'Miss',
    subLabel: 'No Prize',
    color: '#64748b',
    textColor: '#f1f5f9',
    kind: 'miss',
  },
  {
    id: 'bonus_spin',
    label: '+1 Spin',
    subLabel: 'Free',
    color: '#ec4899',
    textColor: '#ffffff',
    kind: 'bonus_spin',
  },
  {
    id: 'epic',
    label: 'Epic',
    subLabel: 'Flyer',
    color: '#ea580c',
    textColor: '#fef08a',
    kind: 'character',
    rarity: 'Epic',
  },
  {
    id: 'stars10',
    label: '+10 ★',
    subLabel: 'Stars',
    color: '#fde047',
    textColor: '#0f172a',
    kind: 'stars',
    stars: 10,
  },
  {
    id: 'luck',
    label: '2× Luck',
    subLabel: 'Next Spin',
    color: '#14b8a6',
    textColor: '#ffffff',
    kind: 'luck',
  },
  {
    id: 'shard2',
    label: '+1 Shard',
    subLabel: 'Collect 5',
    color: '#10b981',
    textColor: '#ffffff',
    kind: 'shard',
  },
];

export interface WheelSpinState {
  unlockedCharacters: CharacterId[];
  shards: number;
  pity: number;
  luckBoost: boolean;
}

export interface WheelOutcome {
  sliceIndex: number;
  slice: WheelSlice;
  unlockedCharId: CharacterId | null;
  unlockedViaShards: boolean;
  unlockedViaPity: boolean;
  duplicateBonusStars: number;
  starsWon: number;
  shardsWon: number;
  bonusSpinsWon: number;
  luckActivated: boolean;
  isMiss: boolean;
  headline: string;
  detail: string;
}

function getLockedByRarity(unlocked: CharacterId[], rarity: WheelRarityTier): CharacterId[] {
  return WHEEL_UNLOCKABLE_IDS.filter(
    (id) => !unlocked.includes(id) && CHARACTER_RARITY[id] === rarity
  );
}

/**
 * Picks a weighted slice index where characters stay genuinely rare:
 * - Rare Flyer (Hana/Yumi/Taro): ~6% base (doubled with 2× Luck)
 * - Epic Flyer (Sora/Nao/Akane): ~3% base
 * - Mythic Flyer (Yuki/Luna): ~1.5% base
 * - Shards: ~20% combined (5 shards guarantee a random locked wheel flyer)
 * - Pity at 20 spins guarantees a locked wheel character!
 */
export function pickWeightedSliceIndex(state: WheelSpinState): number {
  const { unlockedCharacters, pity, luckBoost } = state;
  const lockedCharSlices = WHEEL_SLICES.map((s, idx) => ({ s, idx })).filter(
    ({ s }) =>
      s.kind === 'character' &&
      s.rarity &&
      getLockedByRarity(unlockedCharacters, s.rarity).length > 0
  );

  // Guaranteed character on pity spin if any wheel flyers remain locked
  if (pity + 1 >= PITY_MAX && lockedCharSlices.length > 0) {
    const pick =
      lockedCharSlices[Math.floor(Math.random() * lockedCharSlices.length)];
    return pick.idx;
  }

  const mult = luckBoost ? 2 : 1;
  const weights = WHEEL_SLICES.map((s) => {
    if (s.kind === 'character' && s.rarity) {
      if (getLockedByRarity(unlockedCharacters, s.rarity).length === 0) {
        return 3; // Already finished this tier
      }
      if (s.rarity === 'Rare') return 6 * mult;
      if (s.rarity === 'Epic') return 3 * mult;
      return 1.5 * mult; // Mythic
    }
    if (s.kind === 'shard') return luckBoost ? 12 : 10;
    if (s.kind === 'miss') return luckBoost ? 6 : 9;
    if (s.kind === 'bonus_spin') return 10;
    if (s.kind === 'luck') return luckBoost ? 4 : 7.5;
    if (s.stars === 10) return 10;
    if (s.stars === 8) return 11;
    return 13;
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return 2;
}

export function resolveWheelOutcome(
  sliceIndex: number,
  state: WheelSpinState
): WheelOutcome {
  const { unlockedCharacters, shards, pity } = state;
  const slice = WHEEL_SLICES[sliceIndex];
  const allLockedWheelIds = WHEEL_UNLOCKABLE_IDS.filter(
    (id) => !unlockedCharacters.includes(id)
  );
  const wasPity = pity + 1 >= PITY_MAX && allLockedWheelIds.length > 0;

  if (slice.kind === 'character' && slice.rarity) {
    const tierLocked = getLockedByRarity(unlockedCharacters, slice.rarity);
    const pool = tierLocked.length > 0 ? tierLocked : allLockedWheelIds;
    if (pool.length > 0) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const ch = CHARACTERS[pick];
      const rarity = CHARACTER_RARITY[pick] ?? slice.rarity;
      return {
        sliceIndex,
        slice,
        unlockedCharId: pick,
        unlockedViaShards: false,
        unlockedViaPity: wasPity,
        duplicateBonusStars: 0,
        starsWon: 0,
        shardsWon: 0,
        bonusSpinsWon: 0,
        luckActivated: false,
        isMiss: false,
        headline: wasPity ? `Pity Unlock: ${ch.name}!` : `Unlocked ${ch.name}!`,
        detail: `${rarity} · ${ch.trait}`,
      };
    }
    return {
      sliceIndex,
      slice,
      unlockedCharId: null,
      unlockedViaShards: false,
      unlockedViaPity: false,
      duplicateBonusStars: 30,
      starsWon: 30,
      shardsWon: 0,
      bonusSpinsWon: 0,
      luckActivated: false,
      isMiss: false,
      headline: '+30 Stars',
      detail: `All wheel flyers unlocked`,
    };
  }

  if (slice.kind === 'shard') {
    if (allLockedWheelIds.length === 0) {
      return {
        sliceIndex,
        slice,
        unlockedCharId: null,
        unlockedViaShards: false,
        unlockedViaPity: false,
        duplicateBonusStars: 20,
        starsWon: 20,
        shardsWon: 0,
        bonusSpinsWon: 0,
        luckActivated: false,
        isMiss: false,
        headline: '+20 Stars',
        detail: 'All wheel flyers already unlocked',
      };
    }
    const nextShards = shards + 1;
    if (nextShards >= SHARDS_TO_UNLOCK) {
      const pick =
        allLockedWheelIds[Math.floor(Math.random() * allLockedWheelIds.length)];
      const ch = CHARACTERS[pick];
      const rarity = CHARACTER_RARITY[pick] ?? 'Rare';
      return {
        sliceIndex,
        slice,
        unlockedCharId: pick,
        unlockedViaShards: true,
        unlockedViaPity: false,
        duplicateBonusStars: 0,
        starsWon: 0,
        shardsWon: 1,
        bonusSpinsWon: 0,
        luckActivated: false,
        isMiss: false,
        headline: `Shards Full: ${ch.name}!`,
        detail: `${rarity} · ${ch.trait}`,
      };
    }
    return {
      sliceIndex,
      slice,
      unlockedCharId: null,
      unlockedViaShards: false,
      unlockedViaPity: false,
      duplicateBonusStars: 0,
      starsWon: 0,
      shardsWon: 1,
      bonusSpinsWon: 0,
      luckActivated: false,
      isMiss: false,
      headline: `+1 Character Shard`,
      detail: `${nextShards}/${SHARDS_TO_UNLOCK} shards toward a wheel flyer`,
    };
  }

  if (slice.kind === 'bonus_spin') {
    return {
      sliceIndex,
      slice,
      unlockedCharId: null,
      unlockedViaShards: false,
      unlockedViaPity: false,
      duplicateBonusStars: 0,
      starsWon: 0,
      shardsWon: 0,
      bonusSpinsWon: 1,
      luckActivated: false,
      isMiss: false,
      headline: '+1 Free Spin!',
      detail: 'Try again right away',
    };
  }

  if (slice.kind === 'luck') {
    return {
      sliceIndex,
      slice,
      unlockedCharId: null,
      unlockedViaShards: false,
      unlockedViaPity: false,
      duplicateBonusStars: 0,
      starsWon: 0,
      shardsWon: 0,
      bonusSpinsWon: 0,
      luckActivated: true,
      isMiss: false,
      headline: '2× Luck Ready!',
      detail: 'Double flyer odds on your next spin',
    };
  }

  if (slice.kind === 'miss') {
    return {
      sliceIndex,
      slice,
      unlockedCharId: null,
      unlockedViaShards: false,
      unlockedViaPity: false,
      duplicateBonusStars: 0,
      starsWon: 0,
      shardsWon: 0,
      bonusSpinsWon: 0,
      luckActivated: false,
      isMiss: true,
      headline: 'So Close!',
      detail: 'No prize — pity meter moved up +1',
    };
  }

  const amt = slice.stars || 5;
  return {
    sliceIndex,
    slice,
    unlockedCharId: null,
    unlockedViaShards: false,
    unlockedViaPity: false,
    duplicateBonusStars: 0,
    starsWon: amt,
    shardsWon: 0,
    bonusSpinsWon: 0,
    luckActivated: false,
    isMiss: false,
    headline: `+${amt} Stars`,
    detail: 'Added to your sky stars',
  };
}

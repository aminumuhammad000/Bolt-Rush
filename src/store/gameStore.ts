import * as Haptics from 'expo-haptics';
import { create } from 'zustand';
import {
  DEFAULT_HINTS_PER_LEVEL,
  DEFAULT_UNDOS_PER_LEVEL,
  LOGICAL_WIDTH,
  MAX_TRAY_SLOTS,
  TRAY_HEIGHT,
  TRAY_SLOTS,
  TRAY_Y,
} from '../constants/theme';
import {
  FlyingScrew,
  GameStatus,
  MoveSnapshot,
  Plate,
  ScrewColorId,
  TrayScrew,
} from '../types/game';
import { findBestHintMove, HintMove } from '../utils/hintSolver';
import { generateLevel, isScrewCovered } from '../utils/levelGenerator';
import { ensureMusicStarted, playSound, setMusicEnabled, setSoundEnabled } from '../utils/sound';
import {
  loadProgress,
  saveMusicEnabled,
  saveOnboardingSeen,
  saveProgress,
  saveSoundEnabled,
} from '../utils/storage';

export function getTraySlotCenter(
  slotIndex: number,
  maxSlots: number = TRAY_SLOTS
): { x: number; y: number } {
  const trayMarginX = 18;
  const trayWidth = LOGICAL_WIDTH - trayMarginX * 2; // 324
  const slotWidth = trayWidth / maxSlots;
  return {
    x: trayMarginX + slotWidth * slotIndex + slotWidth / 2,
    y: TRAY_Y + TRAY_HEIGHT / 2,
  };
}

function appendToTray(tray: TrayScrew[], item: TrayScrew): { nextTray: TrayScrew[]; insertIndex: number } {
  return {
    nextTray: [...tray, item],
    insertIndex: tray.length,
  };
}

function findMatchIndices(tray: TrayScrew[]): number[] {
  for (let i = 0; i <= tray.length - 3; i++) {
    if (
      tray[i].color === tray[i + 1].color &&
      tray[i].color === tray[i + 2].color
    ) {
      return [i, i + 1, i + 2];
    }
  }
  return [];
}

interface GameState {
  initialized: boolean;
  level: number;
  bestLevel: number;
  plates: Plate[];
  tray: TrayScrew[];
  flyingScrews: FlyingScrew[];
  clearingIds: string[];
  status: GameStatus;
  soundEnabled: boolean;
  musicEnabled: boolean;
  hasSeenOnboarding: boolean;
  maxTraySlots: number;
  extraSlotUsed: boolean;
  undosLeft: number;
  hintsLeft: number;
  activeHint: HintMove | null;
  hintMessage: string | null;
  history: MoveSnapshot[];

  initGame: () => Promise<void>;
  dismissOnboarding: () => void;
  replayOnboarding: () => void;
  tapScrew: (plateId: string, screwId: string) => void;
  completeScrewFlight: (screwId: string) => void;
  finishPlateFall: (plateId: string) => void;
  undoMove: () => void;
  refillUndos: () => void;
  requestHint: () => void;
  refillHints: () => void;
  clearHintMessage: () => void;
  activateExtraSlot: () => void;
  restartLevel: () => void;
  selectLevel: (targetLevel: number) => void;
  nextLevel: () => void;
  toggleSound: () => void;
  toggleMusic: () => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  initialized: false,
  level: 1,
  bestLevel: 1,
  plates: [],
  tray: [],
  flyingScrews: [],
  clearingIds: [],
  status: 'playing',
  soundEnabled: true,
  musicEnabled: true,
  hasSeenOnboarding: true,
  maxTraySlots: TRAY_SLOTS,
  extraSlotUsed: false,
  undosLeft: DEFAULT_UNDOS_PER_LEVEL,
  hintsLeft: DEFAULT_HINTS_PER_LEVEL,
  activeHint: null,
  hintMessage: null,
  history: [],

  initGame: async () => {
    const saved = await loadProgress();
    const level = saved.currentLevel;
    const bestLevel = saved.bestLevel;
    const plates = generateLevel(level);
    setSoundEnabled(saved.soundEnabled);
    setMusicEnabled(saved.musicEnabled);

    set({
      initialized: true,
      level,
      bestLevel,
      plates,
      tray: [],
      flyingScrews: [],
      clearingIds: [],
      status: 'playing',
      soundEnabled: saved.soundEnabled,
      musicEnabled: saved.musicEnabled,
      hasSeenOnboarding: saved.hasSeenOnboarding,
      maxTraySlots: TRAY_SLOTS,
      extraSlotUsed: false,
      undosLeft: DEFAULT_UNDOS_PER_LEVEL,
      hintsLeft: DEFAULT_HINTS_PER_LEVEL,
      activeHint: null,
      hintMessage: null,
      history: [],
    });
  },

  tapScrew: (plateId, screwId) => {
    const state = get();
    if (state.status !== 'playing') return;
    if (state.tray.length + state.flyingScrews.length >= state.maxTraySlots) return;

    const plate = state.plates.find((p) => p.id === plateId);
    if (!plate || plate.falling || plate.fallen) return;

    const screw = plate.screws.find((s) => s.id === screwId);
    if (!screw || screw.removed) return;

    if (isScrewCovered(screw, plate.layer, state.plates)) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    ensureMusicStarted();
    playSound('tap');

    // Compute target slot in tray (accounting for current tray + already flying screws)
    const simulatedTray: TrayScrew[] = [
      ...state.tray,
      ...state.flyingScrews.map((f) => ({ id: f.id, color: f.color })),
    ];
    const { insertIndex } = appendToTray(simulatedTray, { id: screw.id, color: screw.color });
    const clampedIndex = Math.min(state.maxTraySlots - 1, insertIndex);
    const targetPos = getTraySlotCenter(clampedIndex, state.maxTraySlots);

    let triggeredPlateFall = false;
    const updatedPlates = state.plates.map((p) => {
      if (p.id !== plateId) return p;
      const updatedScrews = p.screws.map((s) =>
        s.id === screwId ? { ...s, removed: true } : s
      );
      const allRemoved = updatedScrews.every((s) => s.removed);
      if (allRemoved) triggeredPlateFall = true;
      return {
        ...p,
        screws: updatedScrews,
        falling: allRemoved ? true : p.falling,
      };
    });

    if (triggeredPlateFall) {
      playSound('plateFall');
    }

    const nextHistory =
      state.flyingScrews.length === 0 && state.clearingIds.length === 0
        ? [...state.history, { plates: state.plates, tray: state.tray }]
        : state.history;

    const flying: FlyingScrew = {
      id: screw.id,
      color: screw.color,
      fromX: screw.x,
      fromY: screw.y,
      toX: targetPos.x,
      toY: targetPos.y,
      targetSlotIndex: clampedIndex,
    };

    set({
      plates: updatedPlates,
      flyingScrews: [...state.flyingScrews, flying],
      activeHint: null,
      hintMessage: null,
      history: nextHistory,
    });
  },

  completeScrewFlight: (screwId) => {
    const state = get();
    const flying = state.flyingScrews.find((f) => f.id === screwId);
    if (!flying) return;

    const remainingFlying = state.flyingScrews.filter((f) => f.id !== screwId);
    const { nextTray } = appendToTray(state.tray, { id: flying.id, color: flying.color });

    const matchIndices = findMatchIndices(nextTray);
    if (matchIndices.length === 3) {
      const matchedIds = matchIndices.map((idx) => nextTray[idx].id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      playSound('match');

      set({
        flyingScrews: remainingFlying,
        tray: nextTray,
        clearingIds: [...state.clearingIds, ...matchedIds],
      });

      setTimeout(() => {
        const cur = get();
        const filteredTray = cur.tray.filter((item) => !matchedIds.includes(item.id));
        const filteredClearing = cur.clearingIds.filter((id) => !matchedIds.includes(id));

        const allScrewsRemoved = cur.plates.every((p) =>
          p.screws.every((s) => s.removed)
        );
        const isWon =
          allScrewsRemoved && filteredTray.length === 0 && cur.flyingScrews.length === 0;

        if (isWon) {
          const nextBest = Math.max(cur.bestLevel, cur.level);
          saveProgress(cur.level, nextBest);
          playSound('win');
          set({
            tray: filteredTray,
            clearingIds: filteredClearing,
            status: 'won',
            bestLevel: nextBest,
          });
        } else {
          set({
            tray: filteredTray,
            clearingIds: filteredClearing,
          });
        }
      }, 190);
      return;
    }

    // No match: check if tray is full and nothing else is flying
    const isLost = nextTray.length >= state.maxTraySlots && remainingFlying.length === 0;
    if (isLost) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      playSound('lose');
    }

    set({
      flyingScrews: remainingFlying,
      tray: nextTray,
      status: isLost ? 'lost' : state.status,
    });
  },

  finishPlateFall: (plateId) => {
    set((state) => ({
      plates: state.plates.map((p) =>
        p.id === plateId ? { ...p, falling: false, fallen: true } : p
      ),
    }));
  },

  undoMove: () => {
    const state = get();
    if (
      state.status !== 'playing' ||
      state.flyingScrews.length > 0 ||
      state.clearingIds.length > 0 ||
      state.history.length === 0 ||
      state.undosLeft <= 0
    ) {
      return;
    }

    const prev = state.history[state.history.length - 1];
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    playSound('undo');

    set({
      plates: prev.plates,
      tray: prev.tray,
      activeHint: null,
      hintMessage: null,
      history: state.history.slice(0, -1),
      undosLeft: state.undosLeft - 1,
    });
  },

  refillUndos: () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    playSound('boost');
    set((state) => ({
      undosLeft: state.undosLeft + DEFAULT_UNDOS_PER_LEVEL,
    }));
  },

  requestHint: () => {
    const state = get();
    if (
      state.status !== 'playing' ||
      state.flyingScrews.length > 0 ||
      state.clearingIds.length > 0 ||
      state.hintsLeft <= 0 ||
      state.activeHint !== null
    ) {
      return;
    }

    const result = findBestHintMove(state.plates, state.tray, state.maxTraySlots);
    if (result.status === 'found') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      playSound('hint');
      set({
        activeHint: result.move,
        hintsLeft: state.hintsLeft - 1,
        hintMessage: result.move.tip ?? null,
      });
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    playSound('blocked');
    const canUndoFromHere = state.history.length > 0;
    const canAddSlot = !state.extraSlotUsed;
    let hintMessage = 'No winning moves left — try Restart';
    if (canAddSlot && canUndoFromHere) {
      hintMessage = 'No winning moves left — try Undo or +1 Slot';
    } else if (canAddSlot) {
      hintMessage = 'No winning moves left — try +1 Slot';
    } else if (canUndoFromHere) {
      hintMessage = 'No winning moves left — try Undo or Restart';
    }
    set({ hintMessage });
  },

  refillHints: () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    playSound('boost');
    set((state) => ({
      hintsLeft: state.hintsLeft + DEFAULT_HINTS_PER_LEVEL,
      hintMessage: null,
    }));
  },

  clearHintMessage: () => {
    set({ hintMessage: null });
  },

  activateExtraSlot: () => {
    const state = get();
    if (state.extraSlotUsed) return;
    if (state.status !== 'playing' && state.status !== 'lost') return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    playSound('boost');

    set({
      maxTraySlots: MAX_TRAY_SLOTS,
      extraSlotUsed: true,
      activeHint: null,
      hintMessage: null,
      status: state.status === 'lost' ? 'playing' : state.status,
    });
  },

  restartLevel: () => {
    const { level } = get();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    set({
      plates: generateLevel(level),
      tray: [],
      flyingScrews: [],
      clearingIds: [],
      status: 'playing',
      maxTraySlots: TRAY_SLOTS,
      extraSlotUsed: false,
      undosLeft: DEFAULT_UNDOS_PER_LEVEL,
      hintsLeft: DEFAULT_HINTS_PER_LEVEL,
      activeHint: null,
      hintMessage: null,
      history: [],
    });
  },

  selectLevel: (targetLevel) => {
    const { bestLevel } = get();
    if (!Number.isInteger(targetLevel) || targetLevel < 1 || targetLevel > bestLevel) {
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    ensureMusicStarted();
    playSound('tap');
    saveProgress(targetLevel, bestLevel);
    set({
      level: targetLevel,
      plates: generateLevel(targetLevel),
      tray: [],
      flyingScrews: [],
      clearingIds: [],
      status: 'playing',
      maxTraySlots: TRAY_SLOTS,
      extraSlotUsed: false,
      undosLeft: DEFAULT_UNDOS_PER_LEVEL,
      hintsLeft: DEFAULT_HINTS_PER_LEVEL,
      activeHint: null,
      hintMessage: null,
      history: [],
    });
  },

  nextLevel: () => {
    const { level, bestLevel } = get();
    const nextLvl = level + 1;
    const nextBest = Math.max(bestLevel, nextLvl);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    saveProgress(nextLvl, nextBest);
    set({
      level: nextLvl,
      bestLevel: nextBest,
      plates: generateLevel(nextLvl),
      tray: [],
      flyingScrews: [],
      clearingIds: [],
      status: 'playing',
      maxTraySlots: TRAY_SLOTS,
      extraSlotUsed: false,
      undosLeft: DEFAULT_UNDOS_PER_LEVEL,
      hintsLeft: DEFAULT_HINTS_PER_LEVEL,
      activeHint: null,
      hintMessage: null,
      history: [],
    });
  },

  toggleSound: () => {
    const next = !get().soundEnabled;
    setSoundEnabled(next);
    saveSoundEnabled(next);
    if (next) playSound('tap');
    set({ soundEnabled: next });
  },

  toggleMusic: () => {
    const next = !get().musicEnabled;
    setMusicEnabled(next);
    saveMusicEnabled(next);
    playSound('tap');
    set({ musicEnabled: next });
  },

  dismissOnboarding: () => {
    saveOnboardingSeen(true);
    set({ hasSeenOnboarding: true });
  },

  replayOnboarding: () => {
    set({ hasSeenOnboarding: false });
  },
}));

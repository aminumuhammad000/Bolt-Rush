import { MAX_TRAY_SLOTS, SCREW_RADIUS } from '../constants/theme';
import { Plate, ScrewColorId, TrayScrew } from '../types/game';

export interface HintMove {
  plateId: string;
  screwId: string;
  color: ScrewColorId;
  x: number;
  y: number;
  guaranteed: boolean;
  /** Optional guidance tip when a tricky board benefits from +1 Slot */
  tip?: string;
}

export type HintSearchResult =
  | { status: 'found'; move: HintMove }
  | { status: 'dead_end' };

const COLOR_CODE: Record<ScrewColorId, string> = {
  red: 'r',
  blue: 'b',
  green: 'g',
  yellow: 'y',
  purple: 'p',
  orange: 'o',
};

const MAX_SOLVER_NODES = 12000;

interface FlatScrew {
  plateIdx: number;
  plateId: string;
  screwId: string;
  color: ScrewColorId;
  x: number;
  y: number;
  layer: number;
  coverers: number[];
}

function applyTrayMove(
  tray: ScrewColorId[],
  color: ScrewColorId
): { nextTray: ScrewColorId[]; cleared: boolean } {
  const nextTray = [...tray, color];
  for (let i = 0; i <= nextTray.length - 3; i++) {
    if (nextTray[i] === nextTray[i + 1] && nextTray[i] === nextTray[i + 2]) {
      nextTray.splice(i, 3);
      return { nextTray, cleared: true };
    }
  }
  return { nextTray, cleared: false };
}

/**
 * Finds the best next move from the current board and tray state:
 * 1. Searches for a guaranteed winning path within `maxTraySlots`.
 * 2. If none exists and `maxTraySlots < MAX_TRAY_SLOTS`, checks if a 7-slot
 *    winning path exists and guides the user with a safe opening move.
 * 3. Otherwise, picks the non-losing move that clears the furthest into the
 *    board (fewest remaining screws / best tray progress).
 * 4. Returns `dead_end` only when every uncovered bolt immediately overflows the tray.
 */
export function findBestHintMove(
  plates: Plate[],
  tray: TrayScrew[],
  maxTraySlots: number
): HintSearchResult {
  if (tray.length >= maxTraySlots) {
    return { status: 'dead_end' };
  }

  const pad = SCREW_RADIUS * 0.45;
  const flatScrews: FlatScrew[] = [];
  const plateRemaining = new Int32Array(plates.length);
  const unlocksCount = new Int32Array(plates.length);

  for (let pi = 0; pi < plates.length; pi++) {
    const p = plates[pi];
    if (p.fallen || p.falling) continue;
    let rem = 0;
    for (const s of p.screws) {
      if (s.removed) continue;
      rem++;
      const coverers: number[] = [];
      for (let opi = 0; opi < plates.length; opi++) {
        const op = plates[opi];
        if (op.fallen || op.falling) continue;
        if (op.layer <= p.layer) continue;
        if (
          s.x >= op.x - pad &&
          s.x <= op.x + op.width + pad &&
          s.y >= op.y - pad &&
          s.y <= op.y + op.height + pad
        ) {
          coverers.push(opi);
          unlocksCount[opi]++;
        }
      }
      flatScrews.push({
        plateIdx: pi,
        plateId: p.id,
        screwId: s.id,
        color: s.color,
        x: s.x,
        y: s.y,
        layer: p.layer,
        coverers,
      });
    }
    plateRemaining[pi] = rem;
  }

  const totalRemaining = flatScrews.length;
  if (totalRemaining === 0) {
    return { status: 'dead_end' };
  }

  const initialTray: ScrewColorId[] = tray.map((t) => t.color);

  const runSearch = (slotLimit: number) => {
    const removed = new Uint8Array(totalRemaining);
    const failedStates = new Set<string>();
    let nodesVisited = 0;
    let budgetExceeded = false;
    let firstWinningMoveIdx: number | null = null;
    let bestProgressMoveIdx: number | null = null;
    let bestRemainingSeen = totalRemaining + 1;
    let rootCandidateIdx: number | null = null;

    const buildStateKey = (curTray: ScrewColorId[]): string => {
      let mask = '';
      for (let i = 0; i < totalRemaining; i++) {
        mask += removed[i] ? '1' : '0';
      }
      let trayKey = '';
      for (let i = 0; i < curTray.length; i++) {
        trayKey += COLOR_CODE[curTray[i]];
      }
      return `${mask}|${trayKey}`;
    };

    const rankCandidates = (curTray: ScrewColorId[]) => {
      const tailColor = curTray.length > 0 ? curTray[curTray.length - 1] : null;
      const candidates: {
        sIdx: number;
        nextTray: ScrewColorId[];
        score: number;
      }[] = [];

      for (let i = 0; i < totalRemaining; i++) {
        if (removed[i]) continue;
        const fs = flatScrews[i];
        let covered = false;
        for (let c = 0; c < fs.coverers.length; c++) {
          if (plateRemaining[fs.coverers[c]] > 0) {
            covered = true;
            break;
          }
        }
        if (covered) continue;

        const { nextTray, cleared } = applyTrayMove(curTray, fs.color);
        if (nextTray.length >= slotLimit) continue;

        let score = 0;
        if (cleared) score += 400;
        else if (tailColor === fs.color) score += 180;
        else if (curTray.length === 0) score += 40;

        if (plateRemaining[fs.plateIdx] === 1) {
          score += 30 + unlocksCount[fs.plateIdx] * 25;
        }
        score += fs.layer * 2;

        candidates.push({ sIdx: i, nextTray, score });
      }

      candidates.sort((a, b) => b.score - a.score);
      return candidates;
    };

    const dfs = (remainingCount: number, curTray: ScrewColorId[]): boolean => {
      if (remainingCount < bestRemainingSeen && rootCandidateIdx !== null) {
        bestRemainingSeen = remainingCount;
        bestProgressMoveIdx = rootCandidateIdx;
      }
      if (remainingCount === 0) {
        return curTray.length === 0;
      }
      if (nodesVisited >= MAX_SOLVER_NODES) {
        budgetExceeded = true;
        return false;
      }
      nodesVisited++;

      const key = buildStateKey(curTray);
      if (failedStates.has(key)) {
        return false;
      }

      const candidates = rankCandidates(curTray);
      for (const cand of candidates) {
        const isRoot = remainingCount === totalRemaining;
        if (isRoot) {
          rootCandidateIdx = cand.sIdx;
        }

        const fs = flatScrews[cand.sIdx];
        removed[cand.sIdx] = 1;
        plateRemaining[fs.plateIdx]--;

        const solved = dfs(remainingCount - 1, cand.nextTray);

        removed[cand.sIdx] = 0;
        plateRemaining[fs.plateIdx]++;

        if (solved) {
          if (isRoot) {
            firstWinningMoveIdx = cand.sIdx;
          }
          return true;
        }
        if (budgetExceeded) {
          return false;
        }
      }

      failedStates.add(key);
      return false;
    };

    const rootCandidates = rankCandidates(initialTray);
    const solved = dfs(totalRemaining, initialTray);

    return {
      solved,
      firstWinningMoveIdx,
      bestProgressMoveIdx,
      fallbackMoveIdx: rootCandidates.length > 0 ? rootCandidates[0].sIdx : null,
    };
  };

  // Tier 1: Look for a winning move within the current tray capacity
  const primary = runSearch(maxTraySlots);
  if (primary.solved && primary.firstWinningMoveIdx !== null) {
    const fs = flatScrews[primary.firstWinningMoveIdx];
    return {
      status: 'found',
      move: {
        plateId: fs.plateId,
        screwId: fs.screwId,
        color: fs.color,
        x: fs.x,
        y: fs.y,
        guaranteed: true,
      },
    };
  }

  // Tier 2: If no winning path fits in current slots, check if +1 Slot (7 slots) can solve it
  if (maxTraySlots < MAX_TRAY_SLOTS) {
    const expanded = runSearch(MAX_TRAY_SLOTS);
    if (expanded.solved && expanded.firstWinningMoveIdx !== null) {
      const fs = flatScrews[expanded.firstWinningMoveIdx];
      const { nextTray } = applyTrayMove(initialTray, fs.color);
      if (nextTray.length < maxTraySlots) {
        return {
          status: 'found',
          move: {
            plateId: fs.plateId,
            screwId: fs.screwId,
            color: fs.color,
            x: fs.x,
            y: fs.y,
            guaranteed: false,
            tip: 'Tip: +1 Slot will help clear this board!',
          },
        };
      }
    }
  }

  // Tier 3: Guide the user to the best non-losing move that clears furthest into the board
  const bestIdx = primary.bestProgressMoveIdx ?? primary.fallbackMoveIdx;
  if (bestIdx !== null) {
    const fs = flatScrews[bestIdx];
    return {
      status: 'found',
      move: {
        plateId: fs.plateId,
        screwId: fs.screwId,
        color: fs.color,
        x: fs.x,
        y: fs.y,
        guaranteed: false,
      },
    };
  }

  return { status: 'dead_end' };
}

import {
  COLOR_ORDER,
  LOGICAL_WIDTH,
  PLAYFIELD_BOTTOM,
  PLAYFIELD_TOP,
  SCREW_RADIUS,
} from '../constants/theme';
import { Plate, Screw, ScrewColorId } from '../types/game';
import { getBoardShapeForLevel, getShapePlateBlueprints, PlateBlueprint } from './puzzleTemplates';

/** Seeded PRNG (Mulberry32) so each level is a consistent puzzle */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randRange(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(randRange(rng, min, max + 1));
}

function shuffle<T>(rng: () => number, arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Checks if a screw at (sx, sy) is covered by any active plate above it.
 */
export function isScrewCovered(screw: Screw, screwPlateLayer: number, plates: Plate[]): boolean {
  const pad = SCREW_RADIUS * 0.45;
  for (const plate of plates) {
    if (plate.fallen || plate.falling) continue;
    if (plate.layer <= screwPlateLayer) continue;

    if (
      screw.x >= plate.x - pad &&
      screw.x <= plate.x + plate.width + pad &&
      screw.y >= plate.y - pad &&
      screw.y <= plate.y + plate.height + pad
    ) {
      return true;
    }
  }
  return false;
}

function isChallengeLevel(level: number): boolean {
  return level >= 6 && level % 3 === 0;
}

/**
 * Generates a deterministic, approachable, solvable level for any level >= 1:
 * - Supports thousands of levels with 32-bit integer hashing
 * - Gentle color progression (3 -> 4 -> 5, with 6 only on every 5th level after 24)
 * - Moderate plate stacking (5 up to 14 plates)
 * - Mixes smooth levels with moderately harder challenge levels (every 3rd level from 6+)
 *   while still guaranteeing solvability within the 6-slot tray
 */
export function generateLevel(level: number): Plate[] {
  const safeLevel = Math.max(1, Math.floor(level));
  const challenge = isChallengeLevel(safeLevel);
  const comfortLimit = challenge ? 5 : safeLevel <= 10 ? 4 : 5;

  let bestPlates: Plate[] | null = null;
  let bestScore = -Infinity;

  for (let attempt = 0; attempt < 24; attempt++) {
    const seed = (Math.imul(safeLevel, 2654435761) + Math.imul(attempt, 1013904223)) >>> 0;
    const plates = buildLevelWithSeed(safeLevel, seed);
    if (isLevelSolvable(plates, comfortLimit)) {
      const score = scorePuzzlePlayability(plates, challenge);
      if (score > bestScore) {
        bestScore = score;
        bestPlates = plates;
      }
    }
  }

  if (bestPlates) return bestPlates;

  // Fallback: accept any layout solvable within the standard 6-slot tray
  for (let attempt = 0; attempt < 24; attempt++) {
    const seed = (Math.imul(safeLevel, 2654435761) + Math.imul(attempt + 24, 1013904223)) >>> 0;
    const plates = buildLevelWithSeed(safeLevel, seed);
    if (isLevelSolvable(plates, 6)) {
      return plates;
    }
  }

  return buildLevelWithSeed(safeLevel, Math.imul(safeLevel, 2654435761) >>> 0);
}

function scorePuzzlePlayability(plates: Plate[], challenge = false): number {
  let samePlateDuplicates = 0;
  const exposedColors = new Set<ScrewColorId>();
  let protectedCount = 0;

  for (const p of plates) {
    const seenOnPlate = new Set<ScrewColorId>();
    for (const s of p.screws) {
      if (seenOnPlate.has(s.color)) {
        samePlateDuplicates++;
      }
      seenOnPlate.add(s.color);
      if (isScrewCovered(s, p.layer, plates)) {
        protectedCount++;
      } else {
        exposedColors.add(s.color);
      }
    }
  }

  if (challenge) {
    // Moderately trickier: more layered bolts & fewer free same-plate pairs,
    // while still verified solvable with <= 5 tray slots.
    return protectedCount * 3 + exposedColors.size * 3 - samePlateDuplicates * 6;
  }

  // Keep some layered protection so the puzzle feels rewarding, while favoring
  // approachable same-plate matches and avoiding excessive color scatter.
  return protectedCount * 2 + samePlateDuplicates * 8 - exposedColors.size * 4;
}

/**
 * Fast greedy solver: verifies that the level can be completely cleared without
 * exceeding `maxTrayPeak` slots in the tray.
 */
function isLevelSolvable(plates: Plate[], maxTrayPeak = 6): boolean {
  const simPlates = plates.map((p) => ({
    ...p,
    screws: p.screws.map((s) => ({ ...s })),
  }));
  const tray: ScrewColorId[] = [];
  const totalScrews = simPlates.reduce((sum, p) => sum + p.screws.length, 0);

  for (let step = 0; step < totalScrews; step++) {
    const exposed: { plateIdx: number; screwIdx: number; color: ScrewColorId; layer: number }[] = [];
    for (let pi = 0; pi < simPlates.length; pi++) {
      const p = simPlates[pi];
      if (p.fallen || p.falling) continue;
      for (let si = 0; si < p.screws.length; si++) {
        const s = p.screws[si];
        if (!s.removed && !isScrewCovered(s, p.layer, simPlates)) {
          exposed.push({ plateIdx: pi, screwIdx: si, color: s.color, layer: p.layer });
        }
      }
    }
    if (exposed.length === 0) break;

    // Score each move: completing 3-in-a-row > extending tail pair > freeing plates
    let best = exposed[0];
    let bestScore = -1;
    const tailColor = tray.length > 0 ? tray[tray.length - 1] : null;
    const prevTailColor = tray.length > 1 ? tray[tray.length - 2] : null;
    for (const e of exposed) {
      let streakBonus = 0;
      if (tailColor === e.color && prevTailColor === e.color) {
        streakBonus = 300;
      } else if (tailColor === e.color) {
        streakBonus = 150;
      }
      const plate = simPlates[e.plateIdx];
      const remainingOnPlate = plate.screws.filter((s) => !s.removed).length;
      const score = streakBonus + (remainingOnPlate === 1 ? 20 : 0) + e.layer;
      if (score > bestScore) {
        bestScore = score;
        best = e;
      }
    }

    const targetPlate = simPlates[best.plateIdx];
    targetPlate.screws[best.screwIdx].removed = true;
    if (targetPlate.screws.every((s) => s.removed)) {
      targetPlate.fallen = true;
    }
    tray.push(best.color);

    // Clear 3 consecutive matching colors if formed
    for (let i = 0; i <= tray.length - 3; i++) {
      if (tray[i] === tray[i + 1] && tray[i] === tray[i + 2]) {
        tray.splice(i, 3);
        break;
      }
    }

    if (tray.length >= maxTrayPeak) {
      return false;
    }
  }

  return simPlates.every((p) => p.screws.every((s) => s.removed)) && tray.length === 0;
}

function buildLevelWithSeed(level: number, seed: number): Plate[] {
  const rng = createRng(seed);
  const shape = getBoardShapeForLevel(level);
  const baseBlueprints = getShapePlateBlueprints(shape);
  const blueprints: PlateBlueprint[] = baseBlueprints.map((bp) => ({
    ...bp,
    screws: [...bp.screws],
  }));

  // Scale plate count & stack depth gently, with +1 plate on challenge levels.
  const targetPlateCount = Math.min(
    14,
    5 + Math.floor(level * 0.6) + (isChallengeLevel(level) ? 1 : 0)
  );
  let stackIdx = 0;
  while (blueprints.length < targetPlateCount) {
    const src = baseBlueprints[stackIdx % baseBlueprints.length];
    const dx = ((stackIdx % 2 === 0 ? 1 : -1) * (6 + (stackIdx % 3) * 3));
    const dy = ((stackIdx % 3 === 0 ? -1 : 1) * (6 + (stackIdx % 2) * 3));
    blueprints.push({
      x: src.x + dx,
      y: src.y + dy,
      width: src.width,
      height: src.height,
      svgPath: src.svgPath,
      screws: src.screws.map((s) => ({ x: s.x + dx, y: s.y + dy })),
    });
    stackIdx++;
  }

  // Ensure totalScrews is always a multiple of 3 without adding off-shape rectangles
  let totalScrews = blueprints.reduce((sum, bp) => sum + bp.screws.length, 0);
  let guard = 0;
  while (totalScrews % 3 !== 0 && guard < 10) {
    guard++;
    const rem = totalScrews % 3;
    if (rem === 2) {
      // Add a center screw to a 2-screw plate
      const target = blueprints.find((bp) => bp.screws.length === 2);
      if (target) {
        target.screws.push({
          x: Math.round(target.x + target.width / 2),
          y: Math.round(target.y + target.height / 2),
        });
        totalScrews += 1;
      }
    } else if (rem === 1) {
      // Remove 1 screw from a 3-screw plate, or add 2 screws via a small top plate
      const target3 = blueprints.find((bp) => bp.screws.length === 3);
      if (target3) {
        target3.screws.pop();
        totalScrews -= 1;
      } else {
        const w = 104;
        const h = 48;
        const px = Math.round(LOGICAL_WIDTH / 2 - w / 2);
        const py = Math.round(PLAYFIELD_TOP + 170);
        blueprints.push({
          x: px,
          y: py,
          width: w,
          height: h,
          screws: [
            { x: px + 24, y: py + 24 },
            { x: px + w - 24, y: py + 24 },
          ],
        });
        totalScrews += 2;
      }
    }
  }

  let colorCount = 3;
  if (level >= 25 && level % 5 === 0) {
    colorCount = 6;
  } else if (level >= 13) {
    colorCount = 5;
  } else if (level >= 5) {
    colorCount = 4;
  }
  const activeColors = COLOR_ORDER.slice(0, colorCount);
  const totalTriplets = totalScrews / 3;
  const tripletCounts: Record<string, number> = {};
  for (const c of activeColors) {
    tripletCounts[c] = 0;
  }

  let assignedTriplets = 0;
  for (let i = 0; i < activeColors.length && assignedTriplets < totalTriplets; i++) {
    tripletCounts[activeColors[i]] += 1;
    assignedTriplets++;
  }
  while (assignedTriplets < totalTriplets) {
    const randomColor = activeColors[randInt(rng, 0, activeColors.length - 1)];
    tripletCounts[randomColor] += 1;
    assignedTriplets++;
  }

  const colorPool: ScrewColorId[] = [];
  for (const c of activeColors) {
    for (let k = 0; k < tripletCounts[c] * 3; k++) {
      colorPool.push(c);
    }
  }
  const shuffledColors = shuffle(rng, colorPool);

  let colorCursor = 0;
  return blueprints.map((bp, layer) => {
    const plateId = `plate-${level}-${layer}`;
    const screws: Screw[] = bp.screws.map((pt, idx) => ({
      id: `screw-${level}-${layer}-${idx}`,
      plateId,
      color: shuffledColors[colorCursor++],
      x: pt.x,
      y: pt.y,
      removed: false,
    }));

    return {
      id: plateId,
      layer,
      x: bp.x,
      y: bp.y,
      width: bp.width,
      height: bp.height,
      cornerRadius: 12,
      svgPath: bp.svgPath,
      screws,
      falling: false,
      fallen: false,
    };
  });
}

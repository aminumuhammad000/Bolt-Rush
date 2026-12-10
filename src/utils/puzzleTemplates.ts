import { PLAYFIELD_TOP } from '../constants/theme';
import { BoardShapeId } from '../types/game';

export interface PlateBlueprint {
  x: number;
  y: number;
  width: number;
  height: number;
  svgPath?: string;
  screws: { x: number; y: number }[];
}

const BOARD_SHAPES: BoardShapeId[] = [
  'shield',
  'house',
  'car',
  'rocket',
  'butterfly',
  'crown',
  'robot',
  'hand',
];

export function getBoardShapeForLevel(level: number): BoardShapeId {
  return BOARD_SHAPES[(level - 1) % BOARD_SHAPES.length];
}

/**
 * Converts a list of local [x, y] polygon vertices into a smooth rounded-corner SVG path.
 */
function roundedPoly(pts: [number, number][], radius = 9): string {
  const n = pts.length;
  if (n < 3) return '';
  const segments: string[] = [];

  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];

    const v1x = prev[0] - curr[0];
    const v1y = prev[1] - curr[1];
    const len1 = Math.hypot(v1x, v1y) || 1;

    const v2x = next[0] - curr[0];
    const v2y = next[1] - curr[1];
    const len2 = Math.hypot(v2x, v2y) || 1;

    const d = Math.min(radius, len1 * 0.36, len2 * 0.36);
    const sx = curr[0] + (v1x / len1) * d;
    const sy = curr[1] + (v1y / len1) * d;
    const ex = curr[0] + (v2x / len2) * d;
    const ey = curr[1] + (v2y / len2) * d;

    if (i === 0) {
      segments.push(`M ${sx.toFixed(1)} ${sy.toFixed(1)}`);
    } else {
      segments.push(`L ${sx.toFixed(1)} ${sy.toFixed(1)}`);
    }
    segments.push(`Q ${curr[0].toFixed(1)} ${curr[1].toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`);
  }

  segments.push('Z');
  return segments.join(' ');
}

/**
 * Multi-layered, custom-shaped plate blueprints aligned to each BaseBoardView silhouette.
 * Each plate has a fitted polygon/curved svgPath so it sits naturally inside the board
 * while upper layers physically protect lower screws.
 */
export function getShapePlateBlueprints(shape: BoardShapeId): PlateBlueprint[] {
  const py = PLAYFIELD_TOP;
  const shift = (bps: PlateBlueprint[]): PlateBlueprint[] =>
    bps.map((b) => ({
      ...b,
      y: b.y + py,
      screws: b.screws.map((s) => ({ x: s.x, y: s.y + py })),
    }));

  switch (shape) {
    case 'hand':
      return shift([
        // Layer 0: Lower palm / wrist base (protected by Layer 8)
        {
          x: 126, y: 262, width: 108, height: 56,
          svgPath: roundedPoly([[6, 0], [102, 0], [96, 56], [12, 56]], 10),
          screws: [{ x: 150, y: 290 }, { x: 180, y: 296 }, { x: 208, y: 290 }],
        },
        // Layer 1: Left palm shard (protected by Layer 8)
        {
          x: 102, y: 196, width: 76, height: 74,
          svgPath: roundedPoly([[0, 14], [62, 0], [76, 60], [22, 74]], 10),
          screws: [{ x: 126, y: 226 }, { x: 152, y: 252 }],
        },
        // Layer 2: Right palm shard (protected by Layer 8)
        {
          x: 178, y: 198, width: 74, height: 74,
          svgPath: roundedPoly([[12, 0], [74, 16], [54, 74], [0, 60]], 10),
          screws: [{ x: 224, y: 226 }, { x: 204, y: 252 }],
        },
        // Layer 3: Thumb base segment (protected by Layer 9)
        {
          x: 66, y: 202, width: 54, height: 64,
          svgPath: roundedPoly([[0, 18], [32, 0], [54, 42], [22, 64]], 10),
          screws: [{ x: 86, y: 226 }, { x: 102, y: 248 }],
        },
        // Layer 4: Index finger base (protected by Layer 10)
        {
          x: 84, y: 128, width: 42, height: 70,
          svgPath: roundedPoly([[0, 4], [34, 0], [42, 66], [8, 70]], 10),
          screws: [{ x: 104, y: 148 }, { x: 108, y: 182 }],
        },
        // Layer 5: Middle finger base (protected by Layer 11)
        {
          x: 134, y: 108, width: 38, height: 76,
          svgPath: roundedPoly([[2, 0], [36, 0], [38, 76], [0, 76]], 10),
          screws: [{ x: 153, y: 128 }, { x: 153, y: 168 }],
        },
        // Layer 6: Ring finger base (protected by Layer 12)
        {
          x: 184, y: 120, width: 40, height: 74,
          svgPath: roundedPoly([[6, 0], [40, 4], [34, 74], [0, 70]], 10),
          screws: [{ x: 204, y: 140 }, { x: 202, y: 178 }],
        },
        // Layer 7: Pinky finger base (protected by Layer 13)
        {
          x: 228, y: 160, width: 46, height: 70,
          svgPath: roundedPoly([[14, 0], [46, 12], [32, 70], [0, 58]], 10),
          screws: [{ x: 252, y: 182 }, { x: 244, y: 214 }],
        },
        // Layer 8: Center palm diamond (covers Layer 0, 1, 2 screws, protected by Layer 14)
        {
          x: 132, y: 214, width: 96, height: 90,
          svgPath: roundedPoly([[48, 0], [96, 30], [78, 90], [18, 90], [0, 30]], 11),
          screws: [{ x: 156, y: 244 }, { x: 204, y: 244 }, { x: 180, y: 274 }],
        },
        // Layer 9: Thumb tip (covers Layer 3 top screw)
        {
          x: 36, y: 176, width: 62, height: 66,
          svgPath: roundedPoly([[20, 0], [62, 34], [42, 66], [0, 26]], 14),
          screws: [{ x: 54, y: 198 }, { x: 78, y: 220 }],
        },
        // Layer 10: Index finger tip (covers Layer 4 top screw)
        {
          x: 76, y: 74, width: 40, height: 86,
          svgPath: roundedPoly([[16, 0], [34, 4], [40, 82], [6, 86], [0, 14]], 14),
          screws: [{ x: 94, y: 96 }, { x: 100, y: 138 }],
        },
        // Layer 11: Middle finger tip (covers Layer 5 top screw)
        {
          x: 134, y: 32, width: 38, height: 106,
          svgPath: roundedPoly([[19, 0], [38, 16], [36, 106], [2, 106], [0, 16]], 14),
          screws: [{ x: 153, y: 54 }, { x: 153, y: 112 }],
        },
        // Layer 12: Ring finger tip (covers Layer 6 top screw)
        {
          x: 188, y: 48, width: 40, height: 102,
          svgPath: roundedPoly([[22, 0], [40, 16], [34, 102], [0, 98], [4, 12]], 14),
          screws: [{ x: 210, y: 70 }, { x: 204, y: 126 }],
        },
        // Layer 13: Pinky finger tip (covers Layer 7 top screw)
        {
          x: 240, y: 100, width: 46, height: 92,
          svgPath: roundedPoly([[28, 0], [46, 18], [26, 92], [0, 82], [12, 10]], 14),
          screws: [{ x: 266, y: 122 }, { x: 254, y: 170 }],
        },
        // Layer 14: Upper palm crest (covers Layer 4, 5, 6 bottom screws & Layer 8 top screws)
        {
          x: 114, y: 174, width: 132, height: 76,
          svgPath: roundedPoly([[12, 0], [120, 0], [132, 48], [66, 76], [0, 48]], 12),
          screws: [{ x: 144, y: 204 }, { x: 180, y: 222 }, { x: 216, y: 204 }],
        },
      ]);

    case 'robot':
      return shift([
        // Legs (tapered boots)
        {
          x: 110, y: 248, width: 58, height: 120,
          svgPath: roundedPoly([[6, 0], [52, 0], [58, 120], [0, 120]], 9),
          screws: [{ x: 139, y: 268 }, { x: 139, y: 340 }],
        },
        {
          x: 192, y: 248, width: 58, height: 120,
          svgPath: roundedPoly([[6, 0], [52, 0], [58, 120], [0, 120]], 9),
          screws: [{ x: 221, y: 268 }, { x: 221, y: 340 }],
        },
        // Arms (angled shoulder-to-fist)
        {
          x: 76, y: 128, width: 56, height: 114,
          svgPath: roundedPoly([[14, 0], [56, 0], [46, 114], [0, 102]], 10),
          screws: [{ x: 104, y: 156 }, { x: 104, y: 214 }],
        },
        {
          x: 228, y: 128, width: 56, height: 114,
          svgPath: roundedPoly([[0, 0], [42, 0], [56, 102], [10, 114]], 10),
          screws: [{ x: 256, y: 156 }, { x: 256, y: 214 }],
        },
        // Waist belt
        {
          x: 116, y: 220, width: 128, height: 72,
          svgPath: roundedPoly([[0, 0], [128, 0], [116, 72], [12, 72]], 9),
          screws: [{ x: 146, y: 256 }, { x: 214, y: 256 }],
        },
        // Torso armor
        {
          x: 92, y: 128, width: 176, height: 104,
          svgPath: roundedPoly([[0, 12], [176, 12], [156, 104], [20, 104]], 10),
          screws: [{ x: 132, y: 168 }, { x: 228, y: 168 }, { x: 180, y: 206 }],
        },
        // Head dome
        {
          x: 120, y: 48, width: 120, height: 86,
          svgPath: roundedPoly([[18, 0], [102, 0], [120, 86], [0, 86]], 12),
          screws: [{ x: 148, y: 84 }, { x: 212, y: 84 }],
        },
        // Chest core shield (top)
        {
          x: 124, y: 112, width: 112, height: 108,
          svgPath: roundedPoly([[16, 0], [96, 0], [112, 54], [56, 108], [0, 54]], 10),
          screws: [{ x: 152, y: 144 }, { x: 208, y: 144 }, { x: 180, y: 188 }],
        },
      ]);

    case 'rocket':
      return shift([
        // Left & right angled fins
        {
          x: 66, y: 258, width: 88, height: 84,
          svgPath: roundedPoly([[42, 0], [88, 0], [88, 62], [0, 84]], 8),
          screws: [{ x: 96, y: 304 }, { x: 134, y: 286 }],
        },
        {
          x: 206, y: 258, width: 88, height: 84,
          svgPath: roundedPoly([[0, 0], [46, 0], [88, 84], [0, 62]], 8),
          screws: [{ x: 226, y: 286 }, { x: 264, y: 304 }],
        },
        // Lower fuselage
        {
          x: 118, y: 224, width: 124, height: 116,
          svgPath: roundedPoly([[0, 0], [124, 0], [108, 116], [16, 116]], 10),
          screws: [{ x: 148, y: 256 }, { x: 212, y: 256 }, { x: 180, y: 312 }],
        },
        // Upper fuselage
        {
          x: 122, y: 112, width: 116, height: 118,
          svgPath: roundedPoly([[18, 0], [98, 0], [116, 118], [0, 118]], 10),
          screws: [{ x: 154, y: 148 }, { x: 206, y: 148 }],
        },
        // Mid booster collar
        {
          x: 122, y: 182, width: 116, height: 92,
          svgPath: roundedPoly([[8, 0], [108, 0], [116, 92], [0, 92]], 10),
          screws: [{ x: 152, y: 212 }, { x: 208, y: 212 }],
        },
        // Pointed nose cone (top)
        {
          x: 134, y: 42, width: 92, height: 126,
          svgPath: roundedPoly([[46, 0], [92, 126], [0, 126]], 12),
          screws: [{ x: 180, y: 92 }, { x: 156, y: 142 }, { x: 204, y: 142 }],
        },
      ]);

    case 'shield':
      return shift([
        // Pointed shield tip
        {
          x: 108, y: 224, width: 144, height: 124,
          svgPath: roundedPoly([[0, 0], [144, 0], [72, 124]], 12),
          screws: [{ x: 146, y: 260 }, { x: 214, y: 260 }, { x: 180, y: 310 }],
        },
        // Left & right flank wings
        {
          x: 72, y: 136, width: 104, height: 106,
          svgPath: roundedPoly([[0, 0], [104, 16], [104, 106], [18, 86]], 10),
          screws: [{ x: 102, y: 188 }, { x: 148, y: 188 }],
        },
        {
          x: 184, y: 136, width: 104, height: 106,
          svgPath: roundedPoly([[0, 16], [104, 0], [86, 86], [0, 106]], 10),
          screws: [{ x: 212, y: 188 }, { x: 258, y: 188 }],
        },
        // Crossbar
        {
          x: 96, y: 168, width: 168, height: 112,
          svgPath: roundedPoly([[0, 14], [168, 14], [140, 112], [28, 112]], 10),
          screws: [{ x: 134, y: 210 }, { x: 226, y: 210 }],
        },
        // Top crest (top)
        {
          x: 80, y: 64, width: 200, height: 122,
          svgPath: roundedPoly([[0, 18], [100, 0], [200, 18], [178, 122], [22, 122]], 12),
          screws: [{ x: 124, y: 108 }, { x: 236, y: 108 }, { x: 180, y: 156 }],
        },
      ]);

    case 'butterfly':
      return shift([
        // Lower wings
        {
          x: 64, y: 214, width: 102, height: 118,
          svgPath: roundedPoly([[20, 0], [102, 12], [86, 118], [0, 82]], 14),
          screws: [{ x: 94, y: 260 }, { x: 136, y: 294 }],
        },
        {
          x: 194, y: 214, width: 102, height: 118,
          svgPath: roundedPoly([[0, 12], [82, 0], [102, 82], [16, 118]], 14),
          screws: [{ x: 266, y: 260 }, { x: 224, y: 294 }],
        },
        // Upper wings
        {
          x: 52, y: 74, width: 116, height: 132,
          svgPath: roundedPoly([[0, 18], [76, 0], [116, 108], [24, 132]], 16),
          screws: [{ x: 88, y: 116 }, { x: 136, y: 164 }],
        },
        {
          x: 192, y: 74, width: 116, height: 132,
          svgPath: roundedPoly([[40, 0], [116, 18], [92, 132], [0, 108]], 16),
          screws: [{ x: 272, y: 116 }, { x: 224, y: 164 }],
        },
        // Thorax diamond
        {
          x: 124, y: 196, width: 112, height: 114,
          svgPath: roundedPoly([[56, 0], [112, 34], [84, 114], [28, 114], [0, 34]], 10),
          screws: [{ x: 152, y: 232 }, { x: 208, y: 232 }],
        },
        // Center body & wing bridge (top)
        {
          x: 122, y: 112, width: 116, height: 136,
          svgPath: roundedPoly([[58, 0], [116, 56], [86, 136], [30, 136], [0, 56]], 12),
          screws: [{ x: 180, y: 138 }, { x: 154, y: 204 }, { x: 206, y: 204 }],
        },
      ]);

    case 'car':
      return shift([
        // Wheels (rounded octagonal hubs)
        {
          x: 52, y: 236, width: 88, height: 74,
          svgPath: roundedPoly([[20, 0], [68, 0], [88, 28], [68, 74], [20, 74], [0, 28]], 16),
          screws: [{ x: 80, y: 274 }, { x: 114, y: 262 }],
        },
        {
          x: 220, y: 236, width: 88, height: 74,
          svgPath: roundedPoly([[20, 0], [68, 0], [88, 28], [68, 74], [20, 74], [0, 28]], 16),
          screws: [{ x: 246, y: 262 }, { x: 280, y: 274 }],
        },
        // Chassis
        {
          x: 38, y: 188, width: 284, height: 86,
          svgPath: roundedPoly([[16, 0], [268, 0], [284, 86], [0, 86]], 12),
          screws: [{ x: 76, y: 226 }, { x: 180, y: 226 }, { x: 284, y: 226 }],
        },
        // Cabin trapezoid
        {
          x: 100, y: 114, width: 160, height: 82,
          svgPath: roundedPoly([[28, 0], [132, 0], [160, 82], [0, 82]], 12),
          screws: [{ x: 136, y: 152 }, { x: 224, y: 152 }],
        },
        // Door & roof lock (top)
        {
          x: 118, y: 140, width: 124, height: 106,
          svgPath: roundedPoly([[14, 0], [110, 0], [124, 106], [0, 106]], 10),
          screws: [{ x: 148, y: 188 }, { x: 212, y: 188 }],
        },
      ]);

    case 'house':
      return shift([
        // Foundation
        {
          x: 84, y: 256, width: 192, height: 102,
          svgPath: roundedPoly([[0, 0], [192, 0], [192, 102], [0, 102]], 10),
          screws: [{ x: 118, y: 292 }, { x: 180, y: 326 }, { x: 242, y: 292 }],
        },
        // Left & right walls
        {
          x: 84, y: 156, width: 92, height: 106,
          svgPath: roundedPoly([[0, 0], [92, 0], [92, 106], [0, 106]], 8),
          screws: [{ x: 112, y: 204 }, { x: 150, y: 204 }],
        },
        {
          x: 184, y: 156, width: 92, height: 106,
          svgPath: roundedPoly([[0, 0], [92, 0], [92, 106], [0, 106]], 8),
          screws: [{ x: 210, y: 204 }, { x: 248, y: 204 }],
        },
        // Arched door lock
        {
          x: 108, y: 186, width: 144, height: 124,
          svgPath: roundedPoly([[24, 0], [120, 0], [144, 40], [144, 124], [0, 124], [0, 40]], 12),
          screws: [{ x: 144, y: 236 }, { x: 216, y: 236 }],
        },
        // Pitched triangle roof (top)
        {
          x: 64, y: 66, width: 232, height: 140,
          svgPath: roundedPoly([[116, 0], [232, 140], [0, 140]], 12),
          screws: [{ x: 122, y: 144 }, { x: 180, y: 110 }, { x: 238, y: 144 }],
        },
      ]);

    case 'crown':
      return shift([
        // Curved crown band
        {
          x: 74, y: 246, width: 212, height: 94,
          svgPath: roundedPoly([[0, 0], [212, 0], [192, 94], [20, 94]], 10),
          screws: [{ x: 114, y: 282 }, { x: 180, y: 306 }, { x: 246, y: 282 }],
        },
        // Left & right spires
        {
          x: 60, y: 128, width: 80, height: 128,
          svgPath: roundedPoly([[0, 0], [80, 72], [80, 128], [16, 128]], 10),
          screws: [{ x: 94, y: 170 }, { x: 112, y: 224 }],
        },
        {
          x: 220, y: 128, width: 80, height: 128,
          svgPath: roundedPoly([[80, 0], [64, 128], [0, 128], [0, 72]], 10),
          screws: [{ x: 266, y: 170 }, { x: 248, y: 224 }],
        },
        // Center spire
        {
          x: 136, y: 86, width: 88, height: 164,
          svgPath: roundedPoly([[44, 0], [88, 164], [0, 164]], 10),
          screws: [{ x: 180, y: 130 }, { x: 180, y: 210 }],
        },
        // Jewel lock plate (top)
        {
          x: 104, y: 196, width: 152, height: 106,
          svgPath: roundedPoly([[76, 0], [152, 46], [126, 106], [26, 106], [0, 46]], 10),
          screws: [{ x: 140, y: 244 }, { x: 220, y: 244 }],
        },
      ]);
  }
}

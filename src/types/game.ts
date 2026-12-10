export type ScrewColorId = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange';

export interface Screw {
  id: string;
  plateId: string;
  color: ScrewColorId;
  /** Logical x coordinate on the 360x600 canvas */
  x: number;
  /** Logical y coordinate on the 360x600 canvas */
  y: number;
  /** True once tapped and moved to tray (or currently flying) */
  removed: boolean;
}

export interface Plate {
  id: string;
  layer: number;
  x: number;
  y: number;
  width: number;
  height: number;
  cornerRadius: number;
  /** Optional custom SVG path in local (0..width, 0..height) coordinates */
  svgPath?: string;
  screws: Screw[];
  /** True when all screws are removed and plate is falling away */
  falling: boolean;
  /** True after fall animation completes */
  fallen: boolean;
}

export interface TrayScrew {
  id: string;
  color: ScrewColorId;
}

export interface FlyingScrew {
  id: string;
  color: ScrewColorId;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  targetSlotIndex: number;
}

export type GameStatus = 'playing' | 'won' | 'lost';

export type BoardShapeId =
  | 'hand'
  | 'robot'
  | 'rocket'
  | 'shield'
  | 'butterfly'
  | 'car'
  | 'house'
  | 'crown';

export interface MoveSnapshot {
  plates: Plate[];
  tray: TrayScrew[];
}

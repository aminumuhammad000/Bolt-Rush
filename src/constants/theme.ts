import { ScrewColorId } from '../types/game';

export const LOGICAL_WIDTH = 360;
export const LOGICAL_HEIGHT = 542;

export const PLAYFIELD_TOP = 14;
export const PLAYFIELD_BOTTOM = 414;
export const TRAY_Y = 422;
export const TRAY_HEIGHT = 66;
export const TRAY_SLOTS = 6;
export const MAX_TRAY_SLOTS = 7;
export const BOOSTER_Y = 496;
export const BOOSTER_HEIGHT = 38;
export const DEFAULT_UNDOS_PER_LEVEL = 2;
export const DEFAULT_HINTS_PER_LEVEL = 2;
export const SCREW_RADIUS = 16;

export interface ScrewColorPalette {
  ring: string;
  ringDark: string;
  highlight: string;
  label: string;
}

export const SCREW_COLORS: Record<ScrewColorId, ScrewColorPalette> = {
  red: {
    ring: '#EF4444',
    ringDark: '#B91C1C',
    highlight: '#FCA5A5',
    label: 'Red',
  },
  blue: {
    ring: '#3B82F6',
    ringDark: '#1D4ED8',
    highlight: '#93C5FD',
    label: 'Blue',
  },
  green: {
    ring: '#22C55E',
    ringDark: '#15803D',
    highlight: '#86EFAC',
    label: 'Green',
  },
  yellow: {
    ring: '#EAB308',
    ringDark: '#A16207',
    highlight: '#FDE047',
    label: 'Yellow',
  },
  purple: {
    ring: '#A855F7',
    ringDark: '#7E22CE',
    highlight: '#D8B4FE',
    label: 'Purple',
  },
  orange: {
    ring: '#F97316',
    ringDark: '#C2410C',
    highlight: '#FDBA74',
    label: 'Orange',
  },
};

export const COLOR_ORDER: ScrewColorId[] = [
  'red',
  'blue',
  'green',
  'yellow',
  'purple',
  'orange',
];

export interface AppTheme {
  bgGradient: [string, string, string];
  topBarBg: string;
  topBarBorder: string;
  textPrimary: string;
  textSecondary: string;
  buttonBg: string;
  buttonText: string;
  plateFill: string;
  plateHighlight: string;
  plateStroke: string;
  plateShadow: string;
  boardFill: string;
  boardStroke: string;
  boardHighlight: string;
  holeFill: string;
  holeStroke: string;
  coveredScrewRing: string;
  coveredScrewMetal: string;
  metalLight: string;
  metalMid: string;
  metalDark: string;
  slotCross: string;
  trayBg: string;
  trayBorder: string;
  traySlotBg: string;
  traySlotBorder: string;
  overlayBackdrop: string;
  modalBg: string;
  modalBorder: string;
  accentPrimary: string;
  accentDanger: string;
}

export const DARK_THEME: AppTheme = {
  bgGradient: ['#090D16', '#0F172A', '#1E3A8A'],
  topBarBg: 'rgba(15, 23, 42, 0.7)',
  topBarBorder: 'rgba(148, 163, 184, 0.2)',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  buttonBg: 'rgba(51, 65, 85, 0.75)',
  buttonText: '#F8FAFC',
  plateFill: '#9F8FEF',
  plateHighlight: '#B7AAFA',
  plateStroke: '#0F0720',
  plateShadow: 'rgba(0, 0, 0, 0.55)',
  boardFill: '#8B5A3C',
  boardStroke: '#29150A',
  boardHighlight: '#A46E4E',
  holeFill: '#090D16',
  holeStroke: '#312E81',
  coveredScrewRing: '#475569',
  coveredScrewMetal: '#64748B',
  metalLight: '#E2E8F0',
  metalMid: '#94A3B8',
  metalDark: '#334155',
  slotCross: '#1E293B',
  trayBg: 'rgba(9, 13, 22, 0.75)',
  trayBorder: 'rgba(148, 163, 184, 0.25)',
  traySlotBg: 'rgba(30, 41, 59, 0.7)',
  traySlotBorder: 'rgba(148, 163, 184, 0.18)',
  overlayBackdrop: 'rgba(2, 6, 23, 0.8)',
  modalBg: '#1E293B',
  modalBorder: '#334155',
  accentPrimary: '#3B82F6',
  accentDanger: '#EF4444',
};

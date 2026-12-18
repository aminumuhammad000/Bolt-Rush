import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  CURRENT_LEVEL: 'bolt_rush_current_level',
  BEST_LEVEL: 'bolt_rush_best_level',
  SOUND_ENABLED: 'bolt_rush_sound_enabled',
  MUSIC_ENABLED: 'bolt_rush_music_enabled',
  ONBOARDING_SEEN: 'bolt_rush_onboarding_seen',
} as const;

export interface SavedProgress {
  currentLevel: number;
  bestLevel: number;
  soundEnabled: boolean;
  musicEnabled: boolean;
  hasSeenOnboarding: boolean;
}

export async function loadProgress(): Promise<SavedProgress> {
  try {
    const [curRaw, bestRaw, soundRaw, musicRaw, onboardingRaw] = await Promise.all([
      AsyncStorage.getItem(KEYS.CURRENT_LEVEL),
      AsyncStorage.getItem(KEYS.BEST_LEVEL),
      AsyncStorage.getItem(KEYS.SOUND_ENABLED),
      AsyncStorage.getItem(KEYS.MUSIC_ENABLED),
      AsyncStorage.getItem(KEYS.ONBOARDING_SEEN),
    ]);

    const parsedCur = curRaw ? parseInt(curRaw, 10) : 1;
    const parsedBest = bestRaw ? parseInt(bestRaw, 10) : 1;
    const currentLevel = Number.isFinite(parsedCur) && parsedCur >= 1 ? parsedCur : 1;
    const bestLevel = Number.isFinite(parsedBest) && parsedBest >= 1 ? parsedBest : 1;
    const soundEnabled = soundRaw !== 'false';
    const musicEnabled = musicRaw !== 'false';
    const hasSeenOnboarding = onboardingRaw === 'true';

    return {
      currentLevel,
      bestLevel: Math.max(currentLevel, bestLevel),
      soundEnabled,
      musicEnabled,
      hasSeenOnboarding,
    };
  } catch {
    return {
      currentLevel: 1,
      bestLevel: 1,
      soundEnabled: true,
      musicEnabled: true,
      hasSeenOnboarding: false,
    };
  }
}

export async function saveProgress(currentLevel: number, bestLevel: number): Promise<void> {
  try {
    await Promise.all([
      AsyncStorage.setItem(KEYS.CURRENT_LEVEL, String(currentLevel)),
      AsyncStorage.setItem(KEYS.BEST_LEVEL, String(bestLevel)),
    ]);
  } catch {
    // Ignore storage errors gracefully
  }
}

export async function saveSoundEnabled(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.SOUND_ENABLED, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors gracefully
  }
}

export async function saveMusicEnabled(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.MUSIC_ENABLED, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors gracefully
  }
}

export async function saveOnboardingSeen(seen: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.ONBOARDING_SEEN, seen ? 'true' : 'false');
  } catch {
    // Ignore storage errors gracefully
  }
}

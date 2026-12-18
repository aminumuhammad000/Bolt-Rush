import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BaseBoardView } from '../src/components/BaseBoardView';
import { FlyingScrewOverlay } from '../src/components/FlyingScrewOverlay';
import { GameOverlay } from '../src/components/GameOverlay';
import { HintOverlay } from '../src/components/HintOverlay';
import { InfoModal } from '../src/components/InfoModal';
import { LevelSelectModal } from '../src/components/LevelSelectModal';
import { OnboardingOverlay } from '../src/components/OnboardingOverlay';
import { PlateLayer } from '../src/components/PlateLayer';
import { TrayBar } from '../src/components/TrayBar';
import {
  BOOSTER_HEIGHT,
  BOOSTER_Y,
  DARK_THEME,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
} from '../src/constants/theme';
import { useGameStore } from '../src/store/gameStore';
import { getBoardShapeForLevel } from '../src/utils/puzzleTemplates';

export default function BoltRushScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [infoVisible, setInfoVisible] = useState(false);
  const [levelSelectVisible, setLevelSelectVisible] = useState(false);

  const initialized = useGameStore((s) => s.initialized);
  const level = useGameStore((s) => s.level);
  const bestLevel = useGameStore((s) => s.bestLevel);
  const plates = useGameStore((s) => s.plates);
  const tray = useGameStore((s) => s.tray);
  const flyingScrews = useGameStore((s) => s.flyingScrews);
  const clearingIds = useGameStore((s) => s.clearingIds);
  const status = useGameStore((s) => s.status);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const musicEnabled = useGameStore((s) => s.musicEnabled);
  const hasSeenOnboarding = useGameStore((s) => s.hasSeenOnboarding);
  const maxTraySlots = useGameStore((s) => s.maxTraySlots);
  const extraSlotUsed = useGameStore((s) => s.extraSlotUsed);
  const undosLeft = useGameStore((s) => s.undosLeft);
  const hintsLeft = useGameStore((s) => s.hintsLeft);
  const activeHint = useGameStore((s) => s.activeHint);
  const hintMessage = useGameStore((s) => s.hintMessage);
  const historyLength = useGameStore((s) => s.history.length);

  const initGame = useGameStore((s) => s.initGame);
  const tapScrew = useGameStore((s) => s.tapScrew);
  const completeScrewFlight = useGameStore((s) => s.completeScrewFlight);
  const finishPlateFall = useGameStore((s) => s.finishPlateFall);
  const undoMove = useGameStore((s) => s.undoMove);
  const refillUndos = useGameStore((s) => s.refillUndos);
  const requestHint = useGameStore((s) => s.requestHint);
  const refillHints = useGameStore((s) => s.refillHints);
  const clearHintMessage = useGameStore((s) => s.clearHintMessage);
  const activateExtraSlot = useGameStore((s) => s.activateExtraSlot);
  const restartLevel = useGameStore((s) => s.restartLevel);
  const selectLevel = useGameStore((s) => s.selectLevel);
  const nextLevel = useGameStore((s) => s.nextLevel);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const toggleMusic = useGameStore((s) => s.toggleMusic);
  const dismissOnboarding = useGameStore((s) => s.dismissOnboarding);
  const replayOnboarding = useGameStore((s) => s.replayOnboarding);

  useEffect(() => {
    if (!initialized) {
      initGame();
    }
  }, [initialized, initGame]);

  useEffect(() => {
    if (!hintMessage) return;
    const timer = setTimeout(() => {
      clearHintMessage();
    }, 2600);
    return () => clearTimeout(timer);
  }, [hintMessage, clearHintMessage]);

  const theme = DARK_THEME;
  const isDark = true;
  const totalScrews = plates.reduce((sum, p) => sum + p.screws.length, 0);
  const removedScrews = plates.reduce(
    (sum, p) => sum + p.screws.filter((s) => s.removed).length,
    0
  );
  const progressRatio = totalScrews > 0 ? removedScrews / totalScrews : 0;

  const canUndo =
    status === 'playing' &&
    undosLeft > 0 &&
    historyLength > 0 &&
    flyingScrews.length === 0 &&
    clearingIds.length === 0;
  const canRefillUndo = status === 'playing' && undosLeft === 0;
  const canHint =
    status === 'playing' &&
    hintsLeft > 0 &&
    activeHint === null &&
    flyingScrews.length === 0 &&
    clearingIds.length === 0;
  const canRefillHint = status === 'playing' && hintsLeft === 0 && activeHint === null;
  const canExtraSlot = status === 'playing' && !extraSlotUsed;

  const handleRefillUndo = () => {
    if (!canRefillUndo) return;
    refillUndos();
  };

  const handleExtraSlot = () => {
    if (!canExtraSlot) return;
    activateExtraSlot();
  };

  // Scale 360x542 logical canvas to fit remaining viewport below the top-anchored header
  const headerReserveH = 78;
  const availW = Math.max(280, width - insets.left - insets.right - 12);
  const availH = Math.max(400, height - insets.top - insets.bottom - headerReserveH);
  const scale = Math.min(availW / LOGICAL_WIDTH, availH / LOGICAL_HEIGHT, 1.35);

  return (
    <LinearGradient colors={theme.bgGradient} style={styles.root}>
      <SafeAreaView style={styles.safeArea}>
        {/* Top-Anchored Professional Header */}
        <View style={styles.headerOuter}>
          <View
            style={[
              styles.topBar,
              {
                backgroundColor: theme.topBarBg,
                borderColor: theme.topBarBorder,
              },
            ]}
          >
            <View style={styles.headerRow}>
              <View style={styles.statsRow}>
                <Pressable
                  onPress={() => setLevelSelectVisible(true)}
                  accessibilityLabel="Select level"
                  style={({ pressed }) => [
                    styles.levelBlock,
                    { opacity: pressed ? 0.72 : 1 },
                  ]}
                >
                  <View style={styles.levelLabelRow}>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                      LEVEL
                    </Text>
                    <Ionicons name="chevron-down" size={11} color={theme.textSecondary} />
                  </View>
                  <Text style={[styles.statValue, { color: theme.textPrimary }]}>
                    {level}
                  </Text>
                </Pressable>

                <View style={styles.statDivider} />

                <View style={styles.metaCol}>
                  <View style={styles.metaRow}>
                    <Ionicons name="trophy-outline" size={12} color={theme.textSecondary} />
                    <Text style={[styles.metaText, { color: theme.textPrimary }]}>
                      Best {bestLevel}
                    </Text>
                  </View>
                  <Text style={[styles.progressLabel, { color: theme.textSecondary }]}>
                    {removedScrews}/{totalScrews} bolts
                  </Text>
                </View>
              </View>

              <View style={styles.actionsRow}>
                <Pressable
                  onPress={() => setInfoVisible(true)}
                  accessibilityLabel="How to play and privacy info"
                  style={({ pressed }) => [
                    styles.iconBtn,
                    {
                      backgroundColor: theme.buttonBg,
                      borderColor: theme.topBarBorder,
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <Ionicons name="help-circle-outline" size={19} color={theme.buttonText} />
                </Pressable>

                <Pressable
                  onPress={toggleMusic}
                  accessibilityLabel="Toggle background music"
                  style={({ pressed }) => [
                    styles.iconBtn,
                    {
                      backgroundColor: theme.buttonBg,
                      borderColor: musicEnabled ? theme.topBarBorder : 'rgba(148, 163, 184, 0.14)',
                      opacity: pressed ? 0.72 : musicEnabled ? 1 : 0.55,
                    },
                  ]}
                >
                  <Ionicons
                    name={musicEnabled ? 'musical-notes' : 'musical-notes-outline'}
                    size={19}
                    color={musicEnabled ? theme.buttonText : theme.textSecondary}
                  />
                </Pressable>

                <Pressable
                  onPress={toggleSound}
                  accessibilityLabel="Toggle sound effects"
                  style={({ pressed }) => [
                    styles.iconBtn,
                    {
                      backgroundColor: theme.buttonBg,
                      borderColor: theme.topBarBorder,
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name={soundEnabled ? 'volume-high-outline' : 'volume-mute-outline'}
                    size={19}
                    color={theme.buttonText}
                  />
                </Pressable>

                <Pressable
                  onPress={restartLevel}
                  accessibilityLabel="Restart level"
                  style={({ pressed }) => [
                    styles.iconBtn,
                    {
                      backgroundColor: theme.buttonBg,
                      borderColor: theme.topBarBorder,
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <Ionicons name="refresh-outline" size={19} color={theme.buttonText} />
                </Pressable>
              </View>
            </View>

            {/* Integrated Level Progress Bar */}
            <View style={[styles.progressTrack, { backgroundColor: 'rgba(15, 23, 42, 0.22)' }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.round(progressRatio * 100)}%`,
                    backgroundColor: theme.accentPrimary,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        <View style={styles.centerWrapper}>
          <View
            style={[
              styles.logicalCanvas,
              {
                width: LOGICAL_WIDTH,
                height: LOGICAL_HEIGHT,
                transform: [{ scale }],
              },
            ]}
          >
            {/* Wooden/Copper Puzzle Base Silhouette */}
            <BaseBoardView
              shape={getBoardShapeForLevel(level)}
              theme={theme}
              progressRatio={progressRatio}
            />

            {/* Stacked Plates Layer */}
            {plates.map((plate) => (
              <PlateLayer
                key={plate.id}
                plate={plate}
                allPlates={plates}
                theme={theme}
                onTapScrew={tapScrew}
                onFinishFall={finishPlateFall}
              />
            ))}

            {/* Hint Highlight & Dead-End Feedback Layer */}
            <HintOverlay hint={activeHint} message={hintMessage} />

            {/* Tray (6 or 7 slots at bottom) */}
            <TrayBar
              tray={tray}
              clearingIds={clearingIds}
              maxSlots={maxTraySlots}
              theme={theme}
            />

            {/* Booster Bar (Undo, Hint & +1 Slot) */}
            <View
              style={[
                styles.boosterBar,
                {
                  top: BOOSTER_Y,
                  height: BOOSTER_HEIGHT,
                },
              ]}
            >
              <Pressable
                onPress={undosLeft === 0 ? handleRefillUndo : undoMove}
                disabled={undosLeft === 0 ? !canRefillUndo : !canUndo}
                accessibilityLabel={undosLeft === 0 ? 'Get 2 more undos' : 'Undo last move'}
                style={({ pressed }) => [
                  styles.boosterBtn,
                  {
                    backgroundColor: theme.topBarBg,
                    borderColor: theme.topBarBorder,
                    opacity:
                      (undosLeft === 0 ? !canRefillUndo : !canUndo)
                        ? 0.45
                        : pressed
                          ? 0.75
                          : 1,
                  },
                ]}
              >
                <Ionicons
                  name={undosLeft === 0 ? 'refresh' : 'arrow-undo'}
                  size={15}
                  color={theme.buttonText}
                />
                <Text style={[styles.boosterText, { color: theme.buttonText }]} numberOfLines={1}>
                  {undosLeft === 0 ? '+2 Undos' : `Undo (${undosLeft})`}
                </Text>
              </Pressable>

              <Pressable
                onPress={hintsLeft === 0 ? refillHints : requestHint}
                disabled={hintsLeft === 0 ? !canRefillHint : !canHint}
                accessibilityLabel={hintsLeft === 0 ? 'Get 2 more hints' : 'Show hint for next move'}
                style={({ pressed }) => [
                  styles.boosterBtn,
                  {
                    backgroundColor: activeHint ? 'rgba(251, 191, 36, 0.22)' : theme.topBarBg,
                    borderColor: activeHint ? '#FBBF24' : theme.topBarBorder,
                    opacity:
                      (hintsLeft === 0 ? !canRefillHint : !canHint) && !activeHint
                        ? 0.45
                        : pressed
                          ? 0.75
                          : 1,
                  },
                ]}
              >
                <Ionicons
                  name={hintsLeft === 0 ? 'refresh' : 'bulb'}
                  size={15}
                  color={activeHint ? '#FBBF24' : '#FDE047'}
                />
                <Text style={[styles.boosterText, { color: theme.buttonText }]} numberOfLines={1}>
                  {hintsLeft === 0 ? '+2 Hints' : `Hint (${hintsLeft})`}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleExtraSlot}
                disabled={!canExtraSlot}
                accessibilityLabel="Unlock extra tray slot"
                style={({ pressed }) => [
                  styles.boosterBtn,
                  {
                    backgroundColor: extraSlotUsed ? theme.accentPrimary : theme.topBarBg,
                    borderColor: extraSlotUsed ? theme.accentPrimary : theme.topBarBorder,
                    opacity: !canExtraSlot && !extraSlotUsed ? 0.45 : pressed ? 0.75 : 1,
                  },
                ]}
              >
                <Ionicons
                  name={extraSlotUsed ? 'checkmark-circle' : 'add-circle'}
                  size={15}
                  color={theme.buttonText}
                />
                <Text style={[styles.boosterText, { color: theme.buttonText }]} numberOfLines={1}>
                  {extraSlotUsed ? '7 Slots' : '+1 Slot'}
                </Text>
              </Pressable>
            </View>

            {/* Flying Screws Animation Layer */}
            <FlyingScrewOverlay
              flyingScrews={flyingScrews}
              theme={theme}
              onComplete={completeScrewFlight}
            />

            {/* Win / Lose Overlay */}
            <GameOverlay
              status={status}
              level={level}
              theme={theme}
              isDark={isDark}
              onNextLevel={nextLevel}
              onRetry={restartLevel}
            />

            {/* Guide & Privacy Modal */}
            <InfoModal
              visible={infoVisible}
              theme={theme}
              isDark={isDark}
              onReplayGuide={replayOnboarding}
              onClose={() => setInfoVisible(false)}
            />

            {/* Level Select Modal */}
            <LevelSelectModal
              visible={levelSelectVisible}
              currentLevel={level}
              bestLevel={bestLevel}
              theme={theme}
              isDark={isDark}
              onSelectLevel={selectLevel}
              onClose={() => setLevelSelectVisible(false)}
            />

            {/* First-Time Visual Onboarding Guide */}
            <OnboardingOverlay
              visible={initialized && !hasSeenOnboarding}
              theme={theme}
              onComplete={dismissOnboarding}
            />
          </View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  centerWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logicalCanvas: {
    position: 'relative',
    overflow: 'hidden',
  },
  headerOuter: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingTop: 6,
    zIndex: 80,
  },
  topBar: {
    borderRadius: 18,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 9,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  levelBlock: {
    alignItems: 'flex-start',
  },
  levelLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '900',
    lineHeight: 22,
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  metaCol: {
    justifyContent: 'center',
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '700',
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boosterBar: {
    position: 'absolute',
    left: 18,
    right: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    zIndex: 55,
  },
  boosterBtn: {
    flex: 1,
    height: '100%',
    borderRadius: 13,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    gap: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 3,
  },
  boosterText: {
    fontSize: 12,
    fontWeight: '700',
  },
  progressTrack: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});

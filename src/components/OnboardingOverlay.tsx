import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { AppTheme } from '../constants/theme';
import { ScrewColorId } from '../types/game';
import { ScrewHoleView, ScrewView } from './ScrewView';

interface OnboardingOverlayProps {
  visible: boolean;
  theme: AppTheme;
  onComplete: () => void;
}

const SLIDES = [
  {
    title: 'Tap Top Bolts First',
    description:
      'Watch the live preview: tap bright unlocked bolts to send them to the tray. Dimmed bolts stay locked under upper plates.',
  },
  {
    title: 'Match 3 to Clear Space',
    description:
      '3 matching colors side-by-side in the tray clear automatically. Keep slots free so the tray never fills up!',
  },
  {
    title: 'Drop Plates & Clear All',
    description:
      'Removing a plate’s last bolt drops it away, unlocking hidden bolts underneath. Clear every bolt to win!',
  },
] as const;

type BoltId = 't0' | 't1' | 't2' | 'b0' | 'b1' | 'b2';

interface DemoStep {
  slideIndex: number;
  removed: BoltId[];
  tray: ScrewColorId[];
  clearing: boolean;
  highlightBolt: BoltId | null;
  topFallen: boolean;
  bottomFallen: boolean;
  won: boolean;
  statusLabel: string;
}

const DEMO_SEQUENCE: DemoStep[] = [
  {
    slideIndex: 0,
    removed: [],
    tray: [],
    clearing: false,
    highlightBolt: 't0',
    topFallen: false,
    bottomFallen: false,
    won: false,
    statusLabel: 'Tap an unlocked red bolt',
  },
  {
    slideIndex: 0,
    removed: ['t0'],
    tray: ['red'],
    clearing: false,
    highlightBolt: 't1',
    topFallen: false,
    bottomFallen: false,
    won: false,
    statusLabel: 'Bolt moves into tray (1/3)',
  },
  {
    slideIndex: 1,
    removed: ['t0', 't1'],
    tray: ['red', 'red'],
    clearing: false,
    highlightBolt: 'b0',
    topFallen: false,
    bottomFallen: false,
    won: false,
    statusLabel: 'Tap 3rd red bolt to match!',
  },
  {
    slideIndex: 1,
    removed: ['t0', 't1', 'b0'],
    tray: ['red', 'red', 'red'],
    clearing: true,
    highlightBolt: null,
    topFallen: false,
    bottomFallen: false,
    won: false,
    statusLabel: '3 in a row — Cleared!',
  },
  {
    slideIndex: 2,
    removed: ['t0', 't1', 'b0', 't2'],
    tray: ['blue'],
    clearing: false,
    highlightBolt: 'b1',
    topFallen: true,
    bottomFallen: false,
    won: false,
    statusLabel: 'Top plate dropped! Locked bolt freed',
  },
  {
    slideIndex: 2,
    removed: ['t0', 't1', 'b0', 't2', 'b1'],
    tray: ['blue', 'blue'],
    clearing: false,
    highlightBolt: 'b2',
    topFallen: true,
    bottomFallen: false,
    won: false,
    statusLabel: 'Tap the newly unlocked blue bolt',
  },
  {
    slideIndex: 2,
    removed: ['t0', 't1', 'b0', 't2', 'b1', 'b2'],
    tray: ['blue', 'blue', 'blue'],
    clearing: true,
    highlightBolt: null,
    topFallen: true,
    bottomFallen: true,
    won: true,
    statusLabel: 'Sample level cleared!',
  },
];

const SLIDE_START_TICK = [0, 2, 4];

export const OnboardingOverlay: React.FC<OnboardingOverlayProps> = ({
  visible,
  theme,
  onComplete,
}) => {
  const [tick, setTick] = useState(0);

  const topPlateY = useSharedValue(0);
  const topPlateOpacity = useSharedValue(1);
  const bottomPlateY = useSharedValue(0);
  const bottomPlateOpacity = useSharedValue(1);

  useEffect(() => {
    if (!visible) {
      setTick(0);
      return;
    }

    const timer = setInterval(() => {
      setTick((prev) => (prev + 1) % DEMO_SEQUENCE.length);
    }, 1050);

    return () => clearInterval(timer);
  }, [visible]);

  const demo = DEMO_SEQUENCE[tick];

  useEffect(() => {
    topPlateY.value = withTiming(demo.topFallen ? 42 : 0, {
      duration: demo.topFallen ? 320 : 180,
      easing: Easing.out(Easing.quad),
    });
    topPlateOpacity.value = withTiming(demo.topFallen ? 0 : 1, {
      duration: demo.topFallen ? 280 : 180,
    });
    bottomPlateY.value = withTiming(demo.bottomFallen ? 42 : 0, {
      duration: demo.bottomFallen ? 320 : 180,
      easing: Easing.out(Easing.quad),
    });
    bottomPlateOpacity.value = withTiming(demo.bottomFallen ? 0 : 1, {
      duration: demo.bottomFallen ? 280 : 180,
    });
  }, [demo.topFallen, demo.bottomFallen, topPlateY, topPlateOpacity, bottomPlateY, bottomPlateOpacity]);

  const topPlateAnim = useAnimatedStyle(() => ({
    transform: [{ translateY: topPlateY.value }],
    opacity: topPlateOpacity.value,
  }));

  const bottomPlateAnim = useAnimatedStyle(() => ({
    transform: [{ translateY: bottomPlateY.value }],
    opacity: bottomPlateOpacity.value,
  }));

  if (!visible) return null;

  const activeSlide = demo.slideIndex;
  const current = SLIDES[activeSlide];
  const isLastSlide = activeSlide === SLIDES.length - 1;

  const jumpToSlide = (slideIdx: number) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, slideIdx));
    setTick(SLIDE_START_TICK[clamped]);
  };

  const handleNext = () => {
    if (isLastSlide) {
      setTick(0);
      onComplete();
    } else {
      jumpToSlide(activeSlide + 1);
    }
  };

  const renderBolt = (
    id: BoltId,
    color: ScrewColorId,
    left: number,
    top: number,
    covered = false
  ) => {
    const isRemoved = demo.removed.includes(id);
    const isHighlighted = demo.highlightBolt === id;

    return (
      <View key={id} style={[styles.boltPos, { left, top }]}>
        {isRemoved ? (
          <ScrewHoleView theme={theme} size={24} />
        ) : (
          <View style={isHighlighted ? styles.activeRing : undefined}>
            <ScrewView color={color} covered={covered} theme={theme} size={24} />
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.backdrop, { backgroundColor: theme.overlayBackdrop }]}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.modalBg,
            borderColor: theme.modalBorder,
          },
        ]}
      >
        {/* Top Row: Live Badge + Skip */}
        <View style={styles.topRow}>
          <View style={styles.stepPill}>
            <View style={styles.liveDot} />
            <Text style={[styles.stepPillText, { color: theme.accentPrimary }]}>
              LIVE PREVIEW • {activeSlide + 1}/{SLIDES.length}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              setTick(0);
              onComplete();
            }}
            hitSlop={8}
            style={({ pressed }) => [{ opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={[styles.skipText, { color: theme.textSecondary }]}>Skip</Text>
          </Pressable>
        </View>

        {/* Real-Time Mini Sample Level */}
        <View style={styles.demoBox}>
          <View style={styles.miniBoard}>
            {/* Bottom Plate (Layer 0) */}
            <Animated.View
              style={[
                styles.miniPlate,
                styles.bottomPlate,
                {
                  backgroundColor: theme.plateFill,
                  borderColor: theme.plateStroke,
                },
                bottomPlateAnim,
              ]}
            >
              {renderBolt('b0', 'red', 12, 11, false)}
              {renderBolt('b1', 'blue', 54, 11, false)}
              {renderBolt('b2', 'blue', 98, 11, !demo.topFallen)}
            </Animated.View>

            {/* Top Plate (Layer 1, covers b2 until dropped) */}
            <Animated.View
              style={[
                styles.miniPlate,
                styles.topPlate,
                {
                  backgroundColor: theme.plateHighlight,
                  borderColor: theme.plateStroke,
                },
                topPlateAnim,
              ]}
            >
              {renderBolt('t0', 'red', 16, 10, false)}
              {renderBolt('t1', 'red', 86, 10, false)}
              {renderBolt('t2', 'blue', 51, 38, false)}
            </Animated.View>

            {demo.won && (
              <View style={styles.winBanner}>
                <Ionicons name="checkmark-circle" size={16} color="#22C55E" />
                <Text style={styles.winBannerText}>Cleared!</Text>
              </View>
            )}
          </View>

          {/* Mini 4-Slot Tray */}
          <View
            style={[
              styles.miniTray,
              {
                backgroundColor: theme.trayBg,
                borderColor: demo.clearing ? '#22C55E' : theme.trayBorder,
              },
            ]}
          >
            {[0, 1, 2, 3].map((slotIdx) => {
              const color = demo.tray[slotIdx];
              return (
                <View
                  key={slotIdx}
                  style={[
                    styles.miniSlot,
                    {
                      backgroundColor: theme.traySlotBg,
                      borderColor: demo.clearing && color ? '#22C55E' : theme.traySlotBorder,
                    },
                  ]}
                >
                  {color ? <ScrewView color={color} theme={theme} size={20} /> : null}
                </View>
              );
            })}
          </View>

          <Text style={[styles.liveCaption, { color: demo.clearing ? '#4ADE80' : theme.textSecondary }]}>
            {demo.statusLabel}
          </Text>
        </View>

        {/* Carousel Slide Text */}
        <Text style={[styles.title, { color: theme.textPrimary }]}>{current.title}</Text>
        <Text style={[styles.description, { color: theme.textSecondary }]}>
          {current.description}
        </Text>

        {/* Interactive Carousel Dots */}
        <View style={styles.dotsRow}>
          {SLIDES.map((_, idx) => (
            <Pressable
              key={idx}
              onPress={() => jumpToSlide(idx)}
              hitSlop={6}
              style={[
                styles.dot,
                {
                  width: idx === activeSlide ? 20 : 7,
                  backgroundColor: idx === activeSlide ? theme.accentPrimary : theme.modalBorder,
                },
              ]}
            />
          ))}
        </View>

        {/* Action Buttons */}
        <View style={styles.btnRow}>
          {activeSlide > 0 ? (
            <Pressable
              onPress={() => jumpToSlide(activeSlide - 1)}
              style={({ pressed }) => [
                styles.backBtn,
                {
                  borderColor: theme.modalBorder,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text style={[styles.backText, { color: theme.textSecondary }]}>Back</Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={handleNext}
            style={({ pressed }) => [
              styles.nextBtn,
              {
                backgroundColor: theme.accentPrimary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={styles.nextText}>{isLastSlide ? 'Start Playing' : 'Next'}</Text>
            <Ionicons
              name={isLastSlide ? 'play' : 'arrow-forward'}
              size={16}
              color="#FFFFFF"
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    zIndex: 250,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 332,
    borderRadius: 22,
    borderWidth: 1.5,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  stepPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(59, 130, 246, 0.14)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22C55E',
  },
  stepPillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  skipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  demoBox: {
    borderRadius: 14,
    backgroundColor: 'rgba(9, 13, 22, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.18)',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    marginBottom: 14,
    gap: 8,
  },
  miniBoard: {
    width: 264,
    height: 112,
    borderRadius: 10,
    backgroundColor: '#6D452E',
    borderWidth: 1.5,
    borderColor: '#29150A',
    position: 'relative',
    overflow: 'hidden',
  },
  miniPlate: {
    position: 'absolute',
    borderRadius: 10,
    borderWidth: 2,
  },
  bottomPlate: {
    left: 22,
    top: 48,
    width: 136,
    height: 46,
    zIndex: 1,
  },
  topPlate: {
    left: 108,
    top: 14,
    width: 128,
    height: 68,
    zIndex: 2,
  },
  boltPos: {
    position: 'absolute',
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeRing: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#FBBF24',
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  winBanner: {
    position: 'absolute',
    alignSelf: 'center',
    top: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#22C55E',
    zIndex: 10,
  },
  winBannerText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '800',
  },
  miniTray: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  miniSlot: {
    width: 26,
    height: 26,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveCaption: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 5,
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 14,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  dot: {
    height: 7,
    borderRadius: 4,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  backBtn: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  nextBtn: {
    flex: 2,
    flexDirection: 'row',
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  nextText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});

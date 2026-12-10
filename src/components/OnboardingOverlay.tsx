import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppTheme } from '../constants/theme';
import { ScrewView } from './ScrewView';

interface OnboardingOverlayProps {
  visible: boolean;
  theme: AppTheme;
  onComplete: () => void;
}

const STEPS = [
  {
    title: 'Unscrew Top Bolts First',
    description:
      'Tap bright unlocked bolts to remove them. Dimmed bolts are protected under upper plates until those plates fall away.',
  },
  {
    title: 'Match 3 of a Color',
    description:
      'Bolts fly into your 6-slot tray. Group 3 matching colors together to clear them and free up space!',
  },
  {
    title: 'Think Before You Tap',
    description:
      'If all 6 tray slots fill up with no match, you have to repeat the level. Use Undo wisely or unlock +1 Slot when needed!',
  },
] as const;

export const OnboardingOverlay: React.FC<OnboardingOverlayProps> = ({
  visible,
  theme,
  onComplete,
}) => {
  const [step, setStep] = useState(0);

  if (!visible) return null;

  const isLast = step === STEPS.length - 1;
  const current = STEPS[step];

  const handleNext = () => {
    if (isLast) {
      setStep(0);
      onComplete();
    } else {
      setStep((s) => s + 1);
    }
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
        {/* Top Row: Badge + Skip */}
        <View style={styles.topRow}>
          <View style={styles.stepPill}>
            <Text style={[styles.stepPillText, { color: theme.accentPrimary }]}>
              HOW TO PLAY • {step + 1}/{STEPS.length}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              setStep(0);
              onComplete();
            }}
            hitSlop={8}
            style={({ pressed }) => [{ opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={[styles.skipText, { color: theme.textSecondary }]}>Skip</Text>
          </Pressable>
        </View>

        {/* Visual Demonstration Box */}
        <View style={styles.demoBox}>
          {step === 0 && (
            <View style={styles.demoRow}>
              <View style={styles.demoItem}>
                <View style={styles.highlightRing}>
                  <ScrewView color="red" theme={theme} size={42} />
                </View>
                <View style={styles.badgeRow}>
                  <Ionicons name="checkmark-circle" size={14} color="#22C55E" />
                  <Text style={styles.demoLabel}>Tap</Text>
                </View>
              </View>

              <Ionicons name="arrow-forward" size={18} color={theme.textSecondary} />

              <View style={styles.demoItem}>
                <ScrewView color="blue" covered theme={theme} size={42} />
                <View style={styles.badgeRow}>
                  <Ionicons name="lock-closed" size={13} color="#EF4444" />
                  <Text style={styles.demoLabel}>Locked</Text>
                </View>
              </View>
            </View>
          )}

          {step === 1 && (
            <View style={styles.demoColumn}>
              <View style={styles.miniTray}>
                <ScrewView color="green" theme={theme} size={34} />
                <ScrewView color="green" theme={theme} size={34} />
                <ScrewView color="green" theme={theme} size={34} />
                <Ionicons name="arrow-forward" size={16} color={theme.textSecondary} />
                <View style={styles.clearBadge}>
                  <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                </View>
              </View>
              <Text style={[styles.demoHint, { color: theme.textSecondary }]}>
                3 matching bolts = instant clear!
              </Text>
            </View>
          )}

          {step === 2 && (
            <View style={styles.demoColumn}>
              <View style={styles.miniTrayWarn}>
                <ScrewView color="red" theme={theme} size={26} />
                <ScrewView color="blue" theme={theme} size={26} />
                <ScrewView color="yellow" theme={theme} size={26} />
                <ScrewView color="purple" theme={theme} size={26} />
                <ScrewView color="orange" theme={theme} size={26} />
                <ScrewView color="green" theme={theme} size={26} />
              </View>
              <View style={styles.badgeRow}>
                <Ionicons name="warning" size={14} color="#EF4444" />
                <Text style={[styles.demoHint, { color: '#FCA5A5' }]}>
                  6/6 full with no match = Repeat Level
                </Text>
              </View>
            </View>
          )}
        </View>

        <Text style={[styles.title, { color: theme.textPrimary }]}>{current.title}</Text>
        <Text style={[styles.description, { color: theme.textSecondary }]}>
          {current.description}
        </Text>

        {/* Step Dots */}
        <View style={styles.dotsRow}>
          {STEPS.map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.dot,
                {
                  width: idx === step ? 18 : 6,
                  backgroundColor: idx === step ? theme.accentPrimary : theme.modalBorder,
                },
              ]}
            />
          ))}
        </View>

        {/* Action Buttons */}
        <View style={styles.btnRow}>
          {step > 0 ? (
            <Pressable
              onPress={() => setStep((s) => s - 1)}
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
            <Text style={styles.nextText}>{isLast ? 'Start Playing' : 'Next'}</Text>
            <Ionicons
              name={isLast ? 'play' : 'arrow-forward'}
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
    maxWidth: 326,
    borderRadius: 22,
    borderWidth: 1.5,
    padding: 20,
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
    marginBottom: 14,
  },
  stepPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(59, 130, 246, 0.14)',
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
    height: 98,
    borderRadius: 14,
    backgroundColor: 'rgba(9, 13, 22, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    paddingHorizontal: 12,
  },
  demoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  demoItem: {
    alignItems: 'center',
    gap: 6,
  },
  highlightRing: {
    padding: 3,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: '#22C55E',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  demoLabel: {
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '700',
  },
  demoColumn: {
    alignItems: 'center',
    gap: 8,
  },
  miniTray: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(30, 41, 59, 0.85)',
  },
  miniTrayWarn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.5)',
    backgroundColor: 'rgba(30, 41, 59, 0.85)',
  },
  clearBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoHint: {
    fontSize: 11,
    fontWeight: '600',
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 16,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 16,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  nextBtn: {
    flex: 1,
    height: 44,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  nextText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});

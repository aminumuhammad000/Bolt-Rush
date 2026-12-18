import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LOGICAL_WIDTH, SCREW_RADIUS, TRAY_Y } from '../constants/theme';
import { HintMove } from '../utils/hintSolver';

interface HintOverlayProps {
  hint: HintMove | null;
  message: string | null;
}

const RING_SIZE = SCREW_RADIUS * 2 + 16;

export const HintOverlay: React.FC<HintOverlayProps> = ({ hint, message }) => {
  const pulse = useSharedValue(1);
  const ripple = useSharedValue(0);
  const bob = useSharedValue(0);

  useEffect(() => {
    if (!hint) return;

    pulse.value = 1;
    ripple.value = 0;
    bob.value = 0;

    pulse.value = withRepeat(
      withSequence(
        withTiming(1.12, { duration: 550, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 550, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      false
    );

    ripple.value = withRepeat(
      withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) }),
      -1,
      false
    );

    bob.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 500, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 500, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      false
    );
  }, [hint, bob, pulse, ripple]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  const rippleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + ripple.value * 0.55 }],
    opacity: (1 - ripple.value) * 0.75,
  }));

  const bobStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bob.value }],
  }));

  if (!hint && !message) return null;

  const showBadgeBelow = hint ? hint.y < 68 : false;
  const badgeLeft = hint
    ? Math.max(12, Math.min(LOGICAL_WIDTH - 96, hint.x - 42))
    : 0;

  return (
    <View pointerEvents="none" style={styles.overlay}>
      {hint && (
        <>
          {/* Expanding outer ripple */}
          <Animated.View
            style={[
              styles.rippleRing,
              {
                left: hint.x - RING_SIZE / 2,
                top: hint.y - RING_SIZE / 2,
                width: RING_SIZE,
                height: RING_SIZE,
                borderRadius: RING_SIZE / 2,
              },
              rippleStyle,
            ]}
          />

          {/* Crisp pulsing target ring */}
          <Animated.View
            style={[
              styles.targetRing,
              {
                left: hint.x - RING_SIZE / 2,
                top: hint.y - RING_SIZE / 2,
                width: RING_SIZE,
                height: RING_SIZE,
                borderRadius: RING_SIZE / 2,
              },
              pulseStyle,
            ]}
          />

          {/* Floating directional badge */}
          <Animated.View
            style={[
              styles.badgeContainer,
              {
                left: badgeLeft,
                top: showBadgeBelow ? hint.y + RING_SIZE / 2 + 4 : hint.y - RING_SIZE / 2 - 32,
              },
              bobStyle,
            ]}
          >
            {showBadgeBelow && (
              <Ionicons name="caret-up" size={14} color="#FBBF24" style={styles.caretUp} />
            )}
            <View style={styles.badgePill}>
              <Ionicons name="bulb" size={11} color="#0F172A" />
              <Text style={styles.badgeText}>TAP</Text>
            </View>
            {!showBadgeBelow && (
              <Ionicons name="caret-down" size={14} color="#FBBF24" style={styles.caretDown} />
            )}
          </Animated.View>
        </>
      )}

      {message && (
        <View style={[styles.toastWrapper, { top: TRAY_Y - 38 }]}>
          <View style={styles.toastPill}>
            <Ionicons name="alert-circle" size={15} color="#FBBF24" />
            <Text style={styles.toastText}>{message}</Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 45,
  },
  rippleRing: {
    position: 'absolute',
    borderWidth: 2.5,
    borderColor: '#FDE68A',
  },
  targetRing: {
    position: 'absolute',
    borderWidth: 3,
    borderColor: '#FBBF24',
    backgroundColor: 'rgba(251, 191, 36, 0.14)',
    shadowColor: '#FBBF24',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 6,
  },
  badgeContainer: {
    position: 'absolute',
    width: 84,
    alignItems: 'center',
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FBBF24',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#FEF3C7',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 5,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: 0.6,
  },
  caretDown: {
    marginTop: -4,
  },
  caretUp: {
    marginBottom: -4,
  },
  toastWrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  toastPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    borderColor: 'rgba(251, 191, 36, 0.5)',
    borderWidth: 1.2,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
  toastText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '700',
  },
});

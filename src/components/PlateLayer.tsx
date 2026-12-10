import * as Haptics from 'expo-haptics';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { AppTheme, SCREW_RADIUS } from '../constants/theme';
import { Plate } from '../types/game';
import { isScrewCovered } from '../utils/levelGenerator';
import { playSound } from '../utils/sound';
import { ScrewHoleView, ScrewView } from './ScrewView';

interface PlateLayerProps {
  plate: Plate;
  allPlates: Plate[];
  theme: AppTheme;
  onTapScrew: (plateId: string, screwId: string) => void;
  onFinishFall: (plateId: string) => void;
}

export const PlateLayer: React.FC<PlateLayerProps> = ({
  plate,
  allPlates,
  theme,
  onTapScrew,
  onFinishFall,
}) => {
  const translateY = useSharedValue(0);
  const shakeX = useSharedValue(0);
  const opacity = useSharedValue(1);
  const rotate = useSharedValue(0);

  const triggerBlockedShake = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    playSound('blocked');
    shakeX.value = withSequence(
      withTiming(-5, { duration: 45 }),
      withTiming(5, { duration: 45 }),
      withTiming(-4, { duration: 45 }),
      withTiming(4, { duration: 45 }),
      withTiming(0, { duration: 45 })
    );
  };

  useEffect(() => {
    if (plate.falling) {
      const tilt = plate.layer % 2 === 0 ? 7 : -7;
      translateY.value = withTiming(150, {
        duration: 340,
        easing: Easing.in(Easing.quad),
      });
      rotate.value = withTiming(tilt, {
        duration: 340,
        easing: Easing.out(Easing.quad),
      });
      opacity.value = withTiming(
        0,
        { duration: 320, easing: Easing.out(Easing.quad) },
        (finished) => {
          if (finished) {
            runOnJS(onFinishFall)(plate.id);
          }
        }
      );
    } else if (!plate.fallen) {
      translateY.value = 0;
      opacity.value = 1;
      rotate.value = 0;
    }
  }, [plate.falling, plate.fallen, plate.id, plate.layer, onFinishFall, opacity, rotate, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: shakeX.value },
      { translateY: translateY.value },
      { rotate: `${rotate.value}deg` },
    ],
    opacity: opacity.value,
  }));

  if (plate.fallen) return null;

  const screwSize = SCREW_RADIUS * 2;
  // Subtle layer-based tint variation so overlapping plates read clearly as a 3D stack
  const layerTints = [
    theme.plateFill,
    theme.plateHighlight,
    theme.plateFill,
  ];
  const plateBg = layerTints[plate.layer % layerTints.length];

  return (
    <Animated.View
      pointerEvents={plate.falling ? 'none' : 'box-none'}
      style={[
        styles.plateContainer,
        {
          left: plate.x,
          top: plate.y,
          width: plate.width,
          height: plate.height,
          zIndex: plate.layer + 1,
        },
        animatedStyle,
      ]}
    >
      {/* Lavender metal plate body with dark outline (custom SVG shape or rounded rect) */}
      {plate.svgPath ? (
        <View pointerEvents="none" style={styles.svgPlateWrapper}>
          <Svg
            width={plate.width + 8}
            height={plate.height + 10}
            viewBox={`-4 -3 ${plate.width + 8} ${plate.height + 10}`}
          >
            <Defs>
              <LinearGradient id={`plateGrad-${plate.id}`} x1="0.1" y1="0" x2="0.9" y2="1">
                <Stop offset="0%" stopColor={theme.plateHighlight} />
                <Stop offset="40%" stopColor={plateBg} />
                <Stop offset="100%" stopColor="#7C6AD6" />
              </LinearGradient>
            </Defs>
            {/* Soft cast shadow */}
            <Path
              d={plate.svgPath}
              fill="rgba(2, 6, 23, 0.34)"
              transform="translate(0, 5)"
            />
            {/* Metallic plate body + crisp dark ink outline */}
            <Path
              d={plate.svgPath}
              fill={`url(#plateGrad-${plate.id})`}
              stroke={theme.plateStroke}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Specular inner rim */}
            <Path
              d={plate.svgPath}
              fill="none"
              stroke="rgba(255, 255, 255, 0.42)"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
          </Svg>
        </View>
      ) : (
        <View
          pointerEvents="none"
          style={[
            styles.plateBody,
            {
              borderRadius: plate.cornerRadius,
              backgroundColor: plateBg,
              borderColor: theme.plateStroke,
              shadowColor: theme.plateShadow,
            },
          ]}
        >
          {/* Inner top highlight */}
          <View
            style={[
              styles.plateHighlight,
              {
                borderTopLeftRadius: plate.cornerRadius - 3,
                borderTopRightRadius: plate.cornerRadius - 3,
                backgroundColor: theme.plateHighlight,
              },
            ]}
          />
        </View>
      )}

      {/* Screws & holes */}
      {plate.screws.map((screw) => {
        const localX = screw.x - plate.x - SCREW_RADIUS;
        const localY = screw.y - plate.y - SCREW_RADIUS;

        if (screw.removed) {
          return (
            <View
              key={screw.id}
              pointerEvents="none"
              style={[
                styles.screwWrapper,
                { left: localX, top: localY, width: screwSize, height: screwSize },
              ]}
            >
              <ScrewHoleView theme={theme} size={screwSize} />
            </View>
          );
        }

        const covered = isScrewCovered(screw, plate.layer, allPlates);

        return (
          <Pressable
            key={screw.id}
            hitSlop={6}
            onPress={() => {
              if (covered) {
                triggerBlockedShake();
                return;
              }
              onTapScrew(plate.id, screw.id);
            }}
            style={({ pressed }) => [
              styles.screwWrapper,
              {
                left: localX,
                top: localY,
                width: screwSize,
                height: screwSize,
                transform: [{ scale: pressed && !covered ? 0.9 : 1 }],
              },
            ]}
          >
            <ScrewView color={screw.color} covered={covered} theme={theme} size={screwSize} />
          </Pressable>
        );
      })}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  plateContainer: {
    position: 'absolute',
  },
  plateBody: {
    flex: 1,
    borderWidth: 2.5,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 5,
    overflow: 'hidden',
  },
  plateHighlight: {
    height: 6,
    opacity: 0.7,
  },
  svgPlateWrapper: {
    position: 'absolute',
    left: -4,
    top: -3,
  },
  screwWrapper: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

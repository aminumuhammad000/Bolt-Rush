import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { AppTheme, SCREW_RADIUS } from '../constants/theme';
import { FlyingScrew } from '../types/game';
import { ScrewView } from './ScrewView';

interface FlyingScrewItemProps {
  item: FlyingScrew;
  theme: AppTheme;
  onComplete: (id: string) => void;
}

const FlyingScrewItem: React.FC<FlyingScrewItemProps> = ({ item, theme, onComplete }) => {
  const x = useSharedValue(item.fromX - SCREW_RADIUS);
  const y = useSharedValue(item.fromY - SCREW_RADIUS);
  const scale = useSharedValue(1);

  useEffect(() => {
    x.value = withTiming(item.toX - SCREW_RADIUS, {
      duration: 210,
      easing: Easing.out(Easing.cubic),
    });
    y.value = withTiming(
      item.toY - SCREW_RADIUS,
      {
        duration: 210,
        easing: Easing.inOut(Easing.cubic),
      },
      (finished) => {
        if (finished) {
          runOnJS(onComplete)(item.id);
        }
      }
    );
    scale.value = withSequence(
      withTiming(1.22, { duration: 100 }),
      withTiming(1, { duration: 110 })
    );
  }, [item.id, item.toX, item.toY, onComplete, scale, x, y]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { scale: scale.value },
    ],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.flyingItem, animStyle]}>
      <ScrewView color={item.color} theme={theme} size={SCREW_RADIUS * 2} />
    </Animated.View>
  );
};

interface FlyingScrewOverlayProps {
  flyingScrews: FlyingScrew[];
  theme: AppTheme;
  onComplete: (id: string) => void;
}

export const FlyingScrewOverlay: React.FC<FlyingScrewOverlayProps> = ({
  flyingScrews,
  theme,
  onComplete,
}) => {
  return (
    <>
      {flyingScrews.map((item) => (
        <FlyingScrewItem key={item.id} item={item} theme={theme} onComplete={onComplete} />
      ))}
    </>
  );
};

const styles = StyleSheet.create({
  flyingItem: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 100,
  },
});

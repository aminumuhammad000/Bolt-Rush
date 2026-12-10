import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  AppTheme,
  LOGICAL_WIDTH,
  SCREW_COLORS,
  SCREW_RADIUS,
  TRAY_HEIGHT,
  TRAY_SLOTS,
  TRAY_Y,
} from '../constants/theme';
import { TrayScrew } from '../types/game';
import { ScrewView } from './ScrewView';

interface TraySlotItemProps {
  item: TrayScrew;
  isClearing: boolean;
  theme: AppTheme;
  screwSize: number;
}

const TraySlotItem: React.FC<TraySlotItemProps> = ({ item, isClearing, theme, screwSize }) => {
  const scale = useSharedValue(0.85);
  const opacity = useSharedValue(1);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 14, stiffness: 220 });
  }, [scale]);

  useEffect(() => {
    if (isClearing) {
      scale.value = withTiming(1.35, { duration: 160 });
      opacity.value = withTiming(0, { duration: 170 });
    }
  }, [isClearing, opacity, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={animStyle}>
      <ScrewView color={item.color} theme={theme} size={screwSize} />
    </Animated.View>
  );
};

interface TrayBarProps {
  tray: TrayScrew[];
  clearingIds: string[];
  maxSlots?: number;
  theme: AppTheme;
}

export const TrayBar: React.FC<TrayBarProps> = ({
  tray,
  clearingIds,
  maxSlots = TRAY_SLOTS,
  theme,
}) => {
  const slots = Array.from({ length: maxSlots }, (_, idx) => tray[idx] ?? null);
  const isExpanded = maxSlots > TRAY_SLOTS;
  const slotSize = isExpanded ? 39 : 44;
  const screwSize = isExpanded ? 28 : SCREW_RADIUS * 2;

  return (
    <View
      style={[
        styles.trayContainer,
        {
          top: TRAY_Y,
          height: TRAY_HEIGHT,
          width: LOGICAL_WIDTH - 36,
          left: 18,
          backgroundColor: theme.trayBg,
          borderColor: theme.trayBorder,
        },
      ]}
    >
      {slots.map((item, idx) => {
        const isBonusSlot = isExpanded && idx === maxSlots - 1;
        const isAdjacentPair = item
          ? tray[idx - 1]?.color === item.color || tray[idx + 1]?.color === item.color
          : false;
        const borderColor = isAdjacentPair
          ? SCREW_COLORS[item!.color].ring
          : isBonusSlot
            ? theme.accentPrimary
            : theme.traySlotBorder;

        return (
            <View
              key={idx}
              style={[
                styles.slot,
                {
                  width: slotSize,
                  height: slotSize,
                  borderRadius: slotSize / 2,
                  backgroundColor: theme.traySlotBg,
                  borderColor,
                  borderStyle: isBonusSlot && !item ? 'dashed' : 'solid',
                },
              ]}
            >
              {!item && (
                <View
                  pointerEvents="none"
                  style={[
                    styles.emptyDot,
                    { backgroundColor: isBonusSlot ? theme.accentPrimary : theme.traySlotBorder },
                  ]}
                />
              )}
              {item ? (
              <TraySlotItem
                key={item.id}
                item={item}
                isClearing={clearingIds.includes(item.id)}
                theme={theme}
                screwSize={screwSize}
              />
            ) : null}
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  trayContainer: {
    position: 'absolute',
    borderRadius: 20,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 6,
    zIndex: 50,
  },
  slot: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    opacity: 0.45,
  },
});

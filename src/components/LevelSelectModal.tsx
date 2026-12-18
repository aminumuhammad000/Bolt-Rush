import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppTheme } from '../constants/theme';
import { getBoardShapeForLevel } from '../utils/puzzleTemplates';

const MIN_DISPLAY_LEVELS = 1000;

interface LevelSelectModalProps {
  visible: boolean;
  currentLevel: number;
  bestLevel: number;
  theme: AppTheme;
  isDark: boolean;
  onSelectLevel: (level: number) => void;
  onClose: () => void;
}

const SHAPE_LABELS: Record<string, string> = {
  shield: 'Shield',
  house: 'House',
  car: 'Car',
  rocket: 'Rocket',
  butterfly: 'Butterfly',
  crown: 'Crown',
  robot: 'Robot',
  hand: 'Hand',
};

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  visible,
  currentLevel,
  bestLevel,
  theme,
  isDark,
  onSelectLevel,
  onClose,
}) => {
  if (!visible) return null;

  const textColor = isDark ? '#F8FAFC' : '#0F172A';
  const subColor = isDark ? '#94A3B8' : '#475569';
  const lockedBg = isDark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(226, 232, 240, 0.85)';
  const unlockedBg = isDark ? 'rgba(51, 65, 85, 0.7)' : '#F1F5F9';

  const totalToShow = Math.max(MIN_DISPLAY_LEVELS, Math.ceil((bestLevel + 20) / 20) * 20);
  const levels = useMemo(
    () => Array.from({ length: totalToShow }, (_, i) => i + 1),
    [totalToShow]
  );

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
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: textColor }]}>Select Level</Text>
            <Text style={[styles.subtitle, { color: subColor }]}>
              1,000+ Levels • Unlocked up to {bestLevel}
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            accessibilityLabel="Close level select"
            style={({ pressed }) => [styles.closeBtn, { opacity: pressed ? 0.65 : 1 }]}
          >
            <Ionicons name="close" size={20} color={subColor} />
          </Pressable>
        </View>

        <FlatList
          data={levels}
          keyExtractor={(item) => String(item)}
          numColumns={4}
          style={styles.scroll}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.columnRow}
          showsVerticalScrollIndicator={false}
          initialNumToRender={24}
          maxToRenderPerBatch={24}
          windowSize={7}
          renderItem={({ item: lvl }) => {
            const isUnlocked = lvl <= bestLevel;
            const isCurrent = lvl === currentLevel;
            const shapeName = SHAPE_LABELS[getBoardShapeForLevel(lvl)] ?? 'Puzzle';

            return (
              <Pressable
                disabled={!isUnlocked}
                onPress={() => {
                  onSelectLevel(lvl);
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.cell,
                  {
                    backgroundColor: isCurrent
                      ? theme.accentPrimary
                      : isUnlocked
                        ? unlockedBg
                        : lockedBg,
                    borderColor: isCurrent ? theme.accentPrimary : theme.modalBorder,
                    opacity: !isUnlocked ? 0.55 : pressed ? 0.78 : 1,
                  },
                ]}
              >
                {isUnlocked ? (
                  <>
                    <Text
                      style={[
                        styles.cellNumber,
                        { color: isCurrent ? '#FFFFFF' : textColor },
                      ]}
                    >
                      {lvl}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.cellShape,
                        { color: isCurrent ? 'rgba(255,255,255,0.85)' : subColor },
                      ]}
                    >
                      {shapeName}
                    </Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="lock-closed" size={13} color={subColor} />
                    <Text style={[styles.cellLockedNum, { color: subColor }]}>{lvl}</Text>
                  </>
                )}
              </Pressable>
            );
          }}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    zIndex: 225,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 332,
    maxHeight: '82%',
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  scroll: {
    maxHeight: 340,
  },
  grid: {
    gap: 8,
    paddingBottom: 4,
  },
  columnRow: {
    gap: 8,
  },
  cell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  cellNumber: {
    fontSize: 16,
    fontWeight: '800',
  },
  cellLockedNum: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  cellShape: {
    fontSize: 9,
    fontWeight: '600',
    marginTop: 1,
  },
});

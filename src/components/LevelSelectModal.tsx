import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppTheme } from '../constants/theme';
import { getBoardShapeForLevel } from '../utils/puzzleTemplates';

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

  const totalToShow = Math.max(12, Math.ceil((bestLevel + 3) / 4) * 4);
  const levels = Array.from({ length: totalToShow }, (_, i) => i + 1);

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
              Unlocked up to Level {bestLevel}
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

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.grid}
          showsVerticalScrollIndicator={false}
        >
          {levels.map((lvl) => {
            const isUnlocked = lvl <= bestLevel;
            const isCurrent = lvl === currentLevel;
            const shapeName = SHAPE_LABELS[getBoardShapeForLevel(lvl)] ?? 'Puzzle';

            return (
              <Pressable
                key={lvl}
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
                  <Ionicons name="lock-closed" size={16} color={subColor} />
                )}
              </Pressable>
            );
          })}
        </ScrollView>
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 4,
  },
  cell: {
    width: '22.8%',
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
  cellShape: {
    fontSize: 9,
    fontWeight: '600',
    marginTop: 1,
  },
});

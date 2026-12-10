import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppTheme } from '../constants/theme';
import { GameStatus } from '../types/game';

interface GameOverlayProps {
  status: GameStatus;
  level: number;
  theme: AppTheme;
  isDark: boolean;
  onNextLevel: () => void;
  onRetry: () => void;
}

export const GameOverlay: React.FC<GameOverlayProps> = ({
  status,
  level,
  theme,
  isDark,
  onNextLevel,
  onRetry,
}) => {
  if (status === 'playing') return null;

  const isWon = status === 'won';
  const titleText = isWon ? 'Level cleared!' : 'Tray full!';
  const subtitleText = isWon
    ? `Level ${level} complete. Ready for the next challenge?`
    : 'You ran out of tray slots. Repeat this level to solve it!';
  const buttonLabel = isWon ? 'Next level' : 'Repeat Level';
  const buttonColor = isWon ? theme.accentPrimary : theme.accentDanger;
  const textColor = isDark ? '#F8FAFC' : '#0F172A';
  const subColor = isDark ? '#94A3B8' : '#475569';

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
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: isWon ? 'rgba(37, 99, 235, 0.14)' : 'rgba(239, 68, 68, 0.14)' },
          ]}
        >
          <Ionicons
            name={isWon ? 'checkmark-circle' : 'alert-circle'}
            size={44}
            color={buttonColor}
          />
        </View>

        <Text style={[styles.title, { color: textColor }]}>{titleText}</Text>
        <Text style={[styles.subtitle, { color: subColor }]}>{subtitleText}</Text>

        <Pressable
          onPress={isWon ? onNextLevel : onRetry}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: buttonColor,
              opacity: pressed ? 0.85 : 1,
              transform: [{ scale: pressed ? 0.97 : 1 }],
            },
          ]}
        >
          <Text style={styles.buttonText}>{buttonLabel}</Text>
          <Ionicons
            name={isWon ? 'arrow-forward' : 'refresh'}
            size={18}
            color="#FFFFFF"
          />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    zIndex: 200,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 300,
    borderRadius: 22,
    borderWidth: 1.5,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 26,
    borderRadius: 14,
    width: '100%',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  bonusButton: {
    marginBottom: 10,
  },
});

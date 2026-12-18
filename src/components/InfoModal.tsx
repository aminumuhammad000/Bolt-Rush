import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppTheme } from '../constants/theme';

const PRIVACY_POLICY_URL = 'https://bolt-rush.ameetechnology.com.ng/policy';

interface InfoModalProps {
  visible: boolean;
  theme: AppTheme;
  isDark: boolean;
  onReplayGuide?: () => void;
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({
  visible,
  theme,
  isDark,
  onReplayGuide,
  onClose,
}) => {
  if (!visible) return null;

  const textColor = isDark ? '#F8FAFC' : '#0F172A';
  const subColor = isDark ? '#94A3B8' : '#475569';
  const sectionBg = isDark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(241, 245, 249, 0.9)';

  const handleOpenPrivacy = () => {
    Linking.openURL(PRIVACY_POLICY_URL).catch(() => {});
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
        <View style={styles.header}>
          <Text style={[styles.title, { color: textColor }]}>Bolt Rush Guide</Text>
          <Pressable
            onPress={onClose}
            accessibilityLabel="Close guide"
            style={({ pressed }) => [
              styles.closeBtn,
              { opacity: pressed ? 0.65 : 1 },
            ]}
          >
            <Ionicons name="close" size={20} color={subColor} />
          </Pressable>
        </View>

        <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
          <View style={[styles.section, { backgroundColor: sectionBg }]}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>How to Play</Text>
            <Text style={[styles.itemText, { color: subColor }]}>
              1. Tap any uncovered colored screw to move it into the tray.
            </Text>
            <Text style={[styles.itemText, { color: subColor }]}>
              2. Match 3 screws of the same color in the tray to clear them.
            </Text>
            <Text style={[styles.itemText, { color: subColor }]}>
              3. Clear every plate without filling all tray slots!
            </Text>
          </View>

          <View style={[styles.section, { backgroundColor: sectionBg }]}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>Boosters</Text>
            <Text style={[styles.itemText, { color: subColor }]}>
              • Undo: Reverts your last move (2 free per level, refillable).
            </Text>
            <Text style={[styles.itemText, { color: subColor }]}>
              • Hint: Highlights the next winning bolt when you get stuck.
            </Text>
            <Text style={[styles.itemText, { color: subColor }]}>
              • +1 Slot: Expands the tray from 6 to 7 slots for the level.
            </Text>
          </View>

          <View style={[styles.section, { backgroundColor: sectionBg }]}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>Privacy</Text>
            <Text style={[styles.itemText, { color: subColor }]}>
              Game progress, sound, and theme preferences are saved locally on your device.
            </Text>
            <Pressable onPress={handleOpenPrivacy} style={styles.linkBtn}>
              <Text style={[styles.linkText, { color: theme.accentPrimary }]}>
                View Privacy Policy
              </Text>
              <Ionicons name="open-outline" size={14} color={theme.accentPrimary} />
            </Pressable>
          </View>
        </ScrollView>

        {onReplayGuide ? (
          <Pressable
            onPress={() => {
              onClose();
              onReplayGuide();
            }}
            style={({ pressed }) => [
              styles.replayBtn,
              {
                borderColor: theme.modalBorder,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Ionicons name="play-circle-outline" size={16} color={theme.accentPrimary} />
            <Text style={[styles.replayText, { color: theme.accentPrimary }]}>
              Show Visual Tutorial
            </Text>
          </Pressable>
        ) : null}

        <Pressable
          onPress={onClose}
          style={({ pressed }) => [
            styles.doneBtn,
            {
              backgroundColor: theme.accentPrimary,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text style={styles.doneText}>Got it</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    zIndex: 220,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 324,
    maxHeight: '88%',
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
  closeBtn: {
    padding: 4,
  },
  body: {
    marginBottom: 14,
  },
  section: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 6,
  },
  itemText: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 3,
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  linkText: {
    fontSize: 12,
    fontWeight: '700',
  },
  doneBtn: {
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  replayBtn: {
    height: 40,
    borderRadius: 12,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 8,
  },
  replayText: {
    fontSize: 14,
    fontWeight: '700',
  },
});

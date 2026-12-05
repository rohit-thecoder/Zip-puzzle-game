import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Animated,
  Easing,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PALETTE = {
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  ink: '#0F172A',
  muted: '#64748B',
  subtle: '#94A3B8',
  border: '#E2E8F0',
  blue: '#0A66C2',
  blueTint: '#EFF6FF',
  orange: '#F97316',
  orangeDeep: '#EA580C',
  orangeTint: '#FFF7ED',
  lockedBg: '#F1F5F9',
};


const CHAPTERS = [
  { id: 1, title: 'Warm Up', grid: '4×4–5×5', range: [1, 10] },
  { id: 2, title: 'Flow State', grid: '5×5', range: [11, 20] },
  { id: 3, title: 'Tactician', grid: '6×6', range: [21, 30] },
  { id: 4, title: 'Architect', grid: '6×6–7×7', range: [31, 40] },
  { id: 5, title: 'Grandmaster', grid: '7×7', range: [41, 50] },
  { id: 6, title: 'Strategist', grid: '8×8', range: [51, 60] },
  { id: 7, title: 'Pathfinder', grid: '8×8', range: [61, 70] },
  { id: 8, title: 'Mastermind', grid: '8×8–9×9', range: [71, 80] },
  { id: 9, title: 'Expert', grid: '9×9', range: [81, 90] },
  { id: 10, title: 'Legend', grid: '9×9', range: [91, 100] },
  { id: 11, title: 'Trailblazer', grid: '10×10', range: [101, 110] },
  { id: 12, title: 'Navigator', grid: '10×10', range: [111, 120] },
  { id: 13, title: 'Challenger', grid: '10×10', range: [121, 130] },
  { id: 14, title: 'Precision', grid: '10×10', range: [131, 140] },
  { id: 15, title: 'Momentum', grid: '10×10', range: [141, 150] },
  { id: 16, title: 'Voyager', grid: '10×10', range: [151, 160] },
  { id: 17, title: 'Cipher', grid: '10×10', range: [161, 170] },
  { id: 18, title: 'Pioneer', grid: '10×10', range: [171, 180] },
  { id: 19, title: 'Vanguard', grid: '10×10', range: [181, 190] },
  { id: 20, title: 'Elite', grid: '10×10', range: [191, 200] },
  { id: 21, title: 'Prodigy', grid: '10×10', range: [201, 210] },
  { id: 22, title: 'Conqueror', grid: '10×10', range: [211, 220] },
  { id: 23, title: 'Virtuoso', grid: '10×10', range: [221, 230] },
  { id: 24, title: 'Overdrive', grid: '10×10', range: [231, 240] },
  { id: 25, title: 'Immortal', grid: '10×10', range: [241, 250] },
  { id: 26, title: 'Apex', grid: '10×10', range: [251, 260] },
  { id: 27, title: 'Supreme', grid: '10×10', range: [261, 270] },
  { id: 28, title: 'Mythic', grid: '10×10', range: [271, 280] },
  { id: 29, title: 'Champion', grid: '10×10', range: [281, 290] },
  { id: 30, title: 'Ultimate', grid: '10×10', range: [291, 300] },
];


export default function LevelsScreen() {
  const router = useRouter();
  const totalLevels = 300;

  const [completedLevels, setCompletedLevels] = useState<number[]>([]);
  const [selectedChapter, setSelectedChapter] = useState<number | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const currentPulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(currentPulseAnim, {
          toValue: 1.06,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(currentPulseAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [currentPulseAnim]);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();

      const loadProgress = async () => {
        try {
          const savedLevels = await AsyncStorage.getItem(
            'zip_completed_levels'
          );

          if (active && savedLevels !== null) {
            const parsedLevels = JSON.parse(savedLevels);

            if (Array.isArray(parsedLevels)) {
              setCompletedLevels(
                parsedLevels.filter(
                  (item) =>
                    Number.isInteger(item) &&
                    item >= 1 &&
                    item <= totalLevels
                )
              );
            }
          } else if (active) {
            setCompletedLevels([]);
          }
        } catch (error) {
          console.log('Error loading level progress:', error);
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

      loadProgress();

      return () => {
        active = false;
      };
    }, [fadeAnim])
  );

  const completedCount = completedLevels.length;

  const unlockedLevel = Math.min(
    totalLevels,
    Math.max(1, ...completedLevels.map((level) => level + 1))
  );

  const progressPercentage = (completedCount / totalLevels) * 100;

  const visibleChapters =
    selectedChapter === 'ALL'
      ? CHAPTERS
      : CHAPTERS.filter((ch) => ch.id === selectedChapter);

  const openLevel = (level: number) => {
    router.push({
      pathname: '/game',
      params: { level: String(level) },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <Animated.View style={[styles.mainWrapper, { opacity: fadeAnim }]}>
        {/* TOP NAVIGATION */}
        <View style={styles.header}>
          <Pressable
            hitSlop={8}
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="chevron-back" size={20} color={PALETTE.ink} />
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>LEVELS</Text>
          </View>

          <View style={styles.masteryPill}>
            <Ionicons name="trophy" size={13} color={PALETTE.orange} />
            <Text style={styles.masteryText}>
              {Math.round(progressPercentage)}%
            </Text>
          </View>
        </View>

        {/* CHAPTER FILTER BAR */}
        <View style={styles.filterContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}
          >
            <Pressable
              onPress={() => setSelectedChapter('ALL')}
              style={[
                styles.filterChip,
                selectedChapter === 'ALL' && styles.filterChipActive,
              ]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedChapter === 'ALL' && styles.filterChipTextActive,
                ]}
              >
                All ({completedCount}/{totalLevels})
              </Text>
            </Pressable>

            {CHAPTERS.map((ch) => {
              const isSelected = selectedChapter === ch.id;
              const isUnlocked = ch.range[0] <= unlockedLevel;
              return (
                <Pressable
                  key={ch.id}
                  onPress={() => setSelectedChapter(ch.id)}
                  style={[
                    styles.filterChip,
                    isSelected && styles.filterChipActive,
                  ]}
                >
                  {!isUnlocked && (
                    <Ionicons
                      name="lock-closed"
                      size={11}
                      color={isSelected ? '#FFFFFF' : PALETTE.subtle}
                    />
                  )}
                  <Text
                    style={[
                      styles.filterChipText,
                      isSelected && styles.filterChipTextActive,
                    ]}
                  >
                    {String(ch.id).padStart(2, '0')} · {ch.title}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* CHAPTER CARDS & LEVEL GRIDS */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {visibleChapters.map((chapter) => {
            const [start, end] = chapter.range;
            const chapterLevels = Array.from(
              { length: end - start + 1 },
              (_, i) => start + i
            );
            const chapterDone = chapterLevels.filter((lvl) =>
              completedLevels.includes(lvl)
            ).length;
            const chapterPercent = (chapterDone / 10) * 100;
            const isChapterLocked = start > unlockedLevel;

            return (
              <View
                key={chapter.id}
                style={[
                  styles.chapterCard,
                  isChapterLocked && styles.chapterCardLocked,
                ]}
              >
                {/* Chapter Card Header */}
                <View style={styles.chapterHeader}>
                  <View style={styles.chapterLeft}>
                    <View
                      style={[
                        styles.chapterBadge,
                        isChapterLocked && styles.chapterBadgeLocked,
                      ]}
                    >
                      <Text
                        style={[
                          styles.chapterBadgeText,
                          isChapterLocked && { color: PALETTE.subtle },
                        ]}
                      >
                        {String(chapter.id).padStart(2, '0')}
                      </Text>
                    </View>

                    <View>
                      <Text
                        style={[
                          styles.chapterTitle,
                          isChapterLocked && { color: PALETTE.muted },
                        ]}
                      >
                        {chapter.title}
                      </Text>
                      <Text style={styles.chapterMeta}>
                        {chapter.grid} Grid · Levels {start}–{end}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.chapterRight}>
                    <Text style={styles.chapterRatio}>
                      {chapterDone}
                      <Text style={styles.chapterRatioTotal}>/10</Text>
                    </Text>
                    <View style={styles.miniTrack}>
                      <View
                        style={[
                          styles.miniFill,
                          { width: `${chapterPercent}%` },
                        ]}
                      />
                    </View>
                  </View>
                </View>

                {/* 5x2 Level Matrix */}
                <View style={styles.levelGrid}>
                  {chapterLevels.map((level) => {
                    const unlocked = level <= unlockedLevel;
                    const completed = completedLevels.includes(level);
                    const isCurrent = level === unlockedLevel && !completed;

                    const tileContent = (
                      <Pressable
                        disabled={!unlocked || loading}
                        onPress={() => openLevel(level)}
                        style={({ pressed }) => [
                          styles.levelTile,
                          completed && styles.tileCompleted,
                          isCurrent && styles.tileCurrent,
                          unlocked &&
                            !completed &&
                            !isCurrent &&
                            styles.tileUnlocked,
                          !unlocked && styles.tileLocked,
                          pressed && unlocked && styles.tilePressed,
                        ]}
                      >
                        {isCurrent && <View style={styles.tileSheen} />}

                        {unlocked ? (
                          <>
                            <Text
                              style={[
                                styles.levelNumber,
                                (completed || isCurrent) &&
                                  styles.levelNumberLight,
                              ]}
                            >
                              {level}
                            </Text>

                            {completed && (
                              <View style={styles.completedPip}>
                                <Ionicons
                                  name="checkmark"
                                  size={9}
                                  color={PALETTE.blue}
                                />
                              </View>
                            )}

                            {isCurrent && <View style={styles.currentDot} />}
                          </>
                        ) : (
                          <View style={styles.lockedInner}>
                            <Ionicons
                              name="lock-closed"
                              size={12}
                              color={PALETTE.subtle}
                            />
                            <Text style={styles.lockedNumber}>{level}</Text>
                          </View>
                        )}
                      </Pressable>
                    );

                    if (isCurrent) {
                      return (
                        <Animated.View
                          key={level}
                          style={[
                            styles.tileWrapper,
                            { transform: [{ scale: currentPulseAnim }] },
                          ]}
                        >
                          {tileContent}
                        </Animated.View>
                      );
                    }

                    return (
                      <View key={level} style={styles.tileWrapper}>
                        {tileContent}
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </ScrollView>

        {/* FLOATING RESUME DOCK */}
        <View style={styles.bottomDock}>
          <Pressable
            disabled={loading}
            onPress={() => openLevel(unlockedLevel)}
            style={({ pressed }) => [
              styles.resumeBtn,
              pressed && styles.resumeBtnPressed,
            ]}
          >
            <View style={styles.resumeSheen} />

            <View style={styles.resumeLeft}>
              <View style={styles.resumePlayBadge}>
                <Ionicons name="play" size={16} color={PALETTE.orangeDeep} />
              </View>
              <View>
                <Text style={styles.resumeTitle}>
                  PLAY LEVEL {unlockedLevel}
                </Text>
                <Text style={styles.resumeSub}>
                  {completedCount} of {totalLevels} solved
                </Text>
              </View>
            </View>

            <View style={styles.resumeArrow}>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </View>
          </Pressable>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PALETTE.bg,
  },

  mainWrapper: {
    flex: 1,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },

  pressed: {
    opacity: 0.65,
    transform: [{ scale: 0.95 }],
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: PALETTE.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: PALETTE.border,
  },

  headerCenter: {
    alignItems: 'center',
  },

  headerTitle: {
    color: PALETTE.ink,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 2.4,
  },

  masteryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: PALETTE.orangeTint,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },

  masteryText: {
    color: PALETTE.orangeDeep,
    fontSize: 12,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },

  // Chapter Filter Chips
  filterContainer: {
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.border,
  },

  filterScroll: {
    paddingHorizontal: 20,
    gap: 8,
  },

  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },

  filterChipActive: {
    backgroundColor: PALETTE.ink,
    borderColor: PALETTE.ink,
  },

  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: PALETTE.muted,
  },

  filterChipTextActive: {
    color: '#FFFFFF',
  },

  // Scroll & Chapter Cards
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
    gap: 16,
  },

  chapterCard: {
    backgroundColor: PALETTE.surface,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: PALETTE.border,
    shadowColor: PALETTE.ink,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.04,
    shadowRadius: 16,
    elevation: 3,
    gap: 16,
  },

  chapterCardLocked: {
    backgroundColor: '#FAFBFD',
    shadowOpacity: 0,
    elevation: 0,
  },

  chapterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  chapterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  chapterBadge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: PALETTE.orangeTint,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FED7AA',
  },

  chapterBadgeLocked: {
    backgroundColor: PALETTE.lockedBg,
    borderColor: PALETTE.border,
  },

  chapterBadgeText: {
    fontSize: 12,
    fontWeight: '900',
    color: PALETTE.orangeDeep,
    letterSpacing: 0.5,
  },

  chapterTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: PALETTE.ink,
  },

  chapterMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: PALETTE.subtle,
    marginTop: 1,
  },

  chapterRight: {
    alignItems: 'flex-end',
    gap: 5,
  },

  chapterRatio: {
    fontSize: 13,
    fontWeight: '900',
    color: PALETTE.ink,
    fontVariant: ['tabular-nums'],
  },

  chapterRatioTotal: {
    color: PALETTE.subtle,
    fontWeight: '700',
  },

  miniTrack: {
    width: 44,
    height: 4,
    backgroundColor: '#F1F5F9',
    borderRadius: 2,
    overflow: 'hidden',
  },

  miniFill: {
    height: '100%',
    backgroundColor: PALETTE.blue,
    borderRadius: 2,
  },

  // Grid & Tiles
  levelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },

  tileWrapper: {
    width: '18.2%',
    aspectRatio: 1,
  },

  levelTile: {
    flex: 1,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    overflow: 'hidden',
    position: 'relative',
  },

  tileSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '46%',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },

  tileCurrent: {
    backgroundColor: PALETTE.orange,
    borderColor: '#FB923C',
    shadowColor: PALETTE.orangeDeep,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },

  tileCompleted: {
    backgroundColor: PALETTE.blue,
    borderColor: PALETTE.blue,
  },

  tileUnlocked: {
    backgroundColor: PALETTE.surface,
    borderColor: PALETTE.border,
  },

  tileLocked: {
    backgroundColor: PALETTE.lockedBg,
    borderColor: '#E2E8F0',
  },

  tilePressed: {
    opacity: 0.85,
    transform: [{ scale: 0.93 }],
  },

  levelNumber: {
    color: PALETTE.ink,
    fontSize: 16,
    fontWeight: '900',
  },

  levelNumberLight: {
    color: '#FFFFFF',
  },

  completedPip: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  currentDot: {
    position: 'absolute',
    bottom: 5,
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
    backgroundColor: '#FFFFFF',
  },

  lockedInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },

  lockedNumber: {
    color: PALETTE.subtle,
    fontSize: 10,
    fontWeight: '700',
  },

  // Bottom Dock
  bottomDock: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 18,
    backgroundColor: PALETTE.bg,
    borderTopWidth: 1,
    borderTopColor: PALETTE.border,
  },

  resumeBtn: {
    height: 60,
    borderRadius: 30,
    backgroundColor: PALETTE.orange,
    paddingLeft: 10,
    paddingRight: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#FB923C',
    shadowColor: PALETTE.orangeDeep,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.32,
    shadowRadius: 16,
    elevation: 7,
  },

  resumeSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '46%',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },

  resumeBtnPressed: {
    backgroundColor: PALETTE.orangeDeep,
    transform: [{ scale: 0.985 }],
  },

  resumeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  resumePlayBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
  },

  resumeTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1,
  },

  resumeSub: {
    color: 'rgba(255, 255, 255, 0.88)',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },

  resumeArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
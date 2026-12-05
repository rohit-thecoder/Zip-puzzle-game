import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Easing,
  useWindowDimensions,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

// 16-tile complete Hamiltonian path covering every single cell (0 to 15)
const PREVIEW_PATH = [0, 4, 8, 12, 13, 9, 5, 1, 2, 6, 10, 14, 15, 11, 7, 3];

// Sequential waypoints placed along the full-grid path
const PREVIEW_NODES: Record<number, number> = {
  0: 1,   // Start (Top-Left)
  13: 2,  // Bottom row turn
  10: 3,  // Mid-right turn
  3: 4,   // Finish (Top-Right, 16th cell)
};


const PALETTE = {
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  ink: '#0F172A',
  muted: '#64748B',
  border: '#E2E8F0',
  blue: '#0A66C2',
  blueTint: '#EFF6FF',
  blueBorder: '#BFDBFE',
  orange: '#F97316',
  orangeDeep: '#EA580C',
  orangeTint: '#FFF7ED',
  success: '#10B981',
};

export default function HomeScreen() {
  const router = useRouter();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const totalLevels = 300;
  const [completedLevels, setCompletedLevels] = useState<number[]>([]);
  const [logoError, setLogoError] = useState(false);

  const completedCount = completedLevels.length;
  const nextLevel = Math.min(
    totalLevels,
    Math.max(1, ...completedLevels.map((level) => level + 1))
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadProgress = async () => {
        try {
          const savedLevels = await AsyncStorage.getItem(
            'zip_completed_levels'
          );

          if (savedLevels !== null) {
            const parsedLevels = JSON.parse(savedLevels);

            if (Array.isArray(parsedLevels) && active) {
              const validLevels = parsedLevels.filter(
                (level) =>
                  Number.isInteger(level) &&
                  level >= 1 &&
                  level <= totalLevels
              );

              setCompletedLevels([...new Set(validLevels)]);
            }
          } else if (active) {
            setCompletedLevels([]);
          }
        } catch (error) {
          console.log('Error loading home progress:', error);
        }
      };

      loadProgress();

      return () => {
        active = false;
      };
    }, [])
  );

  const [step, setStep] = useState(1);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const ctaPulseAnim = useRef(new Animated.Value(1)).current;
  const entranceAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(entranceAnim, {
      toValue: 1,
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const headLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.16,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const ctaLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(ctaPulseAnim, {
          toValue: 1.022,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(ctaPulseAnim, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    headLoop.start();
    ctaLoop.start();

    // Pause briefly at step 16 (full grid) so user sees the completed board before resetting
    let holdTicks = 0;
    const pathTimer = setInterval(() => {
      setStep((prev) => {
        if (prev >= PREVIEW_PATH.length) {
          if (holdTicks < 3) {
            holdTicks += 1;
            return prev;
          }
          holdTicks = 0;
          return 1;
        }
        return prev + 1;
      });
    }, 240);

    return () => {
      headLoop.stop();
      ctaLoop.stop();
      clearInterval(pathTimer);
    };
  }, [ctaPulseAnim, entranceAnim, pulseAnim]);

  const activePath = PREVIEW_PATH.slice(0, step);
  const isBoardComplete = activePath.length === PREVIEW_PATH.length;

  // Pixel-locked responsive board dimensions
  const gridPadding = 8;
  const gap = 6;
  const maxBoardOuter = Math.floor(
    Math.min(screenWidth - 96, screenHeight * 0.29, 244)
  );
  const cellSize = Math.floor((maxBoardOuter - gridPadding * 2 - gap * 3) / 4);
  const boardOuterSize = cellSize * 4 + gap * 3 + gridPadding * 2;
  const stride = cellSize + gap;
  const ribbonWidth = Math.round(cellSize * 0.52);
  const nodeSize = Math.round(cellSize * 0.66);

  const getCenter = (idx: number) => {
    const r = Math.floor(idx / 4);
    const c = idx % 4;
    return {
      x: gridPadding + c * stride + cellSize / 2,
      y: gridPadding + r * stride + cellSize / 2,
    };
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <Animated.View
        style={[
          styles.mainWrapper,
          {
            opacity: entranceAnim,
            transform: [
              {
                translateY: entranceAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [12, 0],
                }),
              },
            ],
          },
        ]}
      >
        {/* TOP BAR */}
        <View style={styles.header}>
          <View style={styles.brandLockup}>
              <View style={styles.brandMarkFallback}>
                <View style={styles.brandMarkLine} />
                <View style={styles.brandMarkDot} />
              </View>

            <Text style={styles.brandTitle}>
              ZIP<Text style={styles.brandAccent}> PUZZLE</Text>
            </Text>
          </View>

          <Pressable
            hitSlop={8}
            style={({ pressed }) => [
              styles.settingsBtn,
              pressed && styles.pressed,
            ]}
            onPress={() => router.push('/settings')}
          >
            <Ionicons name="settings-outline" size={20} color={PALETTE.ink} />
          </Pressable>
        </View>

        {/* CENTER SHOWCASE */}
        <View style={styles.heroStage}>
          <View
            style={[
              styles.boardSurface,
              isBoardComplete && styles.boardSurfaceComplete,
            ]}
          >
            <View
              style={[
                styles.gridContainer,
                {
                  width: boardOuterSize,
                  height: boardOuterSize,
                  padding: gridPadding,
                },
              ]}
            >
              {/* Base Tiles (4x4 = 16 cells) */}
              <View style={{ gap }}>
                {[0, 1, 2, 3].map((row) => (
                  <View key={row} style={{ flexDirection: 'row', gap }}>
                    {[0, 1, 2, 3].map((col) => {
                      const idx = row * 4 + col;
                      const isVisited = activePath.includes(idx);
                      return (
                        <View
                          key={col}
                          style={[
                            styles.tile,
                            { width: cellSize, height: cellSize },
                            isVisited && styles.tileVisited,
                          ]}
                        />
                      );
                    })}
                  </View>
                ))}
              </View>

              {/* Continuous Ribbon */}
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                {activePath.map((idx, i) => {
                  const c = getCenter(idx);
                  const isHead = i === activePath.length - 1;
                  return (
                    <Animated.View
                      key={`cap-${idx}`}
                      style={[
                        {
                          position: 'absolute',
                          width: ribbonWidth,
                          height: ribbonWidth,
                          borderRadius: ribbonWidth / 2,
                          backgroundColor: isBoardComplete
                            ? PALETTE.orange
                            : PALETTE.blue,
                          left: c.x - ribbonWidth / 2,
                          top: c.y - ribbonWidth / 2,
                        },
                        isHead && [
                          styles.ribbonHead,
                          { transform: [{ scale: pulseAnim }] },
                        ],
                      ]}
                    />
                  );
                })}

                {activePath.slice(1).map((idx, i) => {
                  const start = getCenter(activePath[i]);
                  const end = getCenter(idx);
                  const dx = end.x - start.x;
                  const dy = end.y - start.y;
                  const len = Math.sqrt(dx * dx + dy * dy);
                  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
                  return (
                    <View
                      key={`seg-${idx}`}
                      style={{
                        position: 'absolute',
                        width: len,
                        height: ribbonWidth,
                        backgroundColor: isBoardComplete
                          ? PALETTE.orange
                          : PALETTE.blue,
                        left: (start.x + end.x) / 2 - len / 2,
                        top: (start.y + end.y) / 2 - ribbonWidth / 2,
                        transform: [{ rotate: `${angle}deg` }],
                      }}
                    />
                  );
                })}

                {/* Waypoint Nodes */}
                {Object.entries(PREVIEW_NODES).map(([cellIdx, num]) => {
                  const numericIdx = Number(cellIdx);
                  const c = getCenter(numericIdx);
                  const isReached = activePath.includes(numericIdx);
                  const isFinishNode = num === 4;

                  return (
                    <View
                      key={`node-${cellIdx}`}
                      style={[
                        styles.waypoint,
                        {
                          width: nodeSize,
                          height: nodeSize,
                          borderRadius: nodeSize / 2,
                          left: c.x - nodeSize / 2,
                          top: c.y - nodeSize / 2,
                        },
                        isReached
                          ? isFinishNode
                            ? styles.waypointFinishActive
                            : styles.waypointActive
                          : isFinishNode
                            ? styles.waypointFinishIdle
                            : styles.waypointIdle,
                      ]}
                    >
                      <Text
                        style={[
                          styles.waypointText,
                          !isReached &&
                            (isFinishNode
                              ? styles.waypointFinishTextIdle
                              : styles.waypointTextIdle),
                        ]}
                      >
                        {num}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>

          <View style={styles.titleBlock}>
            <View style={styles.gridPill}>
              <View
                style={[
                  styles.gridPillDot,
                  isBoardComplete && styles.gridPillDotComplete,
                ]}
              />
              <Text style={styles.gridPillText}>
                {activePath.length}/16 TILES FILLED
              </Text>
            </View>
            <Text style={styles.heroTitle}>Connect the path.</Text>
            <Text style={styles.heroSub}>Fill every grid to win.</Text>
          </View>
        </View>

        {/* BOTTOM DOCK WITH HERO ORANGE PLAY CTA */}
        <View style={styles.dock}>
          <View style={styles.progressRow}>
            <Text style={styles.progressLabel}>PROGRESS</Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.max(
                      (completedCount / totalLevels) * 100,
                      5
                    )}%`,
                  },
                ]}
              />
            </View>
            <Text style={styles.progressFraction}>
              {completedCount}/{totalLevels}
            </Text>
          </View>

          <Animated.View style={{ transform: [{ scale: ctaPulseAnim }] }}>
            <Pressable
              style={({ pressed }) => [
                styles.primaryCta,
                pressed && styles.ctaPressed,
              ]}
              onPress={() => router.push('/levels')}
            >
              <View style={styles.ctaSheen} />

              <View style={styles.ctaLeft}>
                <View style={styles.ctaPlayBadge}>
                  <Ionicons name="play" size={18} color={PALETTE.orangeDeep} />
                </View>

                <View>
                  <Text style={styles.ctaTitle}>PLAY NOW</Text>
                  <Text style={styles.ctaMeta}>Level {nextLevel} Ready</Text>
                </View>
              </View>

              <View style={styles.ctaArrowPill}>
                <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
              </View>
            </Pressable>
          </Animated.View>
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
    maxWidth: 420,
    alignSelf: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
  },

  pressed: {
    opacity: 0.65,
    transform: [{ scale: 0.95 }],
  },

  // Header & Brand Logo
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  brandLogoWrapper: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: PALETTE.border,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: PALETTE.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },

  brandLogo: {
    width: '100%',
    height: '100%',
  },

  brandMarkFallback: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: PALETTE.blue,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },

  brandMarkLine: {
    width: 9,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
    marginRight: -1,
  },

  brandMarkDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: PALETTE.orange,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },

  brandTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: PALETTE.ink,
    letterSpacing: 1.8,
  },

  brandAccent: {
    color: PALETTE.orange,
  },

  settingsBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: PALETTE.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: PALETTE.border,
  },

  // Hero Stage
  heroStage: {
    alignItems: 'center',
  },

  boardSurface: {
    backgroundColor: PALETTE.surface,
    padding: 16,
    borderRadius: 32,
    borderWidth: 1.5,
    borderColor: PALETTE.border,
    shadowColor: PALETTE.ink,
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.06,
    shadowRadius: 26,
    elevation: 8,
  },

  boardSurfaceComplete: {
    borderColor: '#FDBA74',
    shadowColor: PALETTE.orange,
    shadowOpacity: 0.14,
  },

  gridContainer: {
    backgroundColor: '#E2E8F0',
    borderRadius: 20,
    position: 'relative',
  },

  tile: {
    backgroundColor: PALETTE.surface,
    borderRadius: 11,
  },

  tileVisited: {
    backgroundColor: PALETTE.blueTint,
  },

  ribbonHead: {
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
  },

  waypoint: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },

  waypointActive: {
    backgroundColor: PALETTE.ink,
    borderColor: '#FFFFFF',
  },

  waypointIdle: {
    backgroundColor: PALETTE.surface,
    borderColor: PALETTE.ink,
  },

  waypointFinishActive: {
    backgroundColor: PALETTE.orange,
    borderColor: '#FFFFFF',
  },

  waypointFinishIdle: {
    backgroundColor: PALETTE.orangeTint,
    borderColor: PALETTE.orange,
  },

  waypointText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },

  waypointTextIdle: {
    color: PALETTE.ink,
  },

  waypointFinishTextIdle: {
    color: PALETTE.orangeDeep,
  },

  titleBlock: {
    alignItems: 'center',
    marginTop: 20,
    gap: 5,
  },

  gridPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 4,
  },

  gridPillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: PALETTE.blue,
  },

  gridPillDotComplete: {
    backgroundColor: PALETTE.orange,
  },

  gridPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: PALETTE.muted,
    letterSpacing: 1,
    fontVariant: ['tabular-nums'],
  },

  heroTitle: {
    fontSize: 25,
    fontWeight: '900',
    color: PALETTE.ink,
    letterSpacing: -0.5,
  },

  heroSub: {
    fontSize: 15,
    fontWeight: '600',
    color: PALETTE.muted,
  },

  // Bottom Dock & Orange Play CTA
  dock: {
    gap: 16,
  },

  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 4,
  },

  progressLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 1.4,
  },

  progressBar: {
    flex: 1,
    height: 5,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: PALETTE.orange,
    borderRadius: 3,
  },

  progressFraction: {
    fontSize: 12,
    fontWeight: '800',
    color: '#475569',
    fontVariant: ['tabular-nums'],
  },

  primaryCta: {
    height: 68,
    borderRadius: 34,
    backgroundColor: PALETTE.orange,
    paddingLeft: 12,
    paddingRight: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#FB923C',
    shadowColor: PALETTE.orangeDeep,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.36,
    shadowRadius: 20,
    elevation: 9,
  },

  ctaSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '46%',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },

  ctaPressed: {
    backgroundColor: PALETTE.orangeDeep,
    transform: [{ scale: 0.98 }],
  },

  ctaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },

  ctaPlayBadge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },

  ctaTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1.2,
  },

  ctaMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.88)',
    marginTop: 1,
  },

  ctaArrowPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
import React, { useRef, useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  PanResponder,
  Animated,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';

import { addCellToPath as processPathMove } from '@/game/gameEngine';
import { getLevelConfig, MAX_LEVELS } from '@/game/gameLevels';
import { createInterstitialAd } from '@/game/admob';
// -------------------- DESIGN TOKENS --------------------

const PALETTE = {
  bg: '#F6F8FB',
  surface: '#FFFFFF',
  boardBg: '#E2E8F0',
  ink: '#0F172A',
  muted: '#64748B',
  subtle: '#94A3B8',
  border: '#E2E8F0',
  borderDeep: '#CBD5E1',
  blue: '#0A66C2',
  blueTint: '#EFF6FF',
  orange: '#F97316',
  orangeLip: '#EA580C',
  orangeDeep: '#C2410C',
  orangeTint: '#FFF7ED',
};

const CELL_GAP = 6;
const BOARD_PADDING = 10;

// -------------------- FORMAT TIME --------------------

const formatTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(
    remainingSeconds
  ).padStart(2, '0')}`;
};

// -------------------- GAME SCREEN --------------------

export default function GameScreen() {
  const router = useRouter();
  const { level } = useLocalSearchParams<{ level?: string }>();

  const levelNumber = Math.min(
    MAX_LEVELS,
    Math.max(1, Number(level ?? '1') || 1)
  );

  const LEVEL_CONFIG = getLevelConfig(levelNumber);

  const GRID_SIZE = LEVEL_CONFIG.gridSize;
  const NUMBERS = LEVEL_CONFIG.numbers;
  const BLOCKED_CELLS = LEVEL_CONFIG.blockedCells;

  const TOTAL_CELLS = GRID_SIZE * GRID_SIZE - BLOCKED_CELLS.length;
  const maxCheckpoint = Math.max(...Object.values(NUMBERS));

  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  // Exact integer geometry so cells, ribbon, nodes, and touch coordinates never drift
  const availableBoardSpace = Math.floor(
    Math.min(screenWidth - 40, screenHeight * 0.44, 380)
  );
  const cellSize = Math.floor(
    (availableBoardSpace - BOARD_PADDING * 2 - CELL_GAP * (GRID_SIZE - 1)) /
      GRID_SIZE
  );
  const innerBoardSize = cellSize * GRID_SIZE + CELL_GAP * (GRID_SIZE - 1);
  const boardSize = innerBoardSize + BOARD_PADDING * 2;
  const stride = cellSize + CELL_GAP;

  const ribbonThickness = Math.max(14, Math.round(cellSize * 0.52));
  const nodeBadgeSize = Math.max(22, Math.round(cellSize * 0.64));
  const nodeFontSize = Math.max(12, Math.round(cellSize * 0.34));

  // -------------------- STATES --------------------

  const [path, setPath] = useState<number[]>([]);
  const [completed, setCompleted] = useState(false);
  const [isNewRecord, setIsNewRecord] = useState(false);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [bestTime, setBestTime] = useState<number | null>(null);

  const [interstitialLoaded, setInterstitialLoaded] = useState(false);
  const interstitialLoadedRef = useRef(false);
  const pendingCompletionRef = useRef(false);

  // Remove the old interstitialAdUnitId code,
  // production ID check, and useMemo creation.

  const interstitial = useMemo(
    () => createInterstitialAd(),
    []
  );

  // -------------------- REFS & ANIMATIONS --------------------

  const pathRef = useRef<number[]>([]);
  const completedRef = useRef(false);
  const startTimeRef = useRef(0);
  const modalScaleAnim = useRef(new Animated.Value(0.9)).current;
  const modalOpacityAnim = useRef(new Animated.Value(0)).current;

  const bestTimeKey = `zip_best_time_${levelNumber}`;

  const updatePath = (newPath: number[]) => {
    pathRef.current = newPath;
    setPath(newPath);
  };

  useEffect(() => {
    updatePath([]);
    completedRef.current = false;

    setCompleted(false);
    setIsNewRecord(false);
    setElapsedSeconds(0);
    setTimerRunning(false);

    startTimeRef.current = 0;
  }, [level]);

  useEffect(() => {
    if (completed) {
      modalScaleAnim.setValue(0.92);
      modalOpacityAnim.setValue(0);
      Animated.parallel([
        Animated.timing(modalOpacityAnim, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.spring(modalScaleAnim, {
          toValue: 1,
          friction: 7,
          tension: 70,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [completed, modalOpacityAnim, modalScaleAnim]);

  useEffect(() => {
    let active = true;
    setBestTime(null);

    const loadBestTime = async () => {
      try {
        const savedTime = await AsyncStorage.getItem(bestTimeKey);

        if (active && savedTime !== null) {
          const parsedTime = Number(savedTime);
          if (Number.isFinite(parsedTime)) {
            setBestTime(parsedTime);
          }
        }
      } catch (error) {
        console.log('Error loading best time:', error);
      }
    };

    loadBestTime();

    return () => {
      active = false;
    };
  }, [bestTimeKey]);

  useEffect(() => {
    if (!timerRunning) return;

    const interval = setInterval(() => {
      const currentSeconds = Math.floor(
        (Date.now() - startTimeRef.current) / 1000
      );
      setElapsedSeconds(currentSeconds);
    }, 250);

    return () => clearInterval(interval);
  }, [timerRunning]);



 useEffect(() => {
  const unsubscribeLoaded = interstitial.addAdEventListener(
    'loaded',
    () => {
      console.log('Interstitial ad loaded');

      interstitialLoadedRef.current = true;
      setInterstitialLoaded(true);
    }
  );

  const unsubscribeClosed = interstitial.addAdEventListener(
    'closed',
    () => {
      console.log('Interstitial ad closed');

      interstitialLoadedRef.current = false;
      setInterstitialLoaded(false);

      if (pendingCompletionRef.current) {
        pendingCompletionRef.current = false;
        setCompleted(true);
      }

      // Load another ad for the next level.
      interstitial.load();
    }
  );

  const unsubscribeError = interstitial.addAdEventListener(
    'error',
    (error) => {
      console.warn('Interstitial ad error:', error);

      interstitialLoadedRef.current = false;
      setInterstitialLoaded(false);

      // Never block level completion because of an ad error.
      if (pendingCompletionRef.current) {
        pendingCompletionRef.current = false;
        setCompleted(true);
      }
    }
  );

  // Attach listeners before requesting the first ad.
  interstitial.load();

  return () => {
    unsubscribeLoaded();
    unsubscribeClosed();
    unsubscribeError();

    interstitialLoadedRef.current = false;
  };
}, [interstitial]);

  const saveBestTime = async (timeSeconds: number) => {
  try {
    const savedTime = await AsyncStorage.getItem(bestTimeKey);
    const previousBest = savedTime !== null ? Number(savedTime) : null;

    if (
      previousBest === null ||
      !Number.isFinite(previousBest) ||
      timeSeconds < previousBest
    ) {
      await AsyncStorage.setItem(bestTimeKey, String(timeSeconds));
      setBestTime(timeSeconds);
      setIsNewRecord(true);
    }
  } catch (error) {
    console.log('Error saving best time:', error);
  }
};
  const saveCompletedLevel = async () => {
    try {
      const savedLevels = await AsyncStorage.getItem('zip_completed_levels');
      const completedList: number[] = savedLevels
        ? JSON.parse(savedLevels)
        : [];

      if (!completedList.includes(levelNumber)) {
        completedList.push(levelNumber);
        await AsyncStorage.setItem(
          'zip_completed_levels',
          JSON.stringify(completedList)
        );
      }
    } catch (error) {
      console.log('Error saving completed level:', error);
    }
  };

  const resetGame = () => {
    updatePath([]);
    completedRef.current = false;
    setCompleted(false);
    setIsNewRecord(false);

    startTimeRef.current = 0;
    setElapsedSeconds(0);
    setTimerRunning(false);
  };

  const undoLastStep = () => {
    if (completedRef.current || pathRef.current.length === 0) return;
    const nextPath = pathRef.current.slice(0, -1);
    updatePath(nextPath);
    if (nextPath.length === 0) {
      startTimeRef.current = 0;
      setElapsedSeconds(0);
      setTimerRunning(false);
    }
  };

  const handleNextLevel = () => {
    if (levelNumber < MAX_LEVELS) {
      router.replace({
        pathname: '/game',
        params: {
          level: String(levelNumber + 1),
        },
      });
    } else {
      router.replace('/levels');
    }
  };

  // -------------------- PIXEL-EXACT COORDINATE HELPERS --------------------

  const getCellTopLeft = (index: number) => {
    const row = Math.floor(index / GRID_SIZE);
    const col = index % GRID_SIZE;
    return {
      x: BOARD_PADDING + col * stride,
      y: BOARD_PADDING + row * stride,
    };
  };

  const getCellCenter = (index: number) => {
    const topLeft = getCellTopLeft(index);
    return {
      x: topLeft.x + cellSize / 2,
      y: topLeft.y + cellSize / 2,
    };
  };

  const getCellFromPosition = (x: number, y: number): number | null => {
    const adjustedX = x - BOARD_PADDING;
    const adjustedY = y - BOARD_PADDING;

    if (
      adjustedX < 0 ||
      adjustedY < 0 ||
      adjustedX >= innerBoardSize ||
      adjustedY >= innerBoardSize
    ) {
      return null;
    }

    const col = Math.floor(adjustedX / stride);
    const row = Math.floor(adjustedY / stride);

    if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) {
      return null;
    }

    if (adjustedX % stride > cellSize || adjustedY % stride > cellSize) {
      return null;
    }

    return row * GRID_SIZE + col;
  };

  // -------------------- PROCESS MOVEMENT --------------------

  const addCellToPath = (cellIndex: number) => {
    if (completedRef.current) return;

    const previousPath = pathRef.current;
    const result = processPathMove(previousPath, cellIndex, LEVEL_CONFIG);
    if (!result.valid) return;

    // Give one haptic tick for every newly entered cell.
    // Checkpoint cells use a slightly stronger impact.
    if (result.path.length > previousPath.length) {
      const newlyEnteredCells = result.path.slice(previousPath.length);

      newlyEnteredCells.forEach((enteredCell) => {
        if (NUMBERS[enteredCell] !== undefined) {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        } else {
          void Haptics.selectionAsync();
        }
      });
    }

    const isFirstMove =
      pathRef.current.length === 0 && result.path.length === 1;

    if (isFirstMove) {
      startTimeRef.current = Date.now();
      setElapsedSeconds(0);
      setTimerRunning(true);
    }

    updatePath(result.path);

    
if (result.completed) {
  completedRef.current = true;

  const finalSeconds = Math.floor(
    (Date.now() - startTimeRef.current) / 1000
  );

  setElapsedSeconds(finalSeconds);
  setTimerRunning(false);

  saveBestTime(finalSeconds);
  saveCompletedLevel();

  // Show an ad after every 3rd completed level: 3, 6, 9, ...
  const shouldShowAd = levelNumber % 3 === 0;
  const adIsReady = interstitialLoadedRef.current;

  console.log('LEVEL COMPLETED:', levelNumber);
  console.log('SHOULD SHOW AD:', shouldShowAd);
  console.log('INTERSTITIAL LOADED:', adIsReady);

  if (shouldShowAd && adIsReady) {
    console.log('SHOWING INTERSTITIAL AD');

    pendingCompletionRef.current = true;
    interstitialLoadedRef.current = false;
    setInterstitialLoaded(false);

    interstitial.show().catch((error) => {
      console.warn('Interstitial show failed:', error);

      pendingCompletionRef.current = false;
      setCompleted(true);
    });
  } else {
    console.log('AD SKIPPED');
    setCompleted(true);
  }
  
}

  };

  const handleTouchRef = useRef((x: number, y: number) => {});
  handleTouchRef.current = (x: number, y: number) => {
    const cell = getCellFromPosition(x, y);
    if (cell !== null) {
      addCellToPath(cell);
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (event) => {
        const { locationX, locationY } = event.nativeEvent;
        handleTouchRef.current(locationX, locationY);
      },
      onPanResponderMove: (event) => {
        const { locationX, locationY } = event.nativeEvent;
        handleTouchRef.current(locationX, locationY);
      },
      onPanResponderRelease: () => {},
      onPanResponderTerminationRequest: () => false,
    })
  ).current;

  // -------------------- LINKEDIN ZIP RIBBON RENDERER --------------------

  const renderZipRibbon = () => {
    if (path.length === 0) return null;

    return (
      <>
        {path.map((cellIndex, idx) => {
          const center = getCellCenter(cellIndex);
          const isHead = idx === path.length - 1;

          return (
            <View
              key={`cap-${cellIndex}`}
              style={[
                styles.ribbonCap,
                {
                  width: ribbonThickness,
                  height: ribbonThickness,
                  borderRadius: ribbonThickness / 2,
                  left: center.x - ribbonThickness / 2,
                  top: center.y - ribbonThickness / 2,
                },
                isHead && styles.ribbonHead,
              ]}
            />
          );
        })}

        {path.slice(1).map((cell, index) => {
          const previousCell = path[index];
          const start = getCellCenter(previousCell);
          const end = getCellCenter(cell);

          const dx = end.x - start.x;
          const dy = end.y - start.y;
          const length = Math.sqrt(dx * dx + dy * dy);
          const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
          const centerX = (start.x + end.x) / 2;
          const centerY = (start.y + end.y) / 2;

          return (
            <View
              key={`line-${previousCell}-${cell}-${index}`}
              style={[
                styles.ribbonSegment,
                {
                  width: length,
                  height: ribbonThickness,
                  left: centerX - length / 2,
                  top: centerY - ribbonThickness / 2,
                  transform: [{ rotate: `${angle}deg` }],
                },
              ]}
            />
          );
        })}
      </>
    );
  };

  const visitedCount = path.length;
  const progressPercent = (visitedCount / TOTAL_CELLS) * 100;
  const totalBoardCells = Array.from(
    { length: GRID_SIZE * GRID_SIZE },
    (_, i) => i
  );

  // -------------------- UI --------------------

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <View style={styles.mainWrapper}>
        {/* TOP HEADER */}
        <View style={styles.header}>
          <Pressable
            hitSlop={8}
            style={({ pressed }) => [
              styles.headerBtn,
              pressed && styles.pressed,
            ]}
            onPress={() => router.back()}
          >
            <Ionicons name="chevron-back" size={20} color={PALETTE.ink} />
          </Pressable>

          <View style={styles.headerCenter}>
            <View style={styles.levelTag}>
              <Text style={styles.levelTagText}>
                {GRID_SIZE}×{GRID_SIZE} GRID
              </Text>
            </View>
            <Text style={styles.levelTitle}>LEVEL {levelNumber}</Text>
          </View>

          <Pressable
            hitSlop={8}
            style={({ pressed }) => [
              styles.headerBtn,
              styles.resetHeaderBtn,
              pressed && styles.pressed,
            ]}
            onPress={resetGame}
          >
            <Ionicons name="refresh" size={19} color={PALETTE.orangeLip} />
          </Pressable>
        </View>

        {/* TELEMETRY & PROGRESS CARD */}
        <View style={styles.telemetryCard}>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>CELLS</Text>
              <Text style={styles.statValue}>
                {visitedCount}
                <Text style={styles.statMuted}>/{TOTAL_CELLS}</Text>
              </Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Text style={styles.statLabel}>TIME</Text>
              <Text style={[styles.statValue, { color: PALETTE.blue }]}>
                {formatTime(elapsedSeconds)}
              </Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Text style={styles.statLabel}>BEST</Text>
              <Text style={styles.statValue}>
                {bestTime !== null ? formatTime(bestTime) : '--:--'}
              </Text>
            </View>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${progressPercent}%` }]}
            />
          </View>
        </View>

        {/* GAME BOARD (PIXEL-LOCKED COORDINATE SPACE) */}
        <View style={styles.boardContainer}>
          <View style={styles.boardOuterFrame}>
            <View
              style={[
                styles.board,
                {
                  width: boardSize,
                  height: boardSize,
                },
              ]}
              {...panResponder.panHandlers}
            >
              {/* LAYER 1: BASE & BLOCKED CELLS (EXACT POSITIONING) */}
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                {totalBoardCells.map((index) => {
                  const pos = getCellTopLeft(index);
                  const isBlocked = BLOCKED_CELLS.includes(index);
                  const isVisited = path.includes(index);

                  return (
                    <View
                      key={`cell-${index}`}
                      style={[
                        styles.cell,
                        {
                          width: cellSize,
                          height: cellSize,
                          left: pos.x,
                          top: pos.y,
                        },
                        isBlocked && styles.blockedCell,
                        isVisited && !isBlocked && styles.visitedCell,
                      ]}
                    >
                      {isBlocked && (
                        <View style={styles.blockedInner}>
                          <Ionicons
                            name="close"
                            size={Math.max(14, Math.round(cellSize * 0.36))}
                            color="#64748B"
                          />
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>

              {/* LAYER 2: LINKEDIN ZIP RIBBON */}
              <View pointerEvents="none" style={styles.ribbonLayer}>
                {renderZipRibbon()}
              </View>

              {/* LAYER 3: CIRCULAR CHECKPOINT NODES (CENTERED TO PIXEL) */}
              <View pointerEvents="none" style={styles.nodesLayer}>
                {Object.entries(NUMBERS).map(([cellIdxStr, number]) => {
                  const index = Number(cellIdxStr);
                  const center = getCellCenter(index);
                  const isVisited = path.includes(index);
                  const isFinalCheckpoint = number === maxCheckpoint;

                  return (
                    <View
                      key={`node-${index}`}
                      style={[
                        styles.numberNode,
                        {
                          width: nodeBadgeSize,
                          height: nodeBadgeSize,
                          borderRadius: nodeBadgeSize / 2,
                          left: center.x - nodeBadgeSize / 2,
                          top: center.y - nodeBadgeSize / 2,
                        },
                        isVisited
                          ? isFinalCheckpoint
                            ? styles.nodeFinishVisited
                            : styles.nodeVisited
                          : isFinalCheckpoint
                            ? styles.nodeFinishDefault
                            : styles.nodeDefault,
                      ]}
                    >
                      <Text
                        style={[
                          styles.numberText,
                          { fontSize: nodeFontSize },
                          isVisited
                            ? styles.numberTextLight
                            : isFinalCheckpoint
                              ? styles.numberTextOrange
                              : styles.numberTextDark,
                        ]}
                      >
                        {number}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>

          <Text style={styles.hintCaption}>
            Connect 1 → {maxCheckpoint} in order · Cover every open tile
          </Text>
        </View>

        {/* BOTTOM TACTILE CONTROLS */}
        <View style={styles.bottomControls}>
          <Pressable
            disabled={path.length === 0}
            onPress={undoLastStep}
            style={({ pressed }) => [
              styles.secondaryBtn,
              path.length === 0 && styles.btnDisabled,
              pressed && path.length > 0 && styles.btnPressed,
            ]}
          >
            <Ionicons
              name="arrow-undo"
              size={18}
              color={path.length === 0 ? PALETTE.subtle : PALETTE.ink}
            />
            <Text
              style={[
                styles.secondaryBtnText,
                path.length === 0 && { color: PALETTE.subtle },
              ]}
            >
              UNDO
            </Text>
          </Pressable>

          <Pressable
            onPress={resetGame}
            style={({ pressed }) => [
              styles.restartBtn,
              pressed && styles.restartBtnPressed,
            ]}
          >
            <Ionicons name="refresh" size={18} color="#FFFFFF" />
            <Text style={styles.restartBtnText}>RESTART</Text>
          </Pressable>
        </View>
      </View>

      {/* COMPLETION MODAL */}
      {completed && (
        <View style={styles.completionOverlay}>
          <Animated.View
            style={[
              styles.completionCard,
              {
                opacity: modalOpacityAnim,
                transform: [{ scale: modalScaleAnim }],
              },
            ]}
          >
            {isNewRecord && (
              <View style={styles.recordBadge}>
                <Ionicons name="flash" size={12} color={PALETTE.orangeLip} />
                <Text style={styles.recordBadgeText}>NEW BEST TIME</Text>
              </View>
            )}

            <View style={styles.trophyCircle}>
              <Ionicons name="trophy" size={36} color="#FFFFFF" />
            </View>

            <Text style={styles.completionTitle}>
              LEVEL {levelNumber} SOLVED!
            </Text>
            <Text style={styles.completionDescription}>
              Clean path across all {TOTAL_CELLS} playable cells.
            </Text>

            <View style={styles.timeSummaryRow}>
              <View style={styles.timeBox}>
                <Text style={styles.timeBoxLabel}>YOUR TIME</Text>
                <Text style={styles.timeBoxValue}>
                  {formatTime(elapsedSeconds)}
                </Text>
              </View>

              <View style={styles.timeBoxDivider} />

              <View style={styles.timeBox}>
                <Text style={styles.timeBoxLabel}>BEST TIME</Text>
                <Text style={[styles.timeBoxValue, { color: PALETTE.blue }]}>
                  {bestTime !== null
                    ? formatTime(bestTime)
                    : formatTime(elapsedSeconds)}
                </Text>
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.nextButton,
                pressed && styles.nextButtonPressed,
              ]}
              onPress={handleNextLevel}
            >
              <View style={styles.nextButtonSheen} />
              <Text style={styles.nextButtonText}>
                {levelNumber < MAX_LEVELS ? 'NEXT LEVEL' : 'BACK TO LEVELS'}
              </Text>
              <View style={styles.nextArrowCircle}>
                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color={PALETTE.orangeLip}
                />
              </View>
            </Pressable>

            <Pressable
              hitSlop={8}
              onPress={() => router.replace('/levels')}
              style={styles.levelsLinkBtn}
            >
              <Text style={styles.levelsLinkText}>All Levels</Text>
            </Pressable>
          </Animated.View>
        </View>
      )}
    </SafeAreaView>
  );
}


// -------------------- STYLES --------------------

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
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 18,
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
  },

  headerBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: PALETTE.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: PALETTE.border,
  },

  resetHeaderBtn: {
    backgroundColor: PALETTE.orangeTint,
    borderColor: '#FED7AA',
  },

  headerCenter: {
    alignItems: 'center',
    gap: 2,
  },

  levelTag: {
    backgroundColor: PALETTE.blueTint,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 10,
  },

  levelTagText: {
    fontSize: 9,
    fontWeight: '900',
    color: PALETTE.blue,
    letterSpacing: 1.2,
  },

  levelTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: PALETTE.ink,
    letterSpacing: 0.5,
  },

  // Telemetry Card
  telemetryCard: {
    backgroundColor: PALETTE.surface,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: PALETTE.border,
    shadowColor: PALETTE.ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
    gap: 12,
  },

  statsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  statItem: {
    flex: 1,
    alignItems: 'center',
  },

  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: PALETTE.border,
  },

  statLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: PALETTE.subtle,
    letterSpacing: 1.2,
  },

  statValue: {
    fontSize: 16,
    fontWeight: '900',
    color: PALETTE.ink,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },

  statMuted: {
    fontSize: 12,
    fontWeight: '700',
    color: PALETTE.subtle,
  },

  progressTrack: {
    height: 5,
    backgroundColor: '#F1F5F9',
    borderRadius: 3,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: PALETTE.blue,
    borderRadius: 3,
  },

  // Board
  boardContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },

  boardOuterFrame: {
    padding: 2,
    borderRadius: 26,
    backgroundColor: PALETTE.borderDeep,
    shadowColor: PALETTE.ink,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 6,
  },

  board: {
    backgroundColor: PALETTE.boardBg,
    borderRadius: 24,
    position: 'relative',
    overflow: 'hidden',
  },

  cell: {
    position: 'absolute',
    borderRadius: 12,
    backgroundColor: PALETTE.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  visitedCell: {
    backgroundColor: PALETTE.blueTint,
  },

  blockedCell: {
    backgroundColor: '#CBD5E1',
    borderWidth: 1,
    borderColor: '#94A3B8',
  },

  blockedInner: {
    width: '62%',
    height: '62%',
    borderRadius: 8,
    backgroundColor: 'rgba(148, 163, 184, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  ribbonLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 2,
  },

  ribbonCap: {
    position: 'absolute',
    backgroundColor: PALETTE.blue,
  },

  ribbonHead: {
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
  },

  ribbonSegment: {
    position: 'absolute',
    backgroundColor: PALETTE.blue,
  },

  nodesLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 3,
  },

  numberNode: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },

  nodeDefault: {
    backgroundColor: PALETTE.surface,
    borderColor: PALETTE.ink,
  },

  nodeVisited: {
    backgroundColor: PALETTE.ink,
    borderColor: '#FFFFFF',
  },

  nodeFinishDefault: {
    backgroundColor: PALETTE.orangeTint,
    borderColor: PALETTE.orange,
  },

  nodeFinishVisited: {
    backgroundColor: PALETTE.orange,
    borderColor: '#FFFFFF',
  },

  numberText: {
    fontWeight: '900',
  },

  numberTextDark: {
    color: PALETTE.ink,
  },

  numberTextLight: {
    color: '#FFFFFF',
  },

  numberTextOrange: {
    color: PALETTE.orangeLip,
  },

  hintCaption: {
    fontSize: 12,
    fontWeight: '600',
    color: PALETTE.muted,
  },

  // Bottom Controls
  bottomControls: {
    flexDirection: 'row',
    gap: 12,
  },

  secondaryBtn: {
    flex: 1,
    height: 54,
    borderRadius: 27,
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: PALETTE.border,
    borderBottomWidth: 3,
    borderBottomColor: PALETTE.borderDeep,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: PALETTE.ink,
    letterSpacing: 1,
  },

  btnDisabled: {
    backgroundColor: '#F1F5F9',
    borderBottomWidth: 1,
  },

  btnPressed: {
    transform: [{ translateY: 1.5 }],
    borderBottomWidth: 1,
  },

  restartBtn: {
    flex: 1.4,
    height: 54,
    borderRadius: 27,
    backgroundColor: PALETTE.orange,
    borderWidth: 1,
    borderColor: '#FB923C',
    borderBottomWidth: 3,
    borderBottomColor: PALETTE.orangeDeep,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: PALETTE.orangeLip,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 5,
  },

  restartBtnPressed: {
    backgroundColor: PALETTE.orangeLip,
    transform: [{ translateY: 1.5 }],
    borderBottomWidth: 1,
  },

  restartBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1.1,
  },

  // Completion Overlay
  completionOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.68)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    zIndex: 20,
  },

  completionCard: {
    width: '100%',
    maxWidth: 350,
    backgroundColor: PALETTE.surface,
    borderRadius: 30,
    padding: 26,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 26,
    elevation: 12,
  },

  recordBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: PALETTE.orangeTint,
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    marginBottom: 14,
  },

  recordBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: PALETTE.orangeLip,
    letterSpacing: 1,
  },

  trophyCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: PALETTE.orange,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: PALETTE.orangeLip,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 6,
  },

  completionTitle: {
    fontSize: 21,
    fontWeight: '900',
    color: PALETTE.ink,
    letterSpacing: 0.4,
    textAlign: 'center',
  },

  completionDescription: {
    fontSize: 13,
    color: PALETTE.muted,
    marginTop: 6,
    textAlign: 'center',
  },

  timeSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PALETTE.bg,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 18,
    marginTop: 20,
    width: '100%',
    borderWidth: 1,
    borderColor: PALETTE.border,
  },

  timeBox: {
    flex: 1,
    alignItems: 'center',
  },

  timeBoxDivider: {
    width: 1,
    height: 28,
    backgroundColor: PALETTE.borderDeep,
  },

  timeBoxLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: PALETTE.subtle,
    letterSpacing: 1,
  },

  timeBoxValue: {
    fontSize: 18,
    fontWeight: '900',
    color: PALETTE.ink,
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },

  nextButton: {
    width: '100%',
    height: 58,
    backgroundColor: PALETTE.orange,
    borderRadius: 29,
    paddingLeft: 24,
    paddingRight: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#FB923C',
    borderBottomWidth: 3,
    borderBottomColor: PALETTE.orangeDeep,
    shadowColor: PALETTE.orangeLip,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.32,
    shadowRadius: 14,
    elevation: 7,
  },

  nextButtonSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '46%',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },

  nextButtonPressed: {
    backgroundColor: PALETTE.orangeLip,
    transform: [{ translateY: 1.5 }],
    borderBottomWidth: 1,
  },

  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1.2,
  },

  nextArrowCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  levelsLinkBtn: {
    marginTop: 14,
    paddingVertical: 4,
  },

  levelsLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: PALETTE.muted,
  },
});
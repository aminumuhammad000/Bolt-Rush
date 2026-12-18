import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const Module = require('node:module');

// Stub React Native / Expo native modules before importing store/utils in Node
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'react-native') {
    return { Platform: { OS: 'web' } };
  }
  if (request === 'expo-haptics') {
    return {
      impactAsync: async () => {},
      notificationAsync: async () => {},
      ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
      NotificationFeedbackType: { Success: 'success', Error: 'error', Warning: 'warning' },
    };
  }
  if (request === 'expo-audio') {
    return {
      createAudioPlayer: () => ({ play: () => {}, seekTo: async () => {} }),
      setAudioModeAsync: async () => {},
    };
  }
  if (request === '@react-native-async-storage/async-storage') {
    const mem = {};
    return {
      default: {
        getItem: async (k) => mem[k] ?? null,
        setItem: async (k, v) => {
          mem[k] = v;
        },
      },
    };
  }
  return originalLoad.call(this, request, parent, isMain);
};

const { useGameStore } = require('/tmp/boltrush_test_out/store/gameStore.js');
const { generateLevel, isScrewCovered } = require('/tmp/boltrush_test_out/utils/levelGenerator.js');
const { findBestHintMove } = require('/tmp/boltrush_test_out/utils/hintSolver.js');

test('generateLevel produces deterministic, solvable, progressively harder levels', () => {
  let prevPlates = 0;
  for (let lvl = 1; lvl <= 10; lvl++) {
    const platesA = generateLevel(lvl);
    const platesB = generateLevel(lvl);

    assert.equal(platesA.length, platesB.length, `Level ${lvl} should be deterministic`);
    assert.ok(platesA.length >= prevPlates || lvl === 9, `Level ${lvl} plate count should scale`);
    prevPlates = platesA.length;

    let totalScrews = 0;
    let protectedScrews = 0;
    const colorCounts = {};

    for (const p of platesA) {
      assert.ok(p.svgPath && p.svgPath.length > 0, `Plate ${p.id} should have custom svgPath`);
      for (const s of p.screws) {
        totalScrews++;
        colorCounts[s.color] = (colorCounts[s.color] ?? 0) + 1;
        if (isScrewCovered(s, p.layer, platesA)) {
          protectedScrews++;
        }
      }
    }

    assert.equal(totalScrews % 3, 0, `Level ${lvl} totalScrews (${totalScrews}) must be multiple of 3`);
    assert.ok(Object.keys(colorCounts).length >= 3, `Level ${lvl} must have at least 3 colors`);
    for (const [color, count] of Object.entries(colorCounts)) {
      assert.equal(count % 3, 0, `Level ${lvl} color ${color} count (${count}) must be multiple of 3`);
    }
    assert.ok(protectedScrews > 0, `Level ${lvl} must have protected screws`);
  }
});

test('isScrewCovered unlocks lower screw once overlapping upper plate has fallen', () => {
  const plates = generateLevel(1);
  const coveredEntry = plates
    .flatMap((p) => p.screws.map((s) => ({ plate: p, screw: s })))
    .find(({ plate, screw }) => isScrewCovered(screw, plate.layer, plates));

  assert.ok(coveredEntry, 'Level 1 should have at least one covered screw');

  const updated = plates.map((p) =>
    p.layer > coveredEntry.plate.layer ? { ...p, fallen: true } : p
  );
  assert.equal(
    isScrewCovered(coveredEntry.screw, coveredEntry.plate.layer, updated),
    false,
    'Screw should unlock once upper plates have fallen'
  );
});

test('useGameStore blocks covered taps, supports undo while playing, and guards locked levels', async () => {
  await useGameStore.getState().initGame();
  const initial = useGameStore.getState();
  assert.equal(initial.status, 'playing');

  // Tapping a covered screw should do nothing
  const coveredPair = initial.plates
    .flatMap((p) => p.screws.map((s) => ({ plate: p, screw: s })))
    .find(({ plate, screw }) => isScrewCovered(screw, plate.layer, initial.plates));
  assert.ok(coveredPair);
  useGameStore.getState().tapScrew(coveredPair.plate.id, coveredPair.screw.id);
  assert.equal(useGameStore.getState().flyingScrews.length, 0);

  // Tapping an uncovered screw launches flight, and completing flight adds to tray
  const openPair = initial.plates
    .flatMap((p) => p.screws.map((s) => ({ plate: p, screw: s })))
    .find(({ plate, screw }) => !isScrewCovered(screw, plate.layer, initial.plates));
  assert.ok(openPair);
  useGameStore.getState().tapScrew(openPair.plate.id, openPair.screw.id);
  assert.equal(useGameStore.getState().flyingScrews.length, 1);

  useGameStore.getState().completeScrewFlight(openPair.screw.id);
  assert.equal(useGameStore.getState().flyingScrews.length, 0);
  assert.equal(useGameStore.getState().tray.length, 1);

  // Undo restores tray to empty and decrements undosLeft
  const undosBefore = useGameStore.getState().undosLeft;
  useGameStore.getState().undoMove();
  assert.equal(useGameStore.getState().tray.length, 0);
  assert.equal(useGameStore.getState().undosLeft, undosBefore - 1);

  // selectLevel ignores locked levels (> bestLevel)
  useGameStore.getState().selectLevel(99);
  assert.equal(useGameStore.getState().level, 1);
});

test('tray appends new bolts in order without shifting existing colors', async () => {
  await useGameStore.getState().initGame();
  useGameStore.setState({
    tray: [
      { id: 'r1', color: 'red' },
      { id: 'g1', color: 'green' },
    ],
    flyingScrews: [
      {
        id: 'r2',
        color: 'red',
        fromX: 100,
        fromY: 100,
        toX: 150,
        toY: 455,
        targetSlotIndex: 2,
      },
    ],
  });

  useGameStore.getState().completeScrewFlight('r2');
  const colors = useGameStore.getState().tray.map((t) => t.color);
  assert.deepEqual(colors, ['red', 'green', 'red']);
});

test('tray only clears 3 consecutive matching bolts, not non-adjacent ones', async () => {
  await useGameStore.getState().initGame();
  useGameStore.setState({
    tray: [
      { id: 'r1', color: 'red' },
      { id: 'b1', color: 'blue' },
      { id: 'r2', color: 'red' },
    ],
    flyingScrews: [
      {
        id: 'r3',
        color: 'red',
        fromX: 100,
        fromY: 100,
        toX: 200,
        toY: 455,
        targetSlotIndex: 3,
      },
    ],
  });

  // [red, blue, red, red] should NOT clear because blue separates the first red
  useGameStore.getState().completeScrewFlight('r3');
  assert.deepEqual(
    useGameStore.getState().tray.map((t) => t.color),
    ['red', 'blue', 'red', 'red']
  );
  assert.equal(useGameStore.getState().clearingIds.length, 0);

  // Adding one more adjacent red -> [red, blue, red, red, red] SHOULD trigger clearing
  useGameStore.setState({
    flyingScrews: [
      {
        id: 'r4',
        color: 'red',
        fromX: 100,
        fromY: 100,
        toX: 240,
        toY: 455,
        targetSlotIndex: 4,
      },
    ],
  });
  useGameStore.getState().completeScrewFlight('r4');
  assert.equal(useGameStore.getState().clearingIds.length, 3);
});

test('findBestHintMove solves generated levels step-by-step to completion', () => {
  for (let lvl = 1; lvl <= 5; lvl++) {
    let plates = generateLevel(lvl);
    let tray = [];
    const totalScrews = plates.reduce((sum, p) => sum + p.screws.length, 0);

    for (let step = 0; step < totalScrews; step++) {
      const res = findBestHintMove(plates, tray, 6);
      assert.equal(res.status, 'found', `Level ${lvl} step ${step} should find a hint`);
      const { plateId, screwId, color } = res.move;

      const plate = plates.find((p) => p.id === plateId);
      const screw = plate.screws.find((s) => s.id === screwId);
      assert.equal(isScrewCovered(screw, plate.layer, plates), false, 'Hinted screw must be uncovered');

      plates = plates.map((p) => {
        if (p.id !== plateId) return p;
        const nextScrews = p.screws.map((s) => (s.id === screwId ? { ...s, removed: true } : s));
        return { ...p, screws: nextScrews, fallen: nextScrews.every((s) => s.removed) };
      });

      tray = [...tray, { id: screwId, color }];
      for (let i = 0; i <= tray.length - 3; i++) {
        if (tray[i].color === tray[i + 1].color && tray[i].color === tray[i + 2].color) {
          tray.splice(i, 3);
          break;
        }
      }
    }

    assert.equal(tray.length, 0, `Level ${lvl} should end with empty tray`);
    assert.ok(
      plates.every((p) => p.screws.every((s) => s.removed)),
      `Level ${lvl} should clear all screws`
    );
  }
});

test('findBestHintMove detects dead-end states accurately', () => {
  const plates = [
    {
      id: 'p1',
      layer: 0,
      x: 50,
      y: 50,
      width: 100,
      height: 100,
      cornerRadius: 12,
      falling: false,
      fallen: false,
      screws: [
        { id: 's1', plateId: 'p1', color: 'green', x: 75, y: 100, removed: false },
      ],
    },
  ];
  // 5 alternating non-matching screws in a 6-slot tray, plus 1 remaining screw that won't match
  const tray = [
    { id: 't1', color: 'red' },
    { id: 't2', color: 'blue' },
    { id: 't3', color: 'red' },
    { id: 't4', color: 'blue' },
    { id: 't5', color: 'red' },
  ];
  const res = findBestHintMove(plates, tray, 6);
  assert.equal(res.status, 'dead_end');
});

test('useGameStore requestHint highlights uncovered screw, clears on tap, and refills', async () => {
  await useGameStore.getState().initGame();
  const initialHints = useGameStore.getState().hintsLeft;
  assert.ok(initialHints > 0);

  useGameStore.getState().requestHint();
  const afterHint = useGameStore.getState();
  assert.ok(afterHint.activeHint, 'activeHint should be populated');
  assert.equal(afterHint.hintsLeft, initialHints - 1);

  // Calling requestHint again while a hint is already active should not consume another hint
  useGameStore.getState().requestHint();
  assert.equal(useGameStore.getState().hintsLeft, initialHints - 1);

  // Tapping the hinted screw clears activeHint
  const { plateId, screwId } = afterHint.activeHint;
  useGameStore.getState().tapScrew(plateId, screwId);
  assert.equal(useGameStore.getState().activeHint, null);

  // Exhaust hints and refill
  useGameStore.setState({ hintsLeft: 0 });
  useGameStore.getState().refillHints();
  assert.equal(useGameStore.getState().hintsLeft, initialHints);
});

test('generateLevel supports thousands of levels and keeps levels 7 and 9 approachable', () => {
  for (const lvl of [7, 9, 300, 500, 1000, 2500]) {
    const platesA = generateLevel(lvl);
    const platesB = generateLevel(lvl);
    assert.equal(platesA.length, platesB.length, `Level ${lvl} should be deterministic`);

    const colors = new Set();
    let totalScrews = 0;
    for (const p of platesA) {
      for (const s of p.screws) {
        colors.add(s.color);
        totalScrews++;
      }
    }
    assert.equal(totalScrews % 3, 0, `Level ${lvl} screw count must be multiple of 3`);
    if (lvl === 7 || lvl === 9) {
      assert.ok(colors.size <= 4, `Level ${lvl} should have <= 4 colors to stay approachable`);
    }

    const hint = findBestHintMove(platesA, [], 6);
    assert.equal(hint.status, 'found', `Level ${lvl} should have a valid opening hint`);
  }
});


export type GameLevel = {
  id: number;
  gridSize: number;
  numbers: Record<number, number>;
  blockedCells: number[];
};

export type PathResult = {
  path: number[];
  valid: boolean;
  completed: boolean;
};

// -------------------- ADJACENCY --------------------

export function isAdjacent(
  first: number,
  second: number,
  gridSize: number
): boolean {
  const firstRow = Math.floor(first / gridSize);
  const firstCol = first % gridSize;

  const secondRow = Math.floor(second / gridSize);
  const secondCol = second % gridSize;

  return (
    Math.abs(firstRow - secondRow) +
      Math.abs(firstCol - secondCol) ===
    1
  );
}

// -------------------- EXPECTED NUMBER --------------------

export function getExpectedNumber(
  path: number[],
  numbers: Record<number, number>
): number {
  const visitedNumbers = path
    .map((cell) => numbers[cell])
    .filter((number) => number !== undefined);

  return visitedNumbers.length === 0
    ? 1
    : Math.max(...visitedNumbers) + 1;
}

// -------------------- COMPLETION CHECK --------------------

export function isPuzzleCompleted(
  path: number[],
  level: GameLevel
): boolean {
  const totalCells = level.gridSize * level.gridSize;

  const blockedCells = level.blockedCells ?? [];

  const playableCells = totalCells - blockedCells.length;

  if (path.length !== playableCells) {
    return false;
  }

  const allNumbersVisited = Object.keys(level.numbers).every(
    (index) => path.includes(Number(index))
  );

  return allNumbersVisited;
}

// -------------------- ADD CELL TO PATH --------------------

export function addCellToPath(
  currentPath: number[],
  targetCell: number,
  level: GameLevel
): PathResult {
  const { gridSize, numbers } = level;

  const totalCells = gridSize * gridSize;

  const blockedCells = level.blockedCells ?? [];

  const unchanged = (): PathResult => ({
    path: currentPath,
    valid: false,
    completed: false,
  });

  // Check valid grid position.
  if (
    targetCell < 0 ||
    targetCell >= totalCells
  ) {
    return unchanged();
  }

  // Obstacle cells cannot be selected.
  if (blockedCells.includes(targetCell)) {
    return unchanged();
  }

  // First cell must be number 1.
  if (currentPath.length === 0) {
    if (numbers[targetCell] !== 1) {
      return unchanged();
    }

    return {
      path: [targetCell],
      valid: true,
      completed: false,
    };
  }

  const lastCell = currentPath[currentPath.length - 1];

  // Ignore same cell.
  if (targetCell === lastCell) {
    return unchanged();
  }

  // Allow backtracking to the previous cell.
  if (
    currentPath.length > 1 &&
    targetCell === currentPath[currentPath.length - 2]
  ) {
    const updatedPath = currentPath.slice(0, -1);

    return {
      path: updatedPath,
      valid: true,
      completed: false,
    };
  }

  const lastRow = Math.floor(lastCell / gridSize);
  const lastCol = lastCell % gridSize;

  const targetRow = Math.floor(targetCell / gridSize);
  const targetCol = targetCell % gridSize;

  // No diagonal movement.
  if (
    lastRow !== targetRow &&
    lastCol !== targetCol
  ) {
    return unchanged();
  }

  const rowStep = Math.sign(targetRow - lastRow);
  const colStep = Math.sign(targetCol - lastCol);

  const distance =
    Math.abs(targetRow - lastRow) +
    Math.abs(targetCol - lastCol);

  let updatedPath = [...currentPath];

  // Process each cell between current position and target.
  for (let step = 1; step <= distance; step++) {
    const row = lastRow + rowStep * step;
    const col = lastCol + colStep * step;

    const cell = row * gridSize + col;

    // Cannot cross obstacles.
    if (blockedCells.includes(cell)) {
      return unchanged();
    }

    // Cannot revisit cells.
    if (updatedPath.includes(cell)) {
      return unchanged();
    }

    // Check numbered checkpoints in sequence.
    const number = numbers[cell];

    if (number !== undefined) {
      const expected = getExpectedNumber(
        updatedPath,
        numbers
      );

      if (number !== expected) {
        return unchanged();
      }
    }

    updatedPath.push(cell);
  }

  const completed = isPuzzleCompleted(
    updatedPath,
    level
  );

  return {
    path: updatedPath,
    valid: true,
    completed,
  };
}

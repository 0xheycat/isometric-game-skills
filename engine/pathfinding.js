// Canonical grid-space A* pathfinding — pure, dependency-free, unit-tested.
// Mirrors skills/isometric-pathfinding/SKILL.md: runs on (col, row) grid coords,
// forbids diagonal corner-cutting, uses octile/Manhattan heuristics, and caps
// search with a node budget so large maps never freeze.

const SQRT2 = Math.SQRT2;

const DIRS_4 = [
	{ dc: 0, dr: -1, cost: 1 },
	{ dc: 1, dr: 0, cost: 1 },
	{ dc: 0, dr: 1, cost: 1 },
	{ dc: -1, dr: 0, cost: 1 },
];

const DIRS_8 = [
	...DIRS_4,
	{ dc: 1, dr: -1, cost: SQRT2 },
	{ dc: 1, dr: 1, cost: SQRT2 },
	{ dc: -1, dr: 1, cost: SQRT2 },
	{ dc: -1, dr: -1, cost: SQRT2 },
];

/** Admissible heuristic: octile distance (8-way) or Manhattan (4-way). */
export function heuristic(a, b, allowDiagonal = true) {
	const dx = Math.abs(a.col - b.col);
	const dy = Math.abs(a.row - b.row);
	if (!allowDiagonal) return dx + dy;
	return dx + dy + (SQRT2 - 2) * Math.min(dx, dy);
}

/**
 * Find a shortest walkable path on a 2D grid from start to goal.
 *
 * @param {Array<Array<number|boolean>>} grid - 2D array [row][col]; truthy = walkable.
 * @param {{ col: number, row: number }} start
 * @param {{ col: number, row: number }} goal
 * @param {{ allowDiagonal?: boolean, maxNodes?: number, isWalkable?: (col: number, row: number) => boolean }} [options]
 * @returns {Array<{ col: number, row: number }> | null}
 */
export function findPath(grid, start, goal, options = {}) {
	const rows = grid.length;
	if (rows === 0) return null;
	const cols = grid[0].length;
	if (
		!Number.isInteger(start?.col) ||
		!Number.isInteger(start?.row) ||
		!Number.isInteger(goal?.col) ||
		!Number.isInteger(goal?.row)
	) {
		return null;
	}

	const {
		allowDiagonal = true,
		maxNodes = 2000,
		isWalkable = (c, r) => Boolean(grid[r]?.[c]),
	} = options;

	const inBounds = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows;
	if (!inBounds(start.col, start.row) || !inBounds(goal.col, goal.row)) {
		return null;
	}
	if (!isWalkable(start.col, start.row) || !isWalkable(goal.col, goal.row)) {
		return null;
	}
	if (start.col === goal.col && start.row === goal.row) {
		return [{ col: start.col, row: start.row }];
	}

	const key = (c, r) => r * cols + c;
	const startKey = key(start.col, start.row);
	const goalKey = key(goal.col, goal.row);

	const gScore = new Map([[startKey, 0]]);
	const fScore = new Map([[startKey, heuristic(start, goal, allowDiagonal)]]);
	const cameFrom = new Map();
	const closed = new Set();
	const open = [{ col: start.col, row: start.row, key: startKey }];
	const openSet = new Set([startKey]);
	const dirs = allowDiagonal ? DIRS_8 : DIRS_4;

	let expanded = 0;

	while (open.length > 0) {
		if (expanded >= maxNodes) return null;

		// Pick node in open set with lowest fScore
		let bestIdx = 0;
		let bestF = fScore.get(open[0].key) ?? Infinity;
		for (let i = 1; i < open.length; i++) {
			const f = fScore.get(open[i].key) ?? Infinity;
			if (f < bestF) {
				bestF = f;
				bestIdx = i;
			}
		}

		const current = open.splice(bestIdx, 1)[0];
		openSet.delete(current.key);

		if (current.key === goalKey) {
			const path = [];
			let k = goalKey;
			while (k !== undefined) {
				path.push({ col: k % cols, row: Math.floor(k / cols) });
				k = cameFrom.get(k);
			}
			path.reverse();
			return path;
		}

		closed.add(current.key);
		expanded++;

		for (const { dc, dr, cost } of dirs) {
			const nc = current.col + dc;
			const nr = current.row + dr;
			if (!inBounds(nc, nr) || !isWalkable(nc, nr)) continue;

			// Forbid cutting across blocked corners on diagonal moves
			if (dc !== 0 && dr !== 0) {
				if (
					!isWalkable(current.col + dc, current.row) ||
					!isWalkable(current.col, current.row + dr)
				) {
					continue;
				}
			}

			const nKey = key(nc, nr);
			if (closed.has(nKey)) continue;

			const tentativeG = (gScore.get(current.key) ?? Infinity) + cost;
			if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
				cameFrom.set(nKey, current.key);
				gScore.set(nKey, tentativeG);
				fScore.set(nKey, tentativeG + heuristic({ col: nc, row: nr }, goal, allowDiagonal));
				if (!openSet.has(nKey)) {
					open.push({ col: nc, row: nr, key: nKey });
					openSet.add(nKey);
				}
			}
		}
	}

	return null;
}

/** Remove collinear intermediate waypoints while keeping turns and endpoints. */
export function simplifyPath(path) {
	if (!path || path.length <= 2) return path ? [...path] : [];
	const out = [path[0]];
	for (let i = 1; i < path.length - 1; i++) {
		const prev = out[out.length - 1];
		const curr = path[i];
		const next = path[i + 1];
		const v1c = curr.col - prev.col;
		const v1r = curr.row - prev.row;
		const v2c = next.col - curr.col;
		const v2r = next.row - curr.row;
		const cross = v1c * v2r - v1r * v2c;
		const dot = v1c * v2c + v1r * v2r;
		if (cross !== 0 || dot <= 0) {
			out.push(curr);
		}
	}
	out.push(path[path.length - 1]);
	return out;
}

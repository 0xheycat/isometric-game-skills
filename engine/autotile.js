// Canonical 4-bit (16-tile) & 8-bit (47-tile blob) autotiling bitmask helpers.
// Pure, dependency-free, unit-tested. Mirrors skills/autotiling-transitions/SKILL.md.

export const BIT4 = Object.freeze({ N: 1, E: 2, S: 4, W: 8 });

export const BIT8 = Object.freeze({
	N: 1,
	NE: 2,
	E: 4,
	SE: 8,
	S: 16,
	SW: 32,
	W: 64,
	NW: 128,
});

function matchesCell(grid, col, row, predicate, outOfBoundsMatch) {
	if (row < 0 || col < 0 || row >= grid.length || col >= grid[0].length) {
		return outOfBoundsMatch;
	}
	return Boolean(predicate(grid[row][col], col, row));
}

/**
 * Compute 4-way cardinal bitmask (0..15): N*1 + E*2 + S*4 + W*8.
 */
export function bitmask4(grid, col, row, predicate, { outOfBoundsMatch = false } = {}) {
	let mask = 0;
	if (matchesCell(grid, col, row - 1, predicate, outOfBoundsMatch)) mask |= BIT4.N;
	if (matchesCell(grid, col + 1, row, predicate, outOfBoundsMatch)) mask |= BIT4.E;
	if (matchesCell(grid, col, row + 1, predicate, outOfBoundsMatch)) mask |= BIT4.S;
	if (matchesCell(grid, col - 1, row, predicate, outOfBoundsMatch)) mask |= BIT4.W;
	return mask;
}

/**
 * Compute 8-way blob bitmask with corner masking (47 canonical values).
 * Diagonal bits are only set when BOTH adjacent cardinal neighbors also match.
 */
export function bitmask8(grid, col, row, predicate, { outOfBoundsMatch = false } = {}) {
	const n = matchesCell(grid, col, row - 1, predicate, outOfBoundsMatch);
	const e = matchesCell(grid, col + 1, row, predicate, outOfBoundsMatch);
	const s = matchesCell(grid, col, row + 1, predicate, outOfBoundsMatch);
	const w = matchesCell(grid, col - 1, row, predicate, outOfBoundsMatch);

	let mask = 0;
	if (n) mask |= BIT8.N;
	if (e) mask |= BIT8.E;
	if (s) mask |= BIT8.S;
	if (w) mask |= BIT8.W;

	if (n && e && matchesCell(grid, col + 1, row - 1, predicate, outOfBoundsMatch)) mask |= BIT8.NE;
	if (s && e && matchesCell(grid, col + 1, row + 1, predicate, outOfBoundsMatch)) mask |= BIT8.SE;
	if (s && w && matchesCell(grid, col - 1, row + 1, predicate, outOfBoundsMatch)) mask |= BIT8.SW;
	if (n && w && matchesCell(grid, col - 1, row - 1, predicate, outOfBoundsMatch)) mask |= BIT8.NW;
	return mask;
}

/**
 * Precompute and cache a full 2D bitmask layer for a terrain predicate.
 * Non-matching cells store -1 so renderers can skip them in O(1).
 */
export function computeBitmaskLayer(
	grid,
	predicate,
	{ mode = "4", outOfBoundsMatch = false } = {},
) {
	const fn = mode === "8" ? bitmask8 : bitmask4;
	return grid.map((rowArr, row) =>
		rowArr.map((cell, col) =>
			predicate(cell, col, row) ? fn(grid, col, row, predicate, { outOfBoundsMatch }) : -1,
		),
	);
}

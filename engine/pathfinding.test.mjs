import { test } from "node:test";
import assert from "node:assert/strict";
import { findPath, heuristic, simplifyPath } from "./pathfinding.js";

test("finds shortest path around a wall", () => {
	const grid = [
		[1, 1, 0, 1, 1],
		[1, 1, 0, 1, 1],
		[1, 1, 0, 1, 1],
		[1, 1, 1, 1, 1],
	];
	const path = findPath(grid, { col: 0, row: 0 }, { col: 4, row: 0 });
	assert.ok(path, "expected a valid path");
	assert.deepEqual(path[0], { col: 0, row: 0 });
	assert.deepEqual(path[path.length - 1], { col: 4, row: 0 });
	for (const p of path) {
		assert.equal(grid[p.row][p.col], 1, `step (${p.col},${p.row}) must be walkable`);
	}
});

test("forbids diagonal corner-cutting through blocked corners", () => {
	const grid = [
		[1, 0],
		[0, 1],
	];
	const path = findPath(grid, { col: 0, row: 0 }, { col: 1, row: 1 }, { allowDiagonal: true });
	assert.equal(path, null, "must not squeeze diagonally between two blocked tiles");
});

test("allows diagonal step when both orthogonal neighbors are open", () => {
	const grid = [
		[1, 1],
		[1, 1],
	];
	const path = findPath(grid, { col: 0, row: 0 }, { col: 1, row: 1 }, { allowDiagonal: true });
	assert.deepEqual(path, [
		{ col: 0, row: 0 },
		{ col: 1, row: 1 },
	]);
});

test("respects 4-way mode (no diagonal moves)", () => {
	const grid = [
		[1, 1],
		[1, 1],
	];
	const path = findPath(grid, { col: 0, row: 0 }, { col: 1, row: 1 }, { allowDiagonal: false });
	assert.equal(path.length, 3);
	assert.equal(heuristic({ col: 0, row: 0 }, { col: 2, row: 3 }, false), 5);
});

test("returns null when node budget is exceeded", () => {
	const grid = Array.from({ length: 10 }, () => Array(10).fill(1));
	const path = findPath(grid, { col: 0, row: 0 }, { col: 9, row: 9 }, { maxNodes: 3 });
	assert.equal(path, null);
});

test("simplifyPath collapses collinear steps", () => {
	const raw = [
		{ col: 0, row: 0 },
		{ col: 1, row: 0 },
		{ col: 2, row: 0 },
		{ col: 2, row: 1 },
		{ col: 2, row: 2 },
	];
	assert.deepEqual(simplifyPath(raw), [
		{ col: 0, row: 0 },
		{ col: 2, row: 0 },
		{ col: 2, row: 2 },
	]);
});

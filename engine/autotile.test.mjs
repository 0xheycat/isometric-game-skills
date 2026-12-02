import { test } from "node:test";
import assert from "node:assert/strict";
import { BIT4, BIT8, bitmask4, bitmask8, computeBitmaskLayer } from "./autotile.js";

const island = [
	[0, 0, 0, 0],
	[0, 1, 1, 0],
	[0, 1, 1, 0],
	[0, 0, 0, 0],
];

test("bitmask4 computes exact N/E/S/W bits for a 2x2 island", () => {
	const isLand = (v) => v === 1;
	assert.equal(bitmask4(island, 1, 1, isLand), BIT4.E | BIT4.S);
	assert.equal(bitmask4(island, 2, 1, isLand), BIT4.S | BIT4.W);
	assert.equal(bitmask4(island, 1, 2, isLand), BIT4.N | BIT4.E);
	assert.equal(bitmask4(island, 2, 2, isLand), BIT4.N | BIT4.W);
});

test("bitmask8 ignores diagonal corners when adjacent cardinals do not match", () => {
	const diagOnly = [
		[1, 0, 1],
		[0, 1, 0],
		[1, 0, 1],
	];
	assert.equal(bitmask8(diagOnly, 1, 1, (v) => v === 1), 0);
});

test("bitmask8 sets diagonal corner when both adjacent cardinals match", () => {
	const isLand = (v) => v === 1;
	assert.equal(bitmask8(island, 1, 1, isLand), BIT8.E | BIT8.SE | BIT8.S);
});

test("computeBitmaskLayer caches masks and marks non-matching cells as -1", () => {
	const layer = computeBitmaskLayer(island, (v) => v === 1, { mode: "4" });
	assert.equal(layer[0][0], -1);
	assert.equal(layer[1][1], BIT4.E | BIT4.S);
	assert.equal(layer[2][2], BIT4.N | BIT4.W);
});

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

test("bitmask8 collapses all 256 neighbor states into exactly 47 canonical blob values", () => {
	const unique = new Set();
	for (let m = 0; m < 256; m++) {
		const g = [
			[(m >> 7) & 1, (m >> 0) & 1, (m >> 1) & 1],
			[(m >> 6) & 1, 1, (m >> 2) & 1],
			[(m >> 5) & 1, (m >> 4) & 1, (m >> 3) & 1],
		];
		unique.add(bitmask8(g, 1, 1, (v) => v === 1));
	}
	assert.equal(unique.size, 47);
});

test("outOfBoundsMatch treats map edges as matching when enabled", () => {
	const single = [[1]];
	assert.equal(bitmask4(single, 0, 0, (v) => v === 1, { outOfBoundsMatch: false }), 0);
	assert.equal(bitmask4(single, 0, 0, (v) => v === 1, { outOfBoundsMatch: true }), 15);
});

test("computeBitmaskLayer caches masks and marks non-matching cells as -1", () => {
	const layer4 = computeBitmaskLayer(island, (v) => v === 1, { mode: "4" });
	assert.equal(layer4[0][0], -1);
	assert.equal(layer4[1][1], BIT4.E | BIT4.S);
	assert.equal(layer4[2][2], BIT4.N | BIT4.W);

	const layer8 = computeBitmaskLayer(island, (v) => v === 1, { mode: "8" });
	assert.equal(layer8[1][1], BIT8.E | BIT8.SE | BIT8.S);
});

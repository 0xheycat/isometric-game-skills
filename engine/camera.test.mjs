import { test } from "node:test";
import assert from "node:assert/strict";
import {
	createCamera,
	worldToScreen,
	screenToWorld,
	panCamera,
	zoomCameraAt,
	getCanvasTransform,
} from "./camera.js";

test("world <-> screen round-trips across zoom levels", () => {
	for (const zoom of [0.5, 1, 1.75, 3]) {
		const cam = createCamera({ x: 120, y: -45, zoom });
		const s = worldToScreen(cam, 310, 88);
		const w = screenToWorld(cam, s.x, s.y);
		assert.ok(Math.abs(w.x - 310) < 1e-9);
		assert.ok(Math.abs(w.y - 88) < 1e-9);
	}
});

test("zoomCameraAt keeps the world point under cursor fixed", () => {
	const cam = createCamera({ x: 50, y: 20, zoom: 1, minZoom: 0.5, maxZoom: 4 });
	const cursor = { x: 420, y: 260 };
	const before = screenToWorld(cam, cursor.x, cursor.y);
	const zoomed = zoomCameraAt(cam, cursor.x, cursor.y, 1.5);
	const after = screenToWorld(zoomed, cursor.x, cursor.y);
	assert.equal(zoomed.zoom, 1.5);
	assert.ok(Math.abs(after.x - before.x) < 1e-9);
	assert.ok(Math.abs(after.y - before.y) < 1e-9);
});

test("panCamera clamps within map bounds", () => {
	const cam = createCamera({
		x: 0,
		y: 0,
		zoom: 1,
		bounds: { minX: -100, maxX: 100, minY: -50, maxY: 50 },
	});
	const panned = panCamera(cam, -500, 500);
	assert.equal(panned.x, 100);
	assert.equal(panned.y, -50);
});

test("getCanvasTransform snaps translation to whole pixels and avoids -0", () => {
	const cam = createCamera({ x: 10.37, y: -4.82, zoom: 1.5 });
	const t = getCanvasTransform(cam);
	assert.equal(Number.isInteger(t.e), true);
	assert.equal(Number.isInteger(t.f), true);
	assert.equal(t.a, 1.5);
	assert.equal(t.d, 1.5);

	const origin = getCanvasTransform(createCamera({ x: 0, y: 0, zoom: 1 }));
	assert.equal(Object.is(origin.e, 0), true);
	assert.equal(Object.is(origin.f, 0), true);
});

test("createCamera guards against non-positive minZoom", () => {
	const cam = createCamera({ zoom: 0, minZoom: 0, maxZoom: 2 });
	assert.ok(cam.zoom > 0);
	const w = screenToWorld(cam, 100, 100);
	assert.equal(Number.isFinite(w.x), true);
	assert.equal(Number.isFinite(w.y), true);
});

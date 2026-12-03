// Canonical pan/zoom isometric camera — pure, dependency-free, unit-tested.
// Mirrors skills/camera-pan-zoom-controls/SKILL.md: zoom-to-cursor, bounds
// clamping, inverse screen<->world transforms, and pixel-snapped canvas matrix.

const MIN_SAFE_ZOOM = 1e-6;

/**
 * Create a camera state object.
 * Camera (x, y) is the world-space origin aligned to screen (0, 0).
 */
export function createCamera({
	x = 0,
	y = 0,
	zoom = 1,
	minZoom = 0.5,
	maxZoom = 3,
	bounds = null,
} = {}) {
	const safeMin = Math.max(MIN_SAFE_ZOOM, minZoom);
	const safeMax = Math.max(safeMin, maxZoom);
	return clampCamera({ x, y, zoom, minZoom: safeMin, maxZoom: safeMax, bounds });
}

/** Clamp camera zoom and world offset inside configured bounds. */
export function clampCamera(cam, bounds = cam.bounds) {
	const safeMin = Math.max(MIN_SAFE_ZOOM, cam.minZoom ?? MIN_SAFE_ZOOM);
	const safeMax = Math.max(safeMin, cam.maxZoom ?? safeMin);
	const zoom = Math.min(safeMax, Math.max(safeMin, cam.zoom));
	let { x, y } = cam;
	if (bounds) {
		if (bounds.minX !== undefined) x = Math.max(bounds.minX, x);
		if (bounds.maxX !== undefined) x = Math.min(bounds.maxX, x);
		if (bounds.minY !== undefined) y = Math.max(bounds.minY, y);
		if (bounds.maxY !== undefined) y = Math.min(bounds.maxY, y);
	}
	return { ...cam, x, y, zoom, minZoom: safeMin, maxZoom: safeMax, bounds };
}

/** Convert world coordinates to screen pixels. */
export function worldToScreen(cam, wx, wy) {
	return {
		x: (wx - cam.x) * cam.zoom,
		y: (wy - cam.y) * cam.zoom,
	};
}

/** Convert screen pixels to world coordinates (feed into iso.tileAt). */
export function screenToWorld(cam, sx, sy) {
	return {
		x: sx / cam.zoom + cam.x,
		y: sy / cam.zoom + cam.y,
	};
}

/** Pan camera by a screen-space drag delta (dragging right moves world right). */
export function panCamera(cam, dxScreen, dyScreen) {
	return clampCamera({
		...cam,
		x: cam.x - dxScreen / cam.zoom,
		y: cam.y - dyScreen / cam.zoom,
	});
}

/** Zoom toward a screen-space cursor position so the world point under it stays pinned. */
export function zoomCameraAt(cam, screenX, screenY, factor) {
	const before = screenToWorld(cam, screenX, screenY);
	const nextZoom = Math.min(cam.maxZoom, Math.max(cam.minZoom, cam.zoom * factor));
	const nextX = before.x - screenX / nextZoom;
	const nextY = before.y - screenY / nextZoom;
	return clampCamera({
		...cam,
		x: nextX,
		y: nextY,
		zoom: nextZoom,
	});
}

/**
 * Pixel-snapped 2D transform values for ctx.setTransform(a, b, c, d, e, f).
 * Snapping translation to whole pixels prevents tile-edge shimmer.
 */
export function getCanvasTransform(cam) {
	return {
		a: cam.zoom,
		b: 0,
		c: 0,
		d: cam.zoom,
		e: Math.round(-cam.x * cam.zoom) || 0,
		f: Math.round(-cam.y * cam.zoom) || 0,
	};
}

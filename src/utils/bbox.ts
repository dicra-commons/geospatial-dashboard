/**
 * Exact bounding box of the India basemap [min_lon, min_lat, max_lon, max_lat]
 * Used as maxBounds across all MapLibre map views to restrict panning/scrolling
 * strictly within the rendered basemap extent.
 */
export const BASEMAP_BOUNDS: [number, number, number, number] = [
  37.617188, -3.689055, 124.453125, 44.713308
];

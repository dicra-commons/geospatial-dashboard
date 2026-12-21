import { fromUrl } from "geotiff";

function mercatorToWgs84(x: number, y: number): [number, number] {
  const lng = (x * 180.0) / 20037508.34;
  let lat = (y * 180.0) / 20037508.34;
  lat = (180.0 / Math.PI) * (2.0 * Math.atan(Math.exp((lat * Math.PI) / 180.0)) - Math.PI / 2.0);
  return [lng, lat];
}

function getBBoxWgs84(bbox: any): [number, number, number, number] {
  if (!bbox || !Array.isArray(bbox) || bbox.length !== 4) {
    return [0, 0, 0, 0];
  }
  const [minX, minY, maxX, maxY] = bbox;
  // If coordinates are already in WGS84 range
  if (minX >= -180 && maxX <= 180 && minY >= -90 && maxY <= 90) {
    return [minX, minY, maxX, maxY];
  }
  // Convert Web Mercator to WGS84
  const [minLng, minLat] = mercatorToWgs84(minX, minY);
  const [maxLng, maxLat] = mercatorToWgs84(maxX, maxY);
  return [minLng, minLat, maxLng, maxLat];
}

export async function getCogMinMax(url: string, noDataValue = -9999) {
  try {
    const tiff = await fromUrl(url);
    const imageCount = await tiff.getImageCount();

    const overviewIndex = imageCount > 1 ? imageCount - 1 : 0;
    const image = await tiff.getImage(overviewIndex);
    const actualNoDataValue = image.getGDALNoData() ?? noDataValue;

    const raster = await image.readRasters({ interleave: true });

    // Cast the raster data to one of the possible typed arrays
    const arr = raster as
      | Float32Array
      | Float64Array
      | Uint16Array
      | Int16Array
      | Uint8Array;

    let min = Infinity;
    let max = -Infinity;

    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      if (v === actualNoDataValue) continue;

      if (v < min) min = v;
      if (v > max) max = v;
    }

    // Handle cases where the entire array was NoData
    if (!isFinite(min)) min = 0;
    if (!isFinite(max)) max = 1;

    let bbox: [number, number, number, number] | null = null;
    try {
      const firstImage = overviewIndex === 0 ? image : await tiff.getImage(0);
      const rawBbox = firstImage.getBoundingBox();
      if (rawBbox) {
        bbox = getBBoxWgs84(rawBbox);
      }
    } catch {
      try {
        const rawBbox = image.getBoundingBox();
        if (rawBbox) {
          bbox = getBBoxWgs84(rawBbox);
        }
      } catch {
        // Image does not have georeferencing metadata / affine transformation
        bbox = null;
      }
    }

    return { min, max, bbox };
  } catch (err) {
    console.error("FAST overview min/max failed:", err);
    // Return a default range on error
    return { min: 0, max: 1, bbox: null };
  }
}
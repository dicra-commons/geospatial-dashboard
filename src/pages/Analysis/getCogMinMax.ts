import { fromUrl } from "geotiff";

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

    return { min, max };
  } catch (err) {
    console.error("FAST overview min/max failed:", err);
    // Return a default range on error
    return { min: 0, max: 1 };
  }
}
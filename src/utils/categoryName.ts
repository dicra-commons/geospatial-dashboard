export function getCategoryName(
  currentLayer: string,
  pixelValue: number,
): string | null {
  const value = parseInt(String(pixelValue));

  /* LULC */
  if (currentLayer === 'LULC') {
    switch (value) {
      case 1:
        return 'water';
      case 2:
        return 'Trees';
      case 4:
        return 'Flooded Vegetation';
      case 5:
        return 'Crops';
      case 7:
        return 'Built Area';
      case 8:
        return 'Bare Ground';
      case 9:
        return 'Snow/Ice';
      case 10:
        return 'Clouds';
      case 11:
        return 'Rangeland';
      default:
        return null;
    }
  }

  /* crop_intensity */
  if (currentLayer === 'CROP INTENSITY') {
    switch (value) {
      case 1:
        return 'Single Crop';
      case 2:
        return 'Double Crop';
      case 3:
        return 'Triple Crop';
      case 4:
        return 'Other LULC';
      default:
        return null;
    }
  }

  /* crop_land */
  if (currentLayer === 'CROPLAND') {
    switch (value) {
      case 1:
        return 'Cropland';
      case 2:
        return 'Non-Cropland';
      default:
        return null;
    }
  }

  /* crop_type */
  if (currentLayer === 'CROP TYPE') {
    {
      switch (value) {
        case 1:
          return 'Other LULC';
        case 2:
          return 'Kharif crop';
        case 3:
          return 'Rabi crop';
        case 4:
          return 'Summer crop';
        case 5:
          return 'Double crop';
        case 6:
          return 'Triple crop';
        case 7:
          return 'Rice–Fallow';
        case 8:
          return 'Mixed crops';
        default:
          return null;
      }
    }
  }

  /* crop_stress */
  if (currentLayer === 'CROP STRESS') {
    switch (value) {
      case 1:
        return 'No crop stress';
      case 2:
        return 'Mild stress';
      case 3:
        return 'Moderate stress';
      case 4:
        return 'Severe stress';
      case 5:
        return 'Cropland/cloud';
      case 6:
        return 'Water bodies';
      case 7:
        return 'Other LULC';
      default:
        return null;
    }
  }

  /* flooded_paddy */
  if (currentLayer === 'FLOODED PADDY') {
    switch (value) {
      case 1:
        return 'Floodwater';
      case 2:
      case 3:
        return 'Paddy';
      default:
        return null;
    }
  }

  return null;
}

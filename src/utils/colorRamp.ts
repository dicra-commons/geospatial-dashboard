/**
 * Color Index Mapping for Environmental and Meteorological Layers
 * Based on standard scientific visualization practices from IMD, Windy, UNDP, and other platforms
 */

export interface ColorRampConfig {
  colorRamp: string[];
  description?: string;
}

export const layerColorIndex: Record<string, ColorRampConfig> = {
  // VEGETATION INDICES (Category 1)

  ndvi: {
    colorRamp: [
      '#8B4513', // Brown - bare soil/no vegetation
      '#D2B48C', // Tan
      '#F4E4C1', // Light tan
      '#FFFFCC', // Light yellow
      '#C7E9B4', // Light green
      '#7FCDBB', // Aqua green
      '#41B6C4', // Cyan
      '#1D91C0', // Blue-cyan
      '#225EA8', // Blue
      '#0C2C84', // Dark blue - dense vegetation
    ],
    description:
      'Standard NDVI visualization: brown (low) to blue-green (high)',
  },

  ndvidppd: {
    colorRamp: [
      '#A50026',
      '#D73027',
      '#F46D43',
      '#FDAE61',
      '#FEE08B',
      '#FFFFBF',
      '#D9EF8B',
      '#A6D96A',
      '#66BD63',
      '#1A9850',
      '#006837',
    ],
    description: 'DPPD NDVI: red (low) to green (high)',
  },

  ndre: {
    colorRamp: [
      '#FFFFE5',
      '#F7FCB9',
      '#D9F0A3',
      '#ADDD8E',
      '#78C679',
      '#41AB5D',
      '#238443',
      '#006837',
      '#004529',
    ],
    description: 'Red-edge index: light to dark green',
  },

  ndmi: {
    colorRamp: [
      '#8B0000', // Dark red - dry
      '#CD5C5C', // Indian red
      '#F08080', // Light coral
      '#FFE4B5', // Moccasin
      '#FFFACD', // Lemon chiffon
      '#E0FFFF', // Light cyan
      '#AFEEEE', // Pale turquoise
      '#48D1CC', // Medium turquoise
      '#00CED1', // Dark turquoise
      '#008B8B', // Dark cyan - very moist
    ],
    description: 'Moisture index: red (dry) to cyan (moist)',
  },

  savi: {
    colorRamp: ['#D7191C', '#FDAE61', '#FFFFBF', '#ABD9E9', '#2C7BB6'],
    description: 'Soil-adjusted vegetation: red to blue',
  },

  evi: {
    colorRamp: [
      '#FFF5F0',
      '#FEE0D2',
      '#FCBBA1',
      '#FC9272',
      '#FB6A4A',
      '#EF3B2C',
      '#CB181D',
      '#A50F15',
      '#67000D',
    ],
    description: 'Enhanced vegetation: light to dark red scale',
  },

  evidppd: {
    colorRamp: [
      '#A50026',
      '#D73027',
      '#F46D43',
      '#FDAE61',
      '#FEE08B',
      '#FFFFBF',
      '#D9EF8B',
      '#A6D96A',
      '#66BD63',
      '#1A9850',
      '#006837',
    ],
    description: 'DPPD EVI: red (low) to green (high)',
  },

  lai: {
    colorRamp: [
      '#FFFFCC',
      '#C7E9B4',
      '#7FCDBB',
      '#41B6C4',
      '#1D91C0',
      '#225EA8',
      '#0C2C84',
    ],
    description: 'Leaf area index: yellow to dark blue',
  },

  laidppd: {
    colorRamp: [
      '#A50026',
      '#D73027',
      '#F46D43',
      '#FDAE61',
      '#FEE08B',
      '#FFFFBF',
      '#D9EF8B',
      '#A6D96A',
      '#66BD63',
      '#1A9850',
      '#006837',
    ],
    description: 'DPPD LAI: red to green diverging',
  },

  // CROP INDICES (Category 2)

  cropstress: {
    colorRamp: [
      '#006837', // Dark green - no stress
      '#31A354',
      '#78C679',
      '#C2E699',
      '#FFFFCC',
      '#FED976',
      '#FEB24C',
      '#FD8D3C',
      '#FC4E2A',
      '#E31A1C',
      '#B10026', // Dark red - high stress
    ],
    description: 'Crop stress: green (healthy) to red (stressed)',
  },

  cropintensity: {
    colorRamp: [
      '#F7FBFF',
      '#DEEBF7',
      '#C6DBEF',
      '#9ECAE1',
      '#6BAED6',
      '#4292C6',
      '#2171B5',
      '#08519C',
      '#08306B',
    ],
    description: 'Crop intensity: light to dark blue',
  },

  croptype: {
    colorRamp: [
      '#8DD3C7',
      '#FFFFB3',
      '#BEBADA',
      '#FB8072',
      '#80B1D3',
      '#FDB462',
      '#B3DE69',
      '#FCCDE5',
      '#D9D9D9',
      '#BC80BD',
    ],
    description: 'Crop type classification: categorical colors',
  },

  cropland: {
    colorRamp: [
      '#FFFFFF', // White - no cropland
      '#FFF7BC',
      '#FEE391',
      '#FEC44F',
      '#FE9929',
      '#EC7014',
      '#CC4C02',
      '#8C2D04', // Dark orange - intensive cropland
    ],
    description: 'Cropland: white to dark orange',
  },

  // SOIL INDICES (Category 3)

  bsi: {
    colorRamp: [
      '#543005',
      '#8C510A',
      '#BF812D',
      '#DFC27D',
      '#F6E8C3',
      '#F5F5F5',
      '#C7EAE5',
      '#80CDC1',
      '#35978F',
      '#01665E',
      '#003C30',
    ],
    description: 'Bare soil index: brown to teal',
  },

  soilm: {
    colorRamp: [
      '#8B4513', // Saddle brown - dry soil
      '#CD853F',
      '#DEB887',
      '#F5DEB3',
      '#FFF8DC',
      '#E0FFFF',
      '#AFEEEE',
      '#87CEEB',
      '#4682B4',
      '#000080', // Navy - saturated soil
    ],
    description: 'Soil moisture: brown (dry) to blue (wet)',
  },

  soilmdppd: {
    colorRamp: [
      '#A50026',
      '#D73027',
      '#F46D43',
      '#FDAE61',
      '#FEE08B',
      '#FFFFBF',
      '#D9EF8B',
      '#A6D96A',
      '#66BD63',
      '#1A9850',
      '#006837',
    ],
    description: 'DPPD Soil moisture: red to green',
  },

  // WATER INDICES (Category 4)

  ndwi: {
    colorRamp: [
      '#8B4513', // Brown - no water
      '#D2691E',
      '#F4A460',
      '#FFE4B5',
      '#FFFACD',
      '#E0FFFF',
      '#B0E0E6',
      '#87CEEB',
      '#4682B4',
      '#0000CD',
      '#00008B', // Dark blue - water body
    ],
    description: 'Water index: brown to dark blue',
  },

  ndwidppd: {
    colorRamp: [
      '#A50026',
      '#D73027',
      '#F46D43',
      '#FDAE61',
      '#FEE08B',
      '#FFFFBF',
      '#D9EF8B',
      '#A6D96A',
      '#66BD63',
      '#1A9850',
      '#006837',
    ],
    description: 'DPPD NDWI: red to green',
  },

  mndwi: {
    colorRamp: [
      '#F7FCF5',
      '#E5F5E0',
      '#C7E9C0',
      '#A1D99B',
      '#74C476',
      '#41AB5D',
      '#238B45',
      '#006D2C',
      '#00441B',
    ],
    description: 'Modified NDWI: light to dark green for water',
  },

  // METEOROLOGICAL (Category 5 - ERA5)

  avgtemperature: {
    colorRamp: [
      '#313695', // Dark blue - very cold
      '#4575B4',
      '#74ADD1',
      '#ABD9E9',
      '#E0F3F8',
      '#FFFFBF',
      '#FEE090',
      '#FDAE61',
      '#F46D43',
      '#D73027',
      '#A50026', // Dark red - very hot
    ],
    description: 'Temperature: blue (cold) to red (hot)',
  },

  avgpressure: {
    colorRamp: [
      '#9E0142',
      '#D53E4F',
      '#F46D43',
      '#FDAE61',
      '#FEE08B',
      '#E6F598',
      '#ABDDA4',
      '#66C2A5',
      '#3288BD',
      '#5E4FA2',
    ],
    description: 'Pressure: purple (low) to red-blue (high)',
  },

  avgrelhumidity: {
    colorRamp: [
      '#8B4513', // Brown - dry
      '#D2691E',
      '#F4A460',
      '#FFE4B5',
      '#FFFACD',
      '#E0FFFF',
      '#B0E0E6',
      '#87CEEB',
      '#4682B4',
      '#1E90FF',
      '#0000CD', // Blue - humid
    ],
    description: 'Humidity: brown (dry) to blue (humid)',
  },

  totprecipitation: {
    colorRamp: [
      '#FFFFFF', // White - no rain
      '#E0F0FF',
      '#B3D9FF',
      '#80C0FF',
      '#4DA6FF',
      '#1A8CFF',
      '#0066CC',
      '#004C99',
      '#003366',
      '#001A33', // Dark blue - heavy rain
    ],
    description: 'Precipitation: white to dark blue (IMD style)',
  },

  lst: {
    colorRamp: [
      '#0D0887', // Purple - very cold
      '#5302A3',
      '#8B0AA5',
      '#B83289',
      '#DB5C68',
      '#F48849',
      '#FEBC2A',
      '#F0F921', // Yellow - very hot
    ],
    description: 'Land surface temperature: viridis-like purple to yellow',
  },

  lstdppd: {
    colorRamp: [
      '#A50026',
      '#D73027',
      '#F46D43',
      '#FDAE61',
      '#FEE08B',
      '#FFFFBF',
      '#D9EF8B',
      '#A6D96A',
      '#66BD63',
      '#1A9850',
      '#006837',
    ],
    description: 'DPPD LST: red to green',
  },

  // ATMOSPHERIC (Category 6 - Sentinel 5P)

  no2: {
    colorRamp: [
      '#FFFFCC', // Light yellow - low
      '#FFEDA0',
      '#FED976',
      '#FEB24C',
      '#FD8D3C',
      '#FC4E2A',
      '#E31A1C',
      '#BD0026',
      '#800026', // Dark red - high pollution
    ],
    description: 'NO2: yellow to dark red (pollution scale)',
  },

  no2dppd: {
    colorRamp: [
      '#A50026',
      '#D73027',
      '#F46D43',
      '#FDAE61',
      '#FEE08B',
      '#FFFFBF',
      '#D9EF8B',
      '#A6D96A',
      '#66BD63',
      '#1A9850',
      '#006837',
    ],
    description: 'DPPD NO2: red to green',
  },

  o3: {
    colorRamp: [
      '#F7FCF5',
      '#E5F5E0',
      '#C7E9C0',
      '#A1D99B',
      '#74C476',
      '#41AB5D',
      '#238B45',
      '#006D2C',
      '#00441B',
    ],
    description: 'Ozone: light to dark green',
  },

  ch4: {
    colorRamp: [
      '#FFF7EC',
      '#FEE8C8',
      '#FDD49E',
      '#FDBB84',
      '#FC8D59',
      '#EF6548',
      '#D7301F',
      '#B30000',
      '#7F0000',
    ],
    description: 'Methane: light orange to dark red',
  },

  hcho: {
    colorRamp: ['#FFFFD4', '#FED98E', '#FE9929', '#D95F0E', '#993404'],
    description: 'Formaldehyde: yellow to brown',
  },

  cloud: {
    colorRamp: [
      '#084594', // Dark blue - clear sky
      '#2171B5',
      '#4292C6',
      '#6BAED6',
      '#9ECAE1',
      '#C6DBEF',
      '#DEEBF7',
      '#F7FBFF', // White - full cloud
    ],
    description: 'Cloud fraction: blue (clear) to white (cloudy)',
  },

  co: {
    colorRamp: ['#FFFFB2', '#FECC5C', '#FD8D3C', '#F03B20', '#BD0026'],
    description: 'Carbon monoxide: yellow to dark red',
  },

  aeri: {
    colorRamp: [
      '#FFFFFF', // White - no aerosol
      '#FFF5EB',
      '#FEE6CE',
      '#FDD0A2',
      '#FDAE6B',
      '#FD8D3C',
      '#F16913',
      '#D94801',
      '#A63603',
      '#7F2704', // Dark brown - heavy aerosol
    ],
    description: 'Aerosol index: white to dark brown',
  },

  so2: {
    colorRamp: [
      '#F0F0F0',
      '#D9D9D9',
      '#BDBDBD',
      '#969696',
      '#737373',
      '#525252',
      '#252525',
    ],
    description: 'Sulfur dioxide: light to dark gray',
  },

  // DEMOGRAPHIC (Category 7)

  population: {
    colorRamp: [
      '#FFFFD4', // Light yellow - low population
      '#FED98E',
      '#FE9929',
      '#EC7014',
      '#CC4C02',
      '#993404',
      '#662506', // Dark brown - high population
    ],
    description: 'Population density: yellow to dark brown',
  },

  rwi: {
    colorRamp: [
      '#D73027', // Red - low wealth
      '#F46D43',
      '#FDAE61',
      '#FEE08B',
      '#FFFFBF',
      '#D9EF8B',
      '#A6D96A',
      '#66BD63',
      '#1A9850',
      '#006837', // Green - high wealth
    ],
    description: 'Relative wealth index: red (poor) to green (wealthy)',
  },

  // INFRASTRUCTURE (Category 8)

  warehouse: {
    colorRamp: ['#8DD3C7', '#FFFFB3', '#BEBADA', '#FB8072', '#80B1D3'],
    description: 'Warehouse locations: categorical',
  },

  coldstorage: {
    colorRamp: [
      '#4575B4', // Blue shades for cold storage
      '#74ADD1',
      '#ABD9E9',
      '#E0F3F8',
    ],
    description: 'Cold storage facilities: blue spectrum',
  },

  // LAND USE (Category 10)

  lulc: {
    colorRamp: [
      '#419BDF', // Water
      '#397D49', // Trees
      '#88B053', // Grass
      '#7A87C6', // Flooded vegetation
      '#E49635', // Crops
      '#DFC35A', // Shrub
      '#C4281B', // Built area
      '#A59B8F', // Bare ground
      '#B39FE1', // Snow/ice
    ],
    description: 'Land use land cover: standard classification colors',
  },

  // FIRE & EVENTS

  fireevents: {
    colorRamp: [
      '#FFFFE0', // Light yellow - low intensity
      '#FFFF00',
      '#FFD700',
      '#FFA500',
      '#FF8C00',
      '#FF4500',
      '#FF0000',
      '#DC143C',
      '#8B0000', // Dark red - high intensity
    ],
    description: 'Fire events: yellow to dark red',
  },

  // GENERIC/TEST LAYERS

  L1: {
    colorRamp: [
      '#fafa6e',
      '#bdea75',
      '#86d780',
      '#54c18a',
      '#23aa8f',
      '#00918d',
      '#007882',
      '#1f5f70',
      '#2a4858',
    ],
    description: 'Layer 1: teal gradient',
  },

  L2: {
    colorRamp: [
      '#FFFFCC',
      '#C7E9B4',
      '#7FCDBB',
      '#41B6C4',
      '#2C7FB8',
      '#253494',
    ],
    description: 'Layer 2: yellow-blue sequential',
  },
};

/**
 * Get color ramp for a specific layer
 * @param layerId - The layer identifier
 * @returns Color ramp array or default gradient
 */
export const getColorRamp = (layerId: string): string[] => {
  return (
    layerColorIndex[layerId]?.colorRamp || [
      '#FFFFCC',
      '#C7E9B4',
      '#7FCDBB',
      '#41B6C4',
      '#1D91C0',
      '#225EA8',
      '#0C2C84',
    ]
  );
};

/**
 * Get color ramp configuration for a specific layer
 * @param layerId - The layer identifier
 * @returns Full color ramp configuration
 */
export const getColorRampConfig = (layerId: string): ColorRampConfig => {
  return (
    layerColorIndex[layerId] || {
      colorRamp: getColorRamp(layerId),
      description: 'Default color ramp',
    }
  );
};

export default layerColorIndex;

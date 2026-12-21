export const categories = [
  { id: 1, name: 'Vegetation' },
  { id: 2, name: 'Crop' },
  { id: 3, name: 'Soil' },
  { id: 4, name: 'Water' },
  { id: 5, name: 'Weather' },
  { id: 6, name: 'Environmental' },
  { id: 7, name: 'Socio-Economic' },
  { id: 8, name: 'Infrastructure' },
  { id: 9, name: 'Analytical' },
  { id: 10, name: 'Misc.' },
];

export const layerNames = {
  vegetation: [
    { layer_id: 'ndvi' },
    { layer_id: 'ndre' },
    { layer_id: 'ndmi' },
    { layer_id: 'savi' },
    { layer_id: 'evi' },
  ],

  crop: [
    { layer_id: 'crop_stress' },
    { layer_id: 'crop_type' },
    { layer_id: 'cropland' },
    { layer_id: 'cropintensity' },
  ],

  soil: [{ layer_id: 'bsi' }, { layer_id: 'soilm' }],

  water: [{ layer_id: 'mndwi' }, { layer_id: 'ndwi' }],

  weather: [
    { layer_id: 'lst' },
    { layer_id: 'avgtemperature' },
    { layer_id: 'avgpressure' },
    { layer_id: 'avghumidity' },
    { layer_id: 'totprecipitation' },
  ],

  socio_economic: [
    { layer_id: 'population' },
    { layer_id: 'rwi' },
    { layer_id: 'popdensity' },
  ],

  environmental: [
    { layer_id: 'no2' },
    { layer_id: 'o3' },
    { layer_id: 'ch4' },
    { layer_id: 'hcho' },
    { layer_id: 'cloud' },
    { layer_id: 'co' },
    { layer_id: 'aeri' },
    { layer_id: 'so2' },
    { layer_id: 'fireevents' },
  ],

  infrastructure: [{ layer_id: 'warehouses' }, { layer_id: 'coldstorage' }],

  analytical: [
    { layer_id: 'ndvidppd' },
    { layer_id: 'ndwidppd' },
    { layer_id: 'laidppd' },
    { layer_id: 'no2dppd' },
    { layer_id: 'lstdppd' },
    { layer_id: 'soilmdppd' },
    { layer_id: 'evidppd' },
  ],

  misc: [{ layer_id: 'lulc' }],
};

export const layerType = ['raster', 'vector'];

export const boundaryTypes = ['district', 'subdistrict', 'custom'];

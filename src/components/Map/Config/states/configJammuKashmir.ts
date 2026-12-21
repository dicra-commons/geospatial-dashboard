// configJammuAndKashmir.ts
import districtList from '@/components/Map/Shapefiles/districts/jk_district_boundary.json';
import mandalList from '@/components/Map/Shapefiles/subdistricts/jk_subdistrict_boundary.json';

const config = {
  state: 'Jammu and Kashmir',
  regionID: 14,
  latnew: 33.7782,
  longnew: 76.5762,
  districtList: districtList,
  mandalList: mandalList,
  NDVI_DPPD: 2,
  SOIL_M_DEV: 6,
  NO2_DPPD: 8,
  LAI_DPPD: 3,
  LST_DPPD: 7,
  PM25_DPPD: 9,
  NDWI_DPPD: 40,
  crop_type: null,
};
export default config;

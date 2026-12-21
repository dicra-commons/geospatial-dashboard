// configTripura.ts
import districtList from '@/components/Map/Shapefiles/districts/tr_district_boundary.json';
import mandalList from '@/components/Map/Shapefiles/subdistricts/tr_subdistrict_boundary.json';

const config = {
  state: 'Tripura',
  regionID: 33,
  latnew: 23.9408,
  longnew: 91.9882,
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

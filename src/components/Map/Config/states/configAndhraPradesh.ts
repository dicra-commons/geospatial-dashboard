// configAndhraPradesh.ts
import districtList from '@/components/Map/Shapefiles/districts/ap_district_boundary.json';
import mandalList from '@/components/Map/Shapefiles/subdistricts/ap_subdistrict_boundary.json';

const config = {
  state: 'Andhra Pradesh',
  regionID: 2,
  latnew: 15.9129,
  longnew: 79.74,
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

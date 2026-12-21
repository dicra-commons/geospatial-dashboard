// configAssam.ts
import districtList from '@/components/Map/Shapefiles/districts/as_district_boundary.json';
import mandalList from '@/components/Map/Shapefiles/subdistricts/as_subdistrict_boundary.json';

const config = {
  state: 'Assam',
  regionID: 4,
  latnew: 26.2006,
  longnew: 92.9376,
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

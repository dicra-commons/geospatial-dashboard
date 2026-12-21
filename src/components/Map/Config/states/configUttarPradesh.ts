// configUttarPradesh.ts
import districtList from '@/components/Map/Shapefiles/districts/up_district_boundary.json';
import mandalList from '@/components/Map/Shapefiles/subdistricts/up_subdistrict_boundary.json';

const config = {
  state: 'Uttar Pradesh',
  regionID: 34,
  latnew: 26.8467,
  longnew: 80.9462,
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

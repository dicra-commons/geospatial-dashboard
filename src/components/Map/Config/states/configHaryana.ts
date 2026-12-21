// configHaryana.ts
import districtList from '@/components/Map/Shapefiles/districts/hr_district_boundary.json';
import mandalList from '@/components/Map/Shapefiles/subdistricts/hr_subdistrict_boundary.json';

const config = {
  state: 'Haryana',
  regionID: 12,
  latnew: 29.0588,
  longnew: 76.0856,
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

// configGoa.ts
import districtList from '@/components/Map/Shapefiles/districts/ga_district_boundary.json';
import mandalList from '@/components/Map/Shapefiles/subdistricts/ga_subdistrict_boundary.json';

const config = {
  state: 'Goa',
  regionID: 10,
  latnew: 15.2993,
  longnew: 74.124,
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

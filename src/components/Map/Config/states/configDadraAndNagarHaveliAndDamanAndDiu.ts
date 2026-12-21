// configDadraAndNagarHaveliAndDamanAndDiu.ts
import districtList from '@/components/Map/Shapefiles/districts/dn_district_boundary.json';
import mandalList from '@/components/Map/Shapefiles/subdistricts/dn_subdistrict_boundary.json';

const config = {
  state: 'Dadra and Nagar Haveli and Daman and Diu',
  regionID: 8,
  latnew: 20.3974,
  longnew: 72.8328,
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

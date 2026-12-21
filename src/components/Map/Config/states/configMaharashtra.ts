import districtList from '@/components/Map/Shapefiles/districts/mh_district_boundary.json';
import mandalList from '@/components/Map/Shapefiles/subdistricts/mh_subdistrict_boundary.json';

const config = {
  state: 'Maharashtra',
  regionID: 21,
  stateImage: '',
  latnew: 19.7515,
  longnew: 75.7139,
  // locpointerltlng: [60.732421875, 80.67555881973475],
  // loaderlatvector: 19.29,
  // loaderlngvector: 75.59,
  // loaderlatraster: 19.29,
  // loaderlngraster: 75.59,
  districtList: districtList,
  mandalList: mandalList,
  NDVI_DPPD: 19,
  SOIL_M_DEV: 62,
  NO2_DPPD: 105,
  LAI_DPPD: 27,
  LST_DPPD: 58,
  PM25_DPPD: 54,
  NDWI_DPPD: 66,
};
export default config;

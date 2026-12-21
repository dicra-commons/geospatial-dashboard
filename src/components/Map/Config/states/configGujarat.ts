import districtList from '@/components/Map/Shapefiles/districts/gj_district_boundary.json';
import mandalList from '@/components/Map/Shapefiles/subdistricts/gj_subdistrict_boundary.json';

const config = {
  state: 'Gujarat',
  regionID: 11,
  stateImage: '',
  latnew: 22.67,
  longnew: 71.57,
  // locpointerltlng: [60.732421875, 80.67555881973475],
  // loaderlatvector: 22.66,
  // loaderlngvector: 71.8,
  // loaderlatraster: 22.66,
  // loaderlngraster: 71.8,
  districtList: districtList,
  mandalList: mandalList,

  NDVI_DPPD: 23,
  SOIL_M_DEV: 50,
  NO2_DPPD: 106,
  LAI_DPPD: 29,
  LST_DPPD: 51,
  PM25_DPPD: 108,
  NDWI_DPPD: 49,
};
export default config;

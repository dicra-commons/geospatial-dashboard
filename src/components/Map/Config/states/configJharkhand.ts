import districtList from '@/components/Map/Shapefiles/districts/jh_district_boundary.json';
import mandalList from '@/components/Map/Shapefiles/subdistricts/jh_subdistrict_boundary.json';

const config = {
  state: 'Jharkhand',
  regionID: 15,
  stateImage: '',
  latnew: 23.344315,
  longnew: 85.296013,
  // locpointerltlng: [60.732421875, 80.67555881973475],
  // loaderlatvector: 23.4,
  // loaderlngvector: 85.14,
  // loaderlatraster: 23.4,
  // loaderlngraster: 85.14,
  districtList: districtList,
  mandalList: mandalList,
  NDVI_DPPD: 22,
  SOIL_M_DEV: 63,
  NO2_DPPD: 84,
  LAI_DPPD: 28,
  LST_DPPD: 59,
  PM25_DPPD: 55,
  NDWI_DPPD: 67,
};
export default config;

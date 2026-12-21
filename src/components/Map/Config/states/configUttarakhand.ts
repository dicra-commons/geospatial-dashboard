import districtList from '@/components/Map/Shapefiles/districts/ut_district_boundary.json';
import mandalList from '@/components/Map/Shapefiles/subdistricts/ut_subdistrict_boundary.json';

const config = {
  state: 'Uttarakhand',
  regionID: 35,
  stateImage: '',
  latnew: 30.321989,
  longnew: 79.195412,
  // locpointerltlng: [60.732421875, 80.67555881973475],
  // loaderlatvector: 30.24,
  // loaderlngvector: 79.07,
  // loaderlatraster: 30.24,
  // loaderlngraster: 79.07,
  districtList: districtList,
  mandalList: mandalList,
  NDVI_DPPD: 18,
  SOIL_M_DEV: 61,
  NO2_DPPD: 82,
  LAI_DPPD: 26,
  LST_DPPD: 57,
  PM25_DPPD: 53,
  NDWI_DPPD: 65,
};
export default config;

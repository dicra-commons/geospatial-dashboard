// import img from '../../../assets/images/telangana.png';
import districtList from '@/components/Map/Shapefiles/districts/ts_district_boundary.json';
import mandalList from '@/components/Map/Shapefiles/subdistricts/ts_subdistrict_boundary.json';

const config = {
  state: 'Telangana',
  regionID: 32,
  // stateImage: img,
  latnew: 18.1124,
  longnew: 79.0193,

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

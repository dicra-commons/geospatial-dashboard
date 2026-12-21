/* eslint-disable @typescript-eslint/no-explicit-any */
import ApiHelper from './ApiHelper';

export const getAllRegions = () => {
  return ApiHelper.get(`${import.meta.env.VITE_REACT_API_URL}getallregion`);
};

export const getAllLayersConfig = (data: any) => {
  return ApiHelper.get(
    `${import.meta.env.VITE_REACT_API_URL}getlayerconfig?region_id=${data?.region_id}`,
  );
};

export const getRasterURL = (data: any) => {
  return ApiHelper.postWithData(
    `${import.meta.env.VITE_REACT_API_URL}getrastorurl`,
    data,
  );
};

export const getVectorURL = (data: any) => {
  return ApiHelper.getWithHeadersAndData(
    `${import.meta.env.VITE_REACT_API_URL}currentvector?state_name=${
      data.state_name
    }&layer_id=${data.layer_id}&admbound=${data.admbound}`,
    data,
  );
};

export const getTrendForVector = (data: any) => {
  return ApiHelper.postWithData(
    `${import.meta.env.VITE_REACT_API_URL}gettrendzarr`,
    data,
  );
};

export const getTrendForRaster = (data: any) => {
  return ApiHelper.postWithData(
    `${import.meta.env.VITE_REACT_API_URL}gettpointrendzarr`,
    data,
  );
};

export const getRankOfDistrict = (data: any) => {
  return ApiHelper.getWithData(
    `${import.meta.env.VITE_REACT_API_URL}districts-rank?name=${
      data?.name
    }&layer_name=${data.layer_name}`,
  );
};

export const getRankOfSubDistrict = (data: any) => {
  return ApiHelper.getWithData(
    `${import.meta.env.VITE_REACT_API_URL}subdistricts-rank?name=${
      data?.name
    }&layer_name=${data.layer_name}`,
  );
};

export const getRankingIndex = (data: any) => {
  return ApiHelper.postWithData(
    `${import.meta.env.VITE_REACT_API_URL}rankings`,
    data,
  );
};

export const getStatForCustomShape = (data: any) => {
  return ApiHelper.postWithData(
    `${import.meta.env.VITE_REACT_API_URL}getzstat`,
    data,
  );
};

export const getLatestDate = (data: any) => {
  return ApiHelper.getWithData(
    `${import.meta.env.VITE_REACT_API_URL}getlatestdate?relationship_id=${data}`,
  );
};

export const getLayerPercentage = (data: any) => {
  return ApiHelper.postWithData(
    `${import.meta.env.VITE_REACT_API_URL}getlayerpercentage`,
    data,
  );
};

export const getLULCPercentage = (data: any) => {
  return ApiHelper.postWithData(
    `${import.meta.env.VITE_REACT_API_URL}getlulcareapercentage`,
    data,
  );
};

export const getAvailableDatesForLayers = (data: any) => {
  return ApiHelper.postWithData(
    `${import.meta.env.VITE_REACT_API_URL}getblobdate`,
    data,
  );
};

export const getAvailableLayersForCompare = (data: any) => {
  return ApiHelper.postWithData(
    `${import.meta.env.VITE_REACT_API_URL}getcompairurl`,
    data,
  );
};
export const getCropFire = (data: any) => {
  return ApiHelper.postWithData(
    `${import.meta.env.VITE_REACT_API_URL}cropfire`,
    data,
  );
};

export const getWareHouse = (data: any) => {
  return ApiHelper.postWithData(
    `${import.meta.env.VITE_REACT_API_URL}warehouses`,
    data,
  );
};

export const getColdStorage = (data: any) => {
  return ApiHelper.postWithData(
    `${import.meta.env.VITE_REACT_API_URL}coldstorage`,
    data,
  );
};

export const getCropFireLatestPoint = (data: any) => {
  return ApiHelper.postWithData(
    `${import.meta.env.VITE_REACT_API_URL}cropfiregetpoint`,
    data,
  );
};

export const getCropFireLatestTrend = (data: any) => {
  return ApiHelper.postWithData(
    `${import.meta.env.VITE_REACT_API_URL}cropfireeventstrend`,
    data,
  );
};

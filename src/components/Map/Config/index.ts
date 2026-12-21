/* eslint-disable @typescript-eslint/no-explicit-any */

const modules: any = import.meta.glob('./states/*.ts');

// Export buckets
export const configs: Record<number, any> = {};
export const districts: Record<number, any> = {};
export const mandals: Record<number, any> = {};
export const locDetails: Record<number, any> = {};

const regionToPathMap: Record<number, string> = {
  1: './states/configAndamanNicobar.ts',
  2: './states/configAndhraPradesh.ts',
  3: './states/configArunachalPradesh.ts',
  4: './states/configAssam.ts',
  5: './states/configBihar.ts',
  6: './states/configChandigarh.ts',
  7: './states/configChattisgarh.ts',
  8: './states/configDadraAndNagarHaveliAndDamanAndDiu.ts',
  9: './states/configDelhi.ts',
  10: './states/configGoa.ts',
  11: './states/configGujarat.ts',
  12: './states/configHaryana.ts',
  13: './states/configHimachalPradesh.ts',
  14: './states/configJammuKashmir.ts',
  15: './states/configJharkhand.ts',
  16: './states/configKarnataka.ts',
  17: './states/configKerala.ts',
  18: './states/configLadakh.ts',
  19: './states/configLakshadweep.ts',
  20: './states/configMadhyaPradesh.ts',
  21: './states/configMaharashtra.ts',
  22: './states/configManipur.ts',
  23: './states/configMeghalaya.ts',
  24: './states/configMizoram.ts',
  25: './states/configNagaland.ts',
  26: './states/configOdisha.ts',
  27: './states/configPuducherry.ts',
  28: './states/configPunjab.ts',
  29: './states/configRajasthan.ts',
  30: './states/configSikkim.ts',
  31: './states/configTamilNadu.ts',
  32: './states/configTelangana.ts',
  33: './states/configTripura.ts',
  34: './states/configUttarPradesh.ts',
  35: './states/configUttarakhand.ts',
  36: './states/configWestBengal.ts',
};

export const loadConfigForRegion = async (id: number) => {
  if (configs[id]) {
    return configs[id];
  }

  const path = regionToPathMap[id];
  if (!path) {
    console.error(`No config path mapped for region ID: ${id}`);
    return null;
  }

  const loadFn = modules[path];
  if (!loadFn) {
    console.error(`Module function not found for path: ${path}`);
    return null;
  }

  try {
    const mod = await loadFn();
    const cfg = mod.default;

    if (!cfg) {
      console.error(`Module default export not found for path: ${path}`);
      return null;
    }

    // Extract PERSISTED CONFIG ONLY
    configs[id] = {
      state: cfg.state,
      regionID: cfg.regionID,
      stateImg: cfg.stateImg || null,

      NDVI_DPPD: cfg.NDVI_DPPD,
      SOIL_M_DEV: cfg.SOIL_M_DEV,
      NO2_DPPD: cfg.NO2_DPPD,
      LAI_DPPD: cfg.LAI_DPPD,
      LST_DPPD: cfg.LST_DPPD,
      PM25_DPPD: cfg.PM25_DPPD,
      NDWI_DPPD: cfg.NDWI_DPPD,
      crop_type: cfg.crop_type ?? null,
    };

    // Extract BOUNDARY FILES
    districts[id] = cfg.districtList;
    mandals[id] = cfg.mandalList;

    // Extract LOCATION DETAILS
    locDetails[id] = {
      latnew: cfg.latnew,
      longnew: cfg.longnew,
      locpointerltlng: cfg.locpointerltlng,

      loaderlatvector: cfg.loaderlatvector,
      loaderlngvector: cfg.loaderlngvector,
      loaderlatraster: cfg.loaderlatraster,
      loaderlngraster: cfg.loaderlngraster,
    };

    return configs[id];
  } catch (error) {
    console.error(`Error loading state config from path: ${path}`, error);
    return null;
  }
};

// Export utilities
export const getConfig = (id: number) => configs[id] || null;
export const getDistrictList = (id: number) => districts[id] || null;
export const getMandalList = (id: number) => mandals[id] || null;
export const getLocDetails = (id: number) => locDetails[id] || null;

// Default export if needed
export default {
  getConfig,
  getDistrictList,
  getMandalList,
  getLocDetails,
  loadConfigForRegion,
};


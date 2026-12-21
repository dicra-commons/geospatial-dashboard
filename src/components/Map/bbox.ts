// export const stateBBox: Record<string, [number, number, number, number]> = {
//   ANDAMANNICOBAR: [92.15, 6.75, 94.0, 14.75],
//   ANDHRAPRADESH: [76.75, 12.6, 84.75, 19.4],
//   ARUNACHALPRADESH: [91.45, 26.0, 97.5, 29.5],
//   ASSAM: [89.7, 24.1, 96.0, 27.0],
//   BIHAR: [83.3, 24.3, 88.1, 27.5],
//   CHANDIGARH: [76.7, 30.66, 76.89, 30.82],
//   CHHATTISGARH: [80.25, 17.7, 84.5, 24.1],
//   DADRANAGARHAVELIDAMANDIU: [72.6, 20.0, 73.0, 20.4],
//   DELHI: [76.83, 28.4, 77.35, 28.88],
//   GOA: [73.6, 14.9, 74.35, 15.8],
//   GUJARAT: [68.0, 20.1, 74.4, 24.7],
//   HARYANA: [74.5, 27.6, 77.6, 30.9],
//   HIMACHALPRADESH: [75.5, 30.0, 79.0, 33.0],
//   JAMMUKASHMIR: [72.4, 32.35, 80.3, 37.1],
//   JHARKHAND: [83.2, 21.9, 87.0, 25.3],
//   KARNATAKA: [74.0, 11.6, 78.4, 18.5],
//   KERALA: [74.85, 8.15, 77.4, 12.7],
//   LADAKH: [75.6, 32.0, 80.5, 35.6],
//   LAKSHADWEEP: [72.6, 8.0, 73.8, 12.45],
//   MADHYAPRADESH: [74.0, 21.0, 82.0, 26.9],
//   MAHARASHTRA: [72.6, 15.6, 80.9, 22.1],
//   MANIPUR: [93.0, 23.8, 94.8, 25.7],
//   MEGHALAYA: [89.8, 25.0, 92.8, 26.6],
//   MIZORAM: [92.25, 21.8, 93.5, 24.6],
//   NAGALAND: [93.25, 25.2, 95.1, 27.0],
//   ODISHA: [81.45, 17.8, 87.5, 22.8],
//   PUDUCHERRY: [79.6, 11.7, 79.9, 12.1],
//   PUNJAB: [73.8, 29.5, 76.9, 32.5],
//   RAJASTHAN: [69.3, 23.3, 78.2, 30.3],
//   SIKKIM: [88.0, 27.1, 88.9, 28.2],
//   TAMILNADU: [76.1, 8.0, 80.3, 13.5],
//   TELANGANA: [77.1, 15.9, 81.3, 19.9],
//   TRIPURA: [91.0, 22.8, 92.7, 24.5],
//   UTTARPRADESH: [77.1, 23.8, 84.4, 30.4],
//   UTTARAKHAND: [77.5, 28.7, 81.0, 31.5],
//   WESTBENGAL: [85.8, 21.5, 89.9, 27.2],
// };

import { stateBounds } from './stateBound';

export const stateBBox: Record<string, [number, number, number, number]> = {
  ANDAMANNICOBAR: [92.15, 6.75, 94.0, 14.75],
  'ANDAMAN AND NICOBAR ISLANDS': [92.15, 6.75, 94.0, 14.75],
  'ANDAMAN & NICOBAR': [92.0, 6.5, 94.5, 13.0],
  ANDHRAPRADESH: [76.75, 12.6, 84.75, 19.4],
  'ANDHRA PRADESH': [76.75, 12.6, 84.75, 19.4],
  ARUNACHALPRADESH: [91.45, 26.0, 97.5, 29.5],
  'ARUNACHAL PRADESH': [91.45, 26.0, 97.5, 29.5],
  ASSAM: [89.7, 24.1, 96.0, 27.0],
  BIHAR: [83.3, 24.3, 88.1, 27.5],
  CHANDIGARH: [76.7, 30.66, 76.89, 30.82],
  CHHATTISGARH: [80.25, 17.7, 84.5, 24.1],
  DADRANAGARHAVELIDAMANDIU: [72.6, 20.0, 73.0, 20.4],
  'DADRA AND NAGAR HAVELI & DAMAN AND DIU': [72.6, 20.0, 73.0, 20.4],
  'DADRA,NAGAR HAVELI,DAMAN & DIU': [68.3, 20.0, 73.0, 21.8],
  DELHI: [76.83, 28.4, 77.35, 28.88],
  GOA: [73.6, 14.9, 74.35, 15.8],
  GUJARAT: [68.0, 20.1, 74.4, 24.7],
  HARYANA: [74.5, 27.6, 77.6, 30.9],
  HIMACHALPRADESH: [75.5, 30.0, 79.0, 33.0],
  'HIMACHAL PRADESH': [75.5, 30.0, 79.0, 33.0],
  JAMMUKASHMIR: [72.4, 32.35, 80.3, 37.1],
  'JAMMU AND KASHMIR': [72.4, 32.35, 80.3, 37.1],
  'JAMMU & KASHMIR': [72.6, 32.5, 80.0, 37.3],
  JHARKHAND: [83.2, 21.9, 87.0, 25.3],
  KARNATAKA: [74.0, 11.6, 78.4, 18.5],
  KERALA: [74.85, 8.15, 77.4, 12.7],
  LADAKH: [75.6, 32.0, 80.5, 35.6],
  LAKSHADWEEP: [72.6, 8.0, 73.8, 12.45],
  MADHYAPRADESH: [74.0, 21.0, 82.0, 26.9],
  'MADHYA PRADESH': [74.0, 21.0, 82.0, 26.9],
  MAHARASHTRA: [72.6, 15.6, 80.9, 22.1],
  MANIPUR: [93.0, 23.8, 94.8, 25.7],
  MEGHALAYA: [89.8, 25.0, 92.8, 26.6],
  MIZORAM: [92.25, 21.8, 93.5, 24.6],
  NAGALAND: [93.25, 25.2, 95.1, 27.0],
  ODISHA: [81.45, 17.8, 87.5, 22.8],
  PUDUCHERRY: [79.6, 11.7, 79.9, 12.1],
  PUNJAB: [73.8, 29.5, 76.9, 32.5],
  RAJASTHAN: [69.3, 23.3, 78.2, 30.3],
  SIKKIM: [88.0, 27.1, 88.9, 28.2],
  TAMILNADU: [76.1, 8.0, 80.3, 13.5],
  'TAMIL NADU': [76.1, 8.0, 80.3, 13.5],
  TELANGANA: [77.1, 15.9, 81.3, 19.9],
  TRIPURA: [91.0, 22.8, 92.7, 24.5],
  UTTARPRADESH: [77.1, 23.8, 84.4, 30.4],
  'UTTAR PRADESH': [77.1, 23.8, 84.4, 30.4],
  UTTARAKHAND: [77.5, 28.7, 81.0, 31.5],
  WESTBENGAL: [85.8, 21.5, 89.9, 27.2],
  'WEST BENGAL': [85.8, 21.5, 89.9, 27.2],
};

/**
 * Returns bounds [min_lon, min_lat, max_lon, max_lat] for any region/state name format
 */
export function getStateBounds(
  region?: string | null,
): [number, number, number, number] | null {
  if (!region) return null;
  const rawUpper = region.toUpperCase();
  if (stateBBox[rawUpper]) return stateBBox[rawUpper];
  if (stateBounds[rawUpper]) return stateBounds[rawUpper];

  const normalized = rawUpper.replace(/[^A-Z0-9]/g, '');
  for (const [key, bbox] of Object.entries(stateBBox)) {
    if (key.toUpperCase().replace(/[^A-Z0-9]/g, '') === normalized) return bbox;
  }
  for (const [key, bounds] of Object.entries(stateBounds)) {
    if (key.toUpperCase().replace(/[^A-Z0-9]/g, '') === normalized)
      return bounds;
  }
  return null;
}

/**
 * Exact bounding box of the India basemap [min_lon, min_lat, max_lon, max_lat]
 * Used as maxBounds across all MapLibre map views to restrict panning/scrolling
 * strictly within the rendered basemap extent.
 */
// export const BASEMAP_BOUNDS: [number, number, number, number] = [
//   65.742188, 3.250209, 99.228516, 37.788081,
// ];

export const BASEMAP_BOUNDS: [number, number, number, number] = [
  37.617188, -3.689055, 124.453125, 44.713308
];

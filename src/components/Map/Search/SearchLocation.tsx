/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from '@/components/ui/popover';
import { MapPin, X, AlertCircle } from 'lucide-react';

import { selectBoundaryFormat } from '@/redux/slices/drawerSlice';
import {
  selectSelectedRegion,
  selectSelectedRegionId,
} from '@/redux/slices/statesSlice';
import {
  setSelectedDistrictFromSearch,
  setSelectedMandalFromSearch,
  setSelectedOsmLocation,
  selectSelectedOsmLocation,
} from '@/redux/slices/unsavedSlices';
import { validStates } from '@/layout/validStates';
import { getStateBounds } from '../bbox';

// Types
export interface RankedLocation {
  name: string;
  lat: string;
  lon: string;
  display_name: string;
  type: string;
  boundingbox: string[];
  score?: number;
  class?: string;
  address?: any;
}

interface SearchLocationProps {
  /**
   * true  (default) to show ALL OSM results: shops, amenities, roads, POIs,
   *                    buildings, schools, hospitals, everything returns.
   * false to show ONLY administrative/boundary results:
   *                    districts, sub-districts, villages, panchayats, blocks, wards.
   */
  showAllTypes?: boolean;
}

// State Short Names Mapping
const STATE_SHORT_NAME_MAP: Record<string, string> = {
  andamannicobar: 'ANDAMAN AND NICOBAR ISLANDS',
  andhrapradesh: 'ANDHRA PRADESH',
  arunachalpradesh: 'ARUNACHAL PRADESH',
  assam: 'ASSAM',
  bihar: 'BIHAR',
  chandigarh: 'CHANDIGARH',
  chhattisgarh: 'CHHATTISGARH',
  delhi: 'DELHI',
  dadranagarhavelidamandiu: 'DADRA AND NAGAR HAVELI & DAMAN AND DIU',
  goa: 'GOA',
  gujarat: 'GUJARAT',
  himachalpradesh: 'HIMACHAL PRADESH',
  haryana: 'HARYANA',
  jharkhand: 'JHARKHAND',
  jammukashmir: 'JAMMU AND KASHMIR',
  karnataka: 'KARNATAKA',
  kerala: 'KERALA',
  ladakh: 'LADAKH',
  lakshadweep: 'LAKSHADWEEP',
  maharashtra: 'MAHARASHTRA',
  meghalaya: 'MEGHALAYA',
  manipur: 'MANIPUR',
  madhyapradesh: 'MADHYA PRADESH',
  mizoram: 'MIZORAM',
  nagaland: 'NAGALAND',
  odisha: 'ODISHA',
  punajab: 'PUNJAB',
  punjab: 'PUNJAB',
  puducherry: 'PUDUCHERRY',
  rajasthan: 'RAJASTHAN',
  sikkim: 'SIKKIM',
  tamilnadu: 'TAMILNADU',
  tripura: 'TRIPURA',
  telangana: 'TELANGANA',
  uttarpradesh: 'UTTAR PRADESH',
  uttarakhand: 'UTTARAKHAND',
  westbengal: 'WEST BENGAL',
};

// State Search Name Mapping (for /place/search state query param)
export const STATE_SEARCH_NAME: Record<string, string> = {
  andamannicobar: 'andaman',
  andhrapradesh: 'andhra pradesh',
  arunachalpradesh: 'arunachal pradesh',
  assam: 'assam',
  bihar: 'bihar',
  chandigarh: 'chandigarh',
  chhattisgarh: 'chhattisgarh',
  delhi: 'delhi',
  dadranagarhavelidamandiu: 'dadra',
  goa: 'goa',
  gujarat: 'gujarat',
  himachalpradesh: 'himachal pradesh',
  haryana: 'haryana',
  jharkhand: 'jharkhand',
  jammukashmir: 'Jammu & Kashmir',
  karnataka: 'karnataka',
  kerala: 'kerala',
  ladakh: 'ladakh',
  lakshadweep: 'lakshadweep',
  maharashtra: 'maharashtra',
  meghalaya: 'meghalaya',
  manipur: 'manipur',
  madhyapradesh: 'madhya pradesh',
  mizoram: 'mizoram',
  nagaland: 'nagaland',
  odisha: 'odisha',
  punajab: 'punajab',
  punjab: 'punjab',
  puducherry: 'puducherry',
  rajasthan: 'rajasthan',
  sikkim: 'sikkim',
  tamilnadu: 'tamil nadu',
  tripura: 'tripura',
  telangana: 'telangana',
  uttarpradesh: 'uttar pradesh',
  uttarakhand: 'uttarakhand',
  westbengal: 'west bengal',
};

// Admin-only whitelist (used only when showAllTypes=false)
const ADMIN_WHITELIST: { class: string; types: string[] }[] = [
  {
    class: 'boundary',
    types: ['administrative', 'civil', 'census'],
  },
  {
    class: 'place',
    types: [
      'state',
      'district',
      'county',
      'city',
      'town',
      'village',
      'hamlet',
      'suburb',
      'quarter',
      'neighbourhood',
      'borough',
      'municipality',
      'block',
    ],
  },
];

function isAdminResult(item: any): boolean {
  return ADMIN_WHITELIST.some(
    (rule) => item.class === rule.class && rule.types.includes(item.type),
  );
}

// Helper Utilities
function getPrimaryName(item: any): string {
  return (
    item.namedetails?.name ||
    item.name ||
    item.display_name?.split(',')[0] ||
    ''
  );
}

function getCandidateNames(item: any): string[] {
  const names = new Set<string>();

  if (item.name) names.add(item.name);

  if (item.display_name) {
    const parts = item.display_name.split(',');
    if (parts[0]) names.add(parts[0].trim());
  }

  if (item.namedetails) {
    if (item.namedetails.name) names.add(item.namedetails.name);
    for (const key in item.namedetails) {
      if (key === 'name' || key.startsWith('name:')) {
        const val = item.namedetails[key];
        if (typeof val === 'string' && val.trim()) {
          names.add(val.trim());
        }
      }
    }
  }

  if (item.address) {
    const addressFields = [
      'city',
      'town',
      'village',
      'municipality',
      'hamlet',
      'district',
      'county',
      'state_district',
      'state',
      'country',
      'suburb',
      'neighbourhood',
      'locality',
    ];
    for (const f of addressFields) {
      const val = item.address[f];
      if (typeof val === 'string' && val.trim()) {
        names.add(val.trim());
      }
    }
  }

  return Array.from(names);
}

// Levenshtein distance for fuzzy search spelling match
function getLevenshteinDistance(a: string, b: string): number {
  const matrix = [];
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          Math.min(
            matrix[i][j - 1] + 1, // insertion
            matrix[i - 1][j] + 1, // deletion
          ),
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

// Get string similarity score
function getFuzzyMatchScore(name: string, query: string): number {
  const nLower = name.toLowerCase();
  const qLower = query.toLowerCase();

  if (nLower === qLower) {
    return 1000;
  }

  if (nLower.startsWith(qLower)) {
    return 500;
  }

  const nWords = nLower.split(/[\s,.-]+/);
  if (nWords.some((word) => word.startsWith(qLower))) {
    return 400;
  }

  if (nLower.includes(qLower)) {
    return 200;
  }

  if (qLower.length >= 3) {
    for (const word of nWords) {
      if (word.length >= 3) {
        const dist = getLevenshteinDistance(word, qLower);
        const maxAllowedDist = qLower.length >= 5 ? 2 : 1;
        if (dist <= maxAllowedDist) {
          return 150;
        }
      }
    }
  }

  return 0;
}

function computeMatchScore(item: any, query: string): number {
  const candidates = getCandidateNames(item);
  let maxScore = 0;
  for (const cand of candidates) {
    const score = getFuzzyMatchScore(cand, query);
    if (score > maxScore) {
      maxScore = score;
    }
  }
  return maxScore;
}

function getLocationTypeAndScore(item: any): { type: string; score: number } {
  const type = (item.type || '').toLowerCase();
  const cls = (item.class || '').toLowerCase();

  if (type === 'country' || (cls === 'place' && type === 'country')) {
    return { type: 'country', score: 150 };
  }
  if (
    ['state', 'province', 'region', 'territory'].includes(type) ||
    (cls === 'place' &&
      ['state', 'province', 'region', 'territory'].includes(type))
  ) {
    return { type: 'state', score: 200 };
  }
  if (
    [
      'district',
      'county',
      'state_district',
      'subdistrict',
      'tehsil',
      'taluk',
      'mandal',
    ].includes(type) ||
    (cls === 'boundary' &&
      type === 'administrative' &&
      (item.address?.district ||
        item.address?.county ||
        item.address?.state_district))
  ) {
    return { type: 'district', score: 250 };
  }
  if (
    ['city', 'town', 'village', 'hamlet', 'municipality'].includes(type) ||
    (cls === 'place' &&
      ['city', 'town', 'village', 'hamlet', 'municipality'].includes(type))
  ) {
    return { type: 'city', score: 300 };
  }
  if (
    ['locality', 'suburb', 'neighbourhood', 'quarter', 'subdivision'].includes(
      type,
    )
  ) {
    return { type: 'locality', score: 100 };
  }
  if (
    [
      'railway_station',
      'station',
      'airport',
      'aeroway',
      'aerodrome',
      'landmark',
      'monument',
      'fort',
      'attraction',
      'tourist_attraction',
      'museum',
      'historical',
    ].includes(type) ||
    ['tourism', 'historic', 'railway', 'aeroway'].includes(cls)
  ) {
    return { type: 'landmark', score: 100 };
  }
  if (
    ['road', 'street', 'highway', 'footway', 'residential', 'service'].includes(
      type,
    ) ||
    cls === 'highway'
  ) {
    return { type: 'road', score: 50 };
  }
  if (
    [
      'building',
      'house',
      'house_number',
      'shop',
      'office',
      'amenity',
      'craft',
      'restaurant',
      'cafe',
      'hotel',
      'school',
      'hospital',
      'yes',
    ].includes(type) ||
    ['building', 'shop', 'office', 'amenity', 'craft'].includes(cls)
  ) {
    return { type: 'building', score: -200 };
  }

  return { type: type || cls || 'location', score: 0 };
}

// Persistent user click counter to prioritize commonly searched places
const clickCounts: Record<string, number> = (() => {
  try {
    const saved = localStorage.getItem('osm_search_click_counts');
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
})();

function recordClick(displayName: string) {
  try {
    clickCounts[displayName] = (clickCounts[displayName] || 0) + 1;
    localStorage.setItem(
      'osm_search_click_counts',
      JSON.stringify(clickCounts),
    );
  } catch (e) {
    console.error(e);
  }
}

// Simple debounce helper
function useDebounce<T>(value: T, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

interface SearchCacheEntry {
  results: RankedLocation[];
  outsideStateError: string | null;
}

// Global cache for results
const searchCache = new Map<string, SearchCacheEntry>();

function isItemInSelectedState(
  item: any,
  coords: { lat: number; lon: number } | null,
  stateShortName?: string | null,
): boolean {
  if (!stateShortName) {
    return true;
  }

  const clean = (s?: string | null) =>
    (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  const matchedState = validStates.find(
    (s) =>
      s.region_req_name.toLowerCase() ===
      stateShortName.toLowerCase().replace(/[^a-z0-9]/g, '') ||
      s.name.toLowerCase() === stateShortName.toLowerCase().trim(),
  );

  const targetReqName = clean(matchedState?.region_req_name || stateShortName);
  const targetFullName = clean(matchedState?.name);

  // 1. Check address.state / item.state from reverse geocode
  const itemStateRaw = item?.address?.state || item?.state;
  const itemState = clean(itemStateRaw);

  if (itemState) {
    const isTargetAndaman =
      targetReqName.includes('andaman') || targetFullName.includes('andaman');
    const isItemAndaman = itemState.includes('andaman');
    if (isTargetAndaman && isItemAndaman) {
      return true;
    }

    if (
      itemState === targetReqName ||
      itemState === targetFullName ||
      (targetFullName && itemState.includes(targetFullName)) ||
      (targetFullName && targetFullName.includes(itemState))
    ) {
      return true;
    }

    return false;
  }

  // 2. Check item.display_name if available
  if (item?.display_name) {
    const dispClean = clean(item.display_name);
    const isTargetAndaman =
      targetReqName.includes('andaman') || targetFullName.includes('andaman');
    if (isTargetAndaman && dispClean.includes('andaman')) {
      return true;
    }

    for (const s of validStates) {
      const sFullName = clean(s.name);
      const sReqName = clean(s.region_req_name);
      if (sFullName && dispClean.includes(sFullName)) {
        if (sReqName === targetReqName || sFullName === targetFullName) {
          return true;
        } else {
          return false;
        }
      }
    }

    if (
      (targetFullName && dispClean.includes(targetFullName)) ||
      (targetReqName && dispClean.includes(targetReqName))
    ) {
      return true;
    }
  }

  // 3. Fallback to bounding box check if coordinates are provided
  if (coords) {
    const bounds = getStateBounds(stateShortName);
    if (bounds) {
      const [minLon, minLat, maxLon, maxLat] = bounds;
      const insideBbox =
        coords.lat >= minLat &&
        coords.lat <= maxLat &&
        coords.lon >= minLon &&
        coords.lon <= maxLon;

      return insideBbox;
    }
  }

  return true;
}

// Detect coordinate format like "19.054999, 72.8692035" or "19.054999 72.8692035"
function parseCoordinates(input: string): { lat: number; lon: number } | null {
  const trimmed = input.trim();
  const match = trimmed.match(
    /^([-+]?\d+(?:\.\d+)?)\s*[,;\s/]\s*([-+]?\d+(?:\.\d+)?)$/,
  );
  if (!match) return null;

  const lat = parseFloat(match[1]);
  const lon = parseFloat(match[2]);

  if (isNaN(lat) || isNaN(lon)) return null;
  if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
    return { lat, lon };
  }
  return null;
}

// Reusable Hook
export function useLocationSearch(
  query: string,
  stateShortName?: string | null,
  showAllTypes = true,
) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [results, setResults] = useState<RankedLocation[]>([]);
  const [outsideStateError, setOutsideStateError] = useState<string | null>(null);

  const debouncedQuery = useDebounce(query, 450);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 3) {
      setResults([]);
      setOutsideStateError(null);
      setLoading(false);
      return;
    }

    const cacheKey = `${stateShortName || 'all'}:${showAllTypes}:${term.toLowerCase()}`;
    if (searchCache.has(cacheKey)) {
      const cached = searchCache.get(cacheKey)!;
      setResults(cached.results || []);
      setOutsideStateError(cached.outsideStateError || null);
      setLoading(false);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    }
  }, [query, stateShortName, showAllTypes]);

  useEffect(() => {
    const term = debouncedQuery.trim();
    if (term.length < 3) {
      setResults([]);
      setOutsideStateError(null);
      setLoading(false);
      return;
    }

    const cacheKey = `${stateShortName || 'all'}:${showAllTypes}:${term.toLowerCase()}`;
    if (searchCache.has(cacheKey)) {
      const cached = searchCache.get(cacheKey)!;
      setResults(cached.results || []);
      setOutsideStateError(cached.outsideStateError || null);
      setLoading(false);
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const performSearch = async () => {
      setLoading(true);
      setError(null);
      setOutsideStateError(null);

      try {
        const coords = parseCoordinates(term);

        const resolvedState = stateShortName
          ? STATE_SHORT_NAME_MAP[
          stateShortName.toLowerCase().replace(/[^a-z]/g, '')
          ] || stateShortName
          : null;

        const apiBase = import.meta.env.VITE_REACT_API_URL || '';
        const baseUrl = apiBase.replace(/\/+$/, '');

        let apiData: any;

        if (coords) {
          const reverseParams = new URLSearchParams({
            lat: String(coords.lat),
            lon: String(coords.lon),
            limit: '1',
            addressdetails: 'true',
          });

          let reverseRes = await fetch(
            `${baseUrl}/reverse?${reverseParams.toString()}`,
            {
              signal: controller.signal,
              headers: {
                'Accept-Language': 'en',
              },
            },
          );

          if (!reverseRes.ok && reverseRes.status === 404) {
            reverseRes = await fetch(
              `${baseUrl}/place/reverse?${reverseParams.toString()}`,
              {
                signal: controller.signal,
                headers: {
                  'Accept-Language': 'en',
                },
              },
            );
          }

          if (!reverseRes.ok) throw new Error(`Status ${reverseRes.status}`);
          apiData = await reverseRes.json();
        } else {
          const matchedState = stateShortName
            ? validStates.find(
              (s) =>
                s.region_req_name.toLowerCase() ===
                stateShortName.toLowerCase().replace(/[^a-z0-9]/g, '') ||
                s.name.toLowerCase() === stateShortName.toLowerCase().trim(),
            )
            : null;

          const rawStateKey = (
            matchedState?.region_req_name ||
            stateShortName ||
            ''
          )
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '');

          const selectedStateParam =
            STATE_SEARCH_NAME[rawStateKey] ||
            matchedState?.region_req_name.toLowerCase() ||
            (stateShortName ? stateShortName.toLowerCase().trim() : null);

          const params = new URLSearchParams({
            q: term,
            limit: '10',
            country_code: 'in',
          });

          if (selectedStateParam) {
            params.set('state', selectedStateParam);
          }

          const url = `${baseUrl}/place/search?${params.toString()}`;

          const response = await fetch(url, {
            signal: controller.signal,
            headers: {
              'Accept-Language': 'en',
            },
          });

          if (!response.ok) throw new Error(`Status ${response.status}`);
          apiData = await response.json();
        }

        let rawResults: any[] = [];
        if (Array.isArray(apiData)) {
          rawResults = apiData;
        } else if (apiData && Array.isArray(apiData.data)) {
          rawResults = apiData.data;
        } else if (apiData && Array.isArray(apiData.results)) {
          rawResults = apiData.results;
        } else if (apiData && Array.isArray(apiData.value)) {
          rawResults = apiData.value;
        } else if (apiData && Array.isArray(apiData.places)) {
          rawResults = apiData.places;
        } else if (
          apiData &&
          typeof apiData === 'object' &&
          (apiData.place_id || apiData.display_name || apiData.name || apiData.lat)
        ) {
          rawResults = [apiData];
        }

        if (coords && rawResults.length === 0) {
          rawResults = [
            {
              place_id: `coord_${coords.lat}_${coords.lon}`,
              name: `Location (${coords.lat.toFixed(5)}, ${coords.lon.toFixed(5)})`,
              display_name: `${coords.lat.toFixed(5)}, ${coords.lon.toFixed(5)}`,
              lat: String(coords.lat),
              lon: String(coords.lon),
              type: 'coordinate',
              class: 'place',
              boundingbox: [
                String(coords.lat - 0.01),
                String(coords.lat + 0.01),
                String(coords.lon - 0.01),
                String(coords.lon + 0.01),
              ],
            },
          ];
        }

        if (coords && stateShortName && rawResults.length > 0) {
          const inState = isItemInSelectedState(
            rawResults[0],
            coords,
            stateShortName,
          );
          if (!inState) {
            const msg = 'Location is outside the selected state';

            searchCache.set(cacheKey, {
              results: [],
              outsideStateError: msg,
            });
            setResults([]);
            setOutsideStateError(msg);
            setLoading(false);
            return;
          }
        }

        const combined = rawResults;

        const processed = combined
          .filter((item) => {
            if (coords) return true;
            const primaryName = getPrimaryName(item);
            if (!primaryName || primaryName.match(/^\d+$/)) {
              return false;
            }
            return true;
          })
          .filter((item) => {
            if (showAllTypes || coords) return true;
            return isAdminResult(item);
          })
          .map((item, index) => {
            const mainName =
              getPrimaryName(item) ||
              (coords
                ? `${coords.lat.toFixed(5)}, ${coords.lon.toFixed(5)}`
                : '');
            const matchScore = coords
              ? 1000 - index * 10
              : computeMatchScore(item, term);
            const { type, score: typeScore } = getLocationTypeAndScore(item);
            const impScore = (item.importance || 0) * 100;
            const clickBoost = (clickCounts[item.display_name] || 0) * 50;

            const isStateMatch =
              resolvedState &&
              ((item.address?.state &&
                item.address.state.toLowerCase().replace(/\s+/g, '') ===
                resolvedState.toLowerCase().replace(/\s+/g, '')) ||
                (item.state &&
                  item.state.toLowerCase().replace(/\s+/g, '') ===
                  resolvedState.toLowerCase().replace(/\s+/g, '')) ||
                (item.display_name &&
                  item.display_name
                    .toLowerCase()
                    .replace(/\s+/g, '')
                    .includes(resolvedState.toLowerCase().replace(/\s+/g, ''))));

            const stateBoost = isStateMatch ? 30 : 0;
            const totalScore =
              matchScore + typeScore + impScore + clickBoost + stateBoost;

            return {
              name: mainName,
              lat: String(item.lat ?? item.latitude ?? (coords?.lat ?? '')),
              lon: String(item.lon ?? item.longitude ?? item.lng ?? (coords?.lon ?? '')),
              display_name: item.display_name || item.name || mainName,
              type,
              boundingbox: item.boundingbox || item.bbox || [],
              score: totalScore,
              class: item.class,
              address: item.address,
            };
          });

        const seen = new Set<string>();
        const unique: RankedLocation[] = [];

        for (const item of processed) {
          const nameKey = `${item.name.toLowerCase()}_${item.type}`;
          const latVal = parseFloat(item.lat);
          const lonVal = parseFloat(item.lon);
          const latGrid = isNaN(latVal) ? 0 : Math.round(latVal * 200) / 200;
          const lonGrid = isNaN(lonVal) ? 0 : Math.round(lonVal * 200) / 200;
          const gridKey = `${latGrid}_${lonGrid}`;

          if (!seen.has(nameKey) && (latGrid === 0 || !seen.has(gridKey))) {
            seen.add(nameKey);
            if (latGrid !== 0) seen.add(gridKey);
            unique.push(item);
          }
        }

        unique.sort((a, b) => (b.score || 0) - (a.score || 0));

        const finalResults = unique.slice(0, 10);
        searchCache.set(cacheKey, {
          results: finalResults,
          outsideStateError: null,
        });
        setResults(finalResults);
        setOutsideStateError(null);
      } catch (err: any) {
        if (err.name === 'AbortError') return;
        console.error('Error fetching locations:', err);
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    performSearch();

    return () => {
      controller.abort();
    };
  }, [debouncedQuery, stateShortName, showAllTypes]);

  return { loading, error, results, outsideStateError };
}

const SearchLocation = ({ showAllTypes = true }: SearchLocationProps) => {
  const dispatch = useDispatch();

  const selectedRegionId = useSelector(selectSelectedRegionId) as number | null;
  const selectedRegion = useSelector(selectSelectedRegion) as string | null;
  const selectedBoundary = useSelector(selectBoundaryFormat) as
    | 'MANDAL'
    | 'DISTRICT'
    | null;

  const selectedOsmLocation = useSelector(selectSelectedOsmLocation);

  const [query, setQuery] = useState('');
  const [selectedFeature, setSelectedFeature] = useState<RankedLocation | null>(
    null,
  );
  const [open, setOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const triggerRef = useRef<HTMLDivElement | null>(null);

  const { loading, error, results, outsideStateError } = useLocationSearch(
    query,
    selectedRegion,
    showAllTypes,
  );

  // Sync local state with Redux state (clear when Redux is cleared)
  useEffect(() => {
    if (!selectedOsmLocation) {
      setQuery('');
      setSelectedFeature(null);
      setSelectedIndex(-1);
      setOpen(false);
    }
  }, [selectedOsmLocation]);

  // Reset indices on query or result changes
  useEffect(() => {
    setSelectedIndex(-1);
  }, [query, results]);

  // Reset on region / boundary change
  useEffect(() => {
    resetSelection();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRegionId, selectedBoundary]);

  // Keep focus on input when dropdown opens
  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 10);
      return () => clearTimeout(t);
    }
  }, [open]);

  const resetSelection = () => {
    setQuery('');
    setSelectedFeature(null);
    setOpen(false);
    setSelectedIndex(-1);
    dispatch(setSelectedOsmLocation(null));
    dispatch(setSelectedDistrictFromSearch(null));
    dispatch(setSelectedMandalFromSearch(null));
  };

  // Keyboard navigation handler
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || results.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < results.length) {
        handleSelect(results[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    }
  };

  const handleSelect = (item: RankedLocation) => {
    const mainName =
      item.name || item.display_name.split(',')[0]?.trim() || 'Unknown';
    setSelectedFeature(item);
    setQuery(mainName);
    setOpen(false);

    const district =
      item.address?.district ||
      item.address?.state_district ||
      (item.address as any)?.county ||
      (item as any).county;

    const subdistrict =
      item.address?.subdistrict ||
      item.address?.tehsil ||
      item.address?.taluk ||
      item.address?.mandal;

    dispatch(
      setSelectedOsmLocation({
        lat: parseFloat(item.lat),
        lon: parseFloat(item.lon),
        name: item.display_name,
        district,
        subdistrict,
        state_district: district,
      }),
    );

    dispatch(setSelectedDistrictFromSearch(null));
    dispatch(setSelectedMandalFromSearch(null));

    recordClick(item.display_name);
  };

  return (
    <div className="w-full relative">
      <Popover open={open && query.trim().length >= 3} onOpenChange={setOpen}>
        <PopoverAnchor asChild>
          <div ref={triggerRef} className="relative w-full">
            <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground z-10" />

            <Input
              ref={inputRef}
              value={query}
              readOnly={!!selectedFeature}
              placeholder={
                showAllTypes
                  ? 'Search Location...'
                  : 'Search district, village, panchayat...'
              }
              onChange={(e) => {
                const val = e.target.value;
                setQuery(val);
                if (val.trim().length >= 3) {
                  setSelectedFeature(null);
                  setOpen(true);
                } else {
                  if (val.trim().length === 0) {
                    resetSelection();
                  } else {
                    setSelectedFeature(null);
                    setOpen(false);
                  }
                }
              }}
              onKeyDown={handleKeyDown}
              onClick={() => {
                if (query.trim().length >= 3 && !selectedFeature) setOpen(true);
              }}
              aria-label="Search location"
              className="pl-9 pr-9 cursor-text pb-1"
            />

            {selectedFeature && (
              <button
                type="button"
                onClick={resetSelection}
                className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground z-20"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </PopoverAnchor>

        <PopoverContent
          align="start"
          sideOffset={4}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={(e) => {
            if (triggerRef.current?.contains(e.target as Node)) return;
            setOpen(false);
          }}
          className="p-1 w-[var(--radix-popover-trigger-width)] max-h-[400px] overflow-y-auto overflow-x-hidden thin-scrollbar z-50 bg-popover text-popover-foreground border shadow-md rounded-md"
        >
          {!selectedFeature && (
            <>
              {loading && (
                <div className="p-4 text-sm text-center text-muted-foreground flex items-center justify-center gap-2">
                  <span className="animate-spin inline-block w-4 h-4 border-2 border-current border-t-transparent text-primary rounded-full" />
                  Searching locations...
                </div>
              )}

              {!loading && error && (
                <div className="p-4 text-sm text-center text-destructive">
                  Error loading results. Please try again.
                </div>
              )}

              {!loading && !error && outsideStateError && (
                <div className="p-4 text-sm text-center text-amber-600 dark:text-amber-400 flex flex-col items-center justify-center gap-1.5">
                  <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
                  <span className="font-medium text-sm">
                    {outsideStateError}
                  </span>
                </div>
              )}

              {!loading && !error && !outsideStateError && results.length === 0 && (
                <div role="status" className="p-4 text-sm text-center text-muted-foreground">
                  No results found.
                </div>
              )}

              {!loading && !error && !outsideStateError && results.length > 0 && (
                <div className="flex flex-col gap-0.5">
                  {results.map((item, index) => {
                    const mainName = item.name;
                    const secondaryName = item.display_name
                      .split(',')
                      .slice(1)
                      .join(',')
                      .trim();
                    const isActive = index === selectedIndex;

                    return (
                      <div
                        key={`${item.lat}_${item.lon}_${index}`}
                        onClick={() => handleSelect(item)}
                        onMouseEnter={() => setSelectedIndex(index)}
                        className={`flex flex-col items-start w-full text-left p-2 cursor-pointer rounded-sm transition-colors ${isActive
                          ? 'bg-accent text-accent-foreground font-medium'
                          : 'hover:bg-accent focus:bg-accent'
                          }`}
                      >
                        <span className="font-medium text-sm truncate w-full">
                          {mainName}
                        </span>
                        {secondaryName && (
                          <span className="text-xs text-muted-foreground truncate w-full max-w-[280px]">
                            {secondaryName}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
};

export default SearchLocation;

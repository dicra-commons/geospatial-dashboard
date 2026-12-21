'use client';

/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useMemo, useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

import { X } from 'lucide-react';

import { selectSelectedRegionId } from '@/redux/slices/statesSlice';
import { selectBoundaryFormat } from '@/redux/slices/drawerSlice';

import { getDistrictList, getMandalList } from '@/components/Map/Config';
import {
  setSelectedDistrictFromSearch,
  setSelectedMandalFromSearch,
  selectSelectedDistrictFromSearch,
  selectSelectedMandalFromSearch,
} from '@/redux/slices/unsavedSlices';

const Search: React.FC = () => {
  const dispatch = useDispatch();
  const selectedRegionId = useSelector(selectSelectedRegionId) as number | null;
  const selectedBoundary = useSelector(selectBoundaryFormat) as string | null;

  const reduxDistrict = useSelector(selectSelectedDistrictFromSearch);
  const reduxMandal = useSelector(selectSelectedMandalFromSearch);

  const [query, setQuery] = useState('');
  const [selectedFeature, setSelectedFeature] = useState<any | null>(null);
  const [open, setOpen] = useState(false);

  const reduxSelectedFeature =
    selectedBoundary === 'MANDAL' ? reduxMandal : reduxDistrict;

  // SYNC LOCAL STATE WITH REDUX STATE
  useEffect(() => {
    if (!reduxSelectedFeature) {
      setSelectedFeature(null);
      setQuery('');
    } else {
      setSelectedFeature(reduxSelectedFeature);
    }
  }, [reduxSelectedFeature]);

  // CLEAR ON REGION OR BOUNDARY CHANGE
  useEffect(() => {
    setQuery('');
    setSelectedFeature(null);

    if (selectedBoundary === 'MANDAL') {
      dispatch(setSelectedMandalFromSearch(null));
    } else {
      dispatch(setSelectedDistrictFromSearch(null));
    }
  }, [selectedRegionId, selectedBoundary, dispatch]);

  // LOAD DISTRICTS / MANDALS
  const districts = useMemo(() => {
    if (!selectedRegionId) return null;
    return getDistrictList(selectedRegionId);
  }, [selectedRegionId]);

  const mandals = useMemo(() => {
    if (!selectedRegionId) return null;
    return getMandalList(selectedRegionId);
  }, [selectedRegionId]);

  // SELECT WHICH FEATURES TO USE
  const features: any[] = useMemo(() => {
    if (selectedBoundary === 'MANDAL') return mandals?.features ?? [];
    return districts?.features ?? [];
  }, [selectedBoundary, districts, mandals]);

  // GET READABLE NAME
  const getFeatureName = (f: any) =>
    f?.properties?.district_name ??
    f?.properties?.subdistrict_name ??
    f?.properties?.name ??
    f?.properties?.label ??
    'Unknown';

  // FILTER FEATURES
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return features;
    return features.filter((f) => getFeatureName(f).toLowerCase().includes(q));
  }, [query, features]);

  const label = selectedBoundary === 'MANDAL' ? 'Subdistrict' : 'District';

  // ON SELECT
  const handleItemClick = (feat: any) => {
    setSelectedFeature(feat);

    if (selectedBoundary === 'MANDAL') {
      dispatch(setSelectedMandalFromSearch(feat));
    } else {
      dispatch(setSelectedDistrictFromSearch(feat));
    }

    setOpen(false);
  };

  // CLEAR ACTION
  const clearSelection = () => {
    setSelectedFeature(null);
    setQuery('');

    if (selectedBoundary === 'MANDAL') {
      dispatch(setSelectedMandalFromSearch(null));
    } else {
      dispatch(setSelectedDistrictFromSearch(null));
    }
  };

  return (
    <div className="w-full relative">
      {/* Dropdown */}
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <Button className="w-full justify-between" variant="outline">
            {selectedFeature
              ? getFeatureName(selectedFeature)
              : `Select ${label}`}
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent className="w-[300px] p-2">
          <DropdownMenuLabel className="px-2">
            <div className="flex flex-col gap-2">
              <div className="text-sm font-medium">{`Search ${label}`}</div>

              <div className="relative w-full">
                <input
                  aria-label={`Search ${label}`}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Enter') e.preventDefault();
                  }}
                  className="w-full rounded border px-3 py-2 pr-8 text-sm outline-none focus:ring-2 focus:ring-ring"
                  placeholder={`Type ${label} name...`}
                />

                {/* CLEAR ICON */}
                {query || selectedFeature ? (
                  <X
                    size={16}
                    className="absolute right-2 top-2 cursor-pointer text-gray-500 hover:text-gray-700"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearSelection();
                    }}
                  />
                ) : null}
              </div>
            </div>
          </DropdownMenuLabel>

          <DropdownMenuSeparator />

          <div className="max-h-80 overflow-auto">
            {filtered.length === 0 ? (
              <div className="px-3 py-2 text-sm text-muted-foreground">
                No results found
              </div>
            ) : (
              filtered.map((feat: any, idx: number) => {
                const name = getFeatureName(feat);
                const uid = feat?.properties?.uid ?? `${label}-${idx}`;

                return (
                  <DropdownMenuItem key={uid} asChild>
                    <button
                      onClick={() => handleItemClick(feat)}
                      className="w-full text-left px-3 py-2 hover:bg-accent/50 rounded"
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-sm">{name}</span>
                        <span className="text-xs text-muted-foreground">
                          {feat?.properties?.uid ?? ''}
                        </span>
                      </div>
                    </button>
                  </DropdownMenuItem>
                );
              })
            )}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* CLEAR BUTTON WHEN A FEATURE IS SELECTED */}
      {selectedFeature ? (
        <button
          onClick={clearSelection}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
        >
          <X size={16} />
        </button>
      ) : null}
    </div>
  );
};

export default Search;

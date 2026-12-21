/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { Fragment, useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { useSelector } from 'react-redux';
import {
  selectRankOfRegion,
  selectVectorDetailsOnClick,
} from '@/redux/slices/vectorSlice';

// shadcn dialog components
import { selectBoundaryFormat } from '@/redux/slices/drawerSlice';
import RankListDialog from './RankListDialog';
import { getOrdinalSuffix } from '@/utils/formatters';
import { selectTotalRankingIndex } from '@/redux/slices/unsavedSlices';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui';

interface ColorStop {
  min: number;
  max: number;
  color: string;
}

const RankCard: React.FC = () => {
  const [open, setOpen] = useState(false); // expand preview open/close
  const [modalOpen, setModalOpen] = useState(false); // show all modal
  const [tooltipOpen, setTooltipOpen] = React.useState(false);

  const totalRankingIndex = useSelector(selectTotalRankingIndex);
  const rankOfRegion = useSelector(selectRankOfRegion);

  // const layerDetails = useSelector(selectLayerDetails);
  const vectorDetails = useSelector(selectVectorDetailsOnClick);
  // const regionID = useSelector(selectSelectedRegionId);

  const selectedBoundary = useSelector(selectBoundaryFormat);

  const [regionRank, setRegionRank] = useState({
    rank: 0,
    total_regions: 0,
  });

  const [rankingIndex, setRankingIndex] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [colorScale, setColorScale] = useState<ColorStop[]>([]);
  const [loadingColors, setLoadingColors] = useState(true);

  useEffect(() => {
    const currentRank = rankOfRegion ?? 0;
    const totalCount = totalRankingIndex?.length ?? 0;

    setRegionRank({
      rank: currentRank,
      total_regions: totalCount,
    });

    if (totalRankingIndex && totalRankingIndex.length > 0) {
      setRankingIndex(totalRankingIndex);
    }

    if (currentRank > 0 || (totalRankingIndex && totalRankingIndex.length > 0)) {
      setLoading(false);
    } else {
      setLoading(true);
    }
  }, [totalRankingIndex, rankOfRegion]);

  // const highlightTextColor = '#C47B55';
  // const normalTextColor = 'var(--foreground)';

  // API CALLS

  // const fetchRankOfDistrict = useRef(async (data: any) => {
  //   try {
  //     const res = await getRankOfDistrict(data);
  //     if (res?.status === 200) {
  //       setRegionRank({
  //         rank: res.data.rank || 0,
  //         total_regions: res.data.district_count || 0,
  //       });
  //     }
  //   } catch (e) {
  //     console.log('Rank fetch error:', e);
  //   }
  // });

  // const fetchRankOfSubdistrict = useRef(async (data: any) => {
  //   try {
  //     const res = await getRankOfSubDistrict(data);
  //     if (res?.status === 200) {
  //       setRegionRank({
  //         rank: res.data.rank || 0,
  //         total_regions: res.data.subdistrict_count || 0,
  //       });
  //     }
  //   } catch (e) {
  //     console.log('Rank fetch error:', e);
  //   }
  // });

  // const fetchRankingIndex = useRef(async (data: any) => {
  //   try {
  //     const res = await getRankingIndex(data);
  //     if (res?.status === 200) {
  //       setRankingIndex(res.data || []);
  //     }
  //   } catch (e) {
  //     console.log('Ranking index fetch error:', e);
  //   } finally {
  //     setLoading(false);
  //   }
  // });

  // useEffect(() => {
  //   if (!layerDetails?.layer_name || !vectorDetails?.district_name) return;

  //   // PAYLOADS
  //   const payload = {
  //     layer_name: layerDetails.layer_name,
  //     name:
  //       selectedBoundary === 'MANDAL'
  //         ? vectorDetails.subdistrict_name
  //         : vectorDetails.district_name,
  //   };

  //   const boundaryMap: Record<string, string> = {
  //     DISTRICT: 'district',
  //     MANDAL: 'subdistrict',
  //     Custom: 'custom',
  //   };

  //   const rankIndexPayload = {
  //     name: boundaryMap[selectedBoundary] ?? selectedBoundary?.toLowerCase(),
  //     layer_name: layerDetails.layer_name,
  //     region_id: regionID,
  //   };

  //   // RESET STATES
  //   setLoading(true);
  //   setLoadingColors(true);

  //   // CONDITIONAL RANK API
  //   if (selectedBoundary === 'DISTRICT') {
  //     fetchRankOfDistrict.current(payload);
  //   } else if (selectedBoundary === 'MANDAL') {
  //     fetchRankOfSubdistrict.current(payload);
  //   }
  //   // Custom to No ranking API called (as per requirements)
  //   // But ranking index will still run.

  //   // ALWAYS CALL RANKING INDEX
  //   fetchRankingIndex.current(rankIndexPayload);
  // }, [layerDetails, vectorDetails, selectedBoundary, regionID]);

  // BUILD COLOR SCALE BASED ON rankingIndex

  const colorPalette = [
    '#FFFFFF',
    '#F3E3E3',
    '#E2C0C0',
    '#D6A5A5',
    '#CA8C8C',
    '#B35858',
    '#A73E3E',
    '#9A2222',
    '#8D0303',
  ];

  useEffect(() => {
    if (!rankingIndex || rankingIndex.length === 0) return;

    setLoadingColors(true);

    const maxRank = rankingIndex.length;
    const minRank = 1;
    const bucketCount = colorPalette.length;

    const bucketSize = (maxRank - minRank + 1) / bucketCount;
    const computedScale: ColorStop[] = [];

    for (let i = 0; i < bucketCount; i++) {
      const min = Math.round(minRank + i * bucketSize);
      const max = Math.round(minRank + (i + 1) * bucketSize - 1);

      computedScale.push({
        min: Math.max(min, minRank),
        max: Math.min(max, maxRank),
        color: colorPalette[i],
      });
    }

    setColorScale(computedScale);
    setLoadingColors(false);
  }, [rankingIndex]);

  // MARKER uses regionRank.rank

  const markerPercent =
    regionRank.total_regions > 0
      ? (regionRank.rank / regionRank.total_regions) * 100
      : 0;

  // BUILD 5-CARD PREVIEW (lowest 2 + current + highest 2) - auto-adjust

  const buildPreviewList = (): any[] => {
    if (!rankingIndex || rankingIndex.length === 0) return [];

    const currentRank = regionRank.rank || 0;
    const list = rankingIndex.slice(); // assume rankingIndex sorted ascending by rank

    // ensure sorted by rank
    list.sort((a: any, b: any) => a.rank - b.rank);

    // If there are <=5 items just return them (highlight will still work)
    if (list.length <= 5) return list;

    const lowestTwo = list.slice(0, 2);
    const highestTwo = list.slice(-2);
    const currentItem = list.find((i: any) => i.rank === currentRank);

    const preview: any[] = [];

    // If current is among lowestTwo, include lowestTwo + next two after them (to make 5)
    if (currentItem && lowestTwo.some((x) => x.rank === currentItem.rank)) {
      preview.push(...lowestTwo);
      // pick next two ranks after lowestTwo
      const nextTwo = list.slice(2, 4);
      preview.push(...nextTwo);
      // if still less than 5, pull from end
      if (preview.length < 5) {
        const fromEnd = list.slice(-1);
        preview.push(...fromEnd);
      }
      return preview.slice(0, 5);
    }

    // If current is among highestTwo, include highestTwo + two before them + the earliest if needed
    if (currentItem && highestTwo.some((x) => x.rank === currentItem.rank)) {
      const prevTwo = list.slice(-4, -2);
      preview.push(...prevTwo);
      preview.push(...highestTwo);
      return preview.slice(0, 5);
    }

    // Default: lowestTwo + current + highestTwo
    preview.push(...lowestTwo);

    if (currentItem) {
      preview.push(currentItem);
    } else {
      // if API doesn't include current, create a placeholder
      preview.push({
        rank: currentRank,
        name: vectorDetails?.district_name || 'Current',
      });
    }

    preview.push(...highestTwo);

    // Remove duplicates and ensure length <=5
    const unique = preview.filter(
      (item, idx, arr) => arr.findIndex((x) => x.rank === item.rank) === idx
    );

    // If there are fewer than 5 (rare), try to fill from middle section
    if (unique.length < 5) {
      const needed = 5 - unique.length;
      // find items from middle excluding those already present
      const remaining = list.filter(
        (i) => !unique.some((u) => u.rank === i.rank)
      );
      unique.push(...remaining.slice(0, needed));
    }

    return unique.slice(0, 5);
  };

  const previewList = buildPreviewList();

  if (!loading && (regionRank?.rank === 0 || !regionRank?.rank) && (!rankOfRegion || rankOfRegion === 0)) {
    return (
      <div className="flex h-32 w-full items-center justify-center rounded-md border border-dashed text-sm text-foreground bg-[#C47B55]/10 dark:bg-[#C47B55]/20  shadow-none p-0 ">
        No data found
      </div>
    );
  }

  return (
    <Fragment>
      <Card className="bg-[#C47B55]/10 dark:bg-[#C47B55]/20 border-none shadow-none p-0 rounded-md">
        <CardContent className="p-5 flex flex-col gap-6">
          {loading ? (
            <div className="flex justify-center py-10">
              <div className="animate-spin h-8 w-8 border-4 border-[#C47B55] border-t-transparent rounded-full"></div>
            </div>
          ) : (
            <Fragment>
              {/* HEADER + MAIN RANK */}
              <div className="flex items-center justify-between w-full">
                <span
                  className="text-primary font-inter"
                  style={{
                    fontSize: '16px',
                    fontWeight: 400,
                    lineHeight: '100%',
                  }}
                >
                  {selectedBoundary === 'MANDAL'
                    ? vectorDetails?.subdistrict_name
                    : vectorDetails?.district_name}
                </span>

                <div className="flex flex-col items-end leading-none">
                  <div className="flex items-baseline gap-1 leading-none">
                    <span
                      className="font-mono font-semibold text-[#E5872F]"
                      style={{ fontSize: '30.39px', lineHeight: '100%' }}
                    >
                      {regionRank.rank}
                    </span>

                    <span
                      className="font-mono font-medium text-foreground"
                      style={{ fontSize: '30.39px', lineHeight: '100%' }}
                    >
                      {getOrdinalSuffix(regionRank.rank)}
                    </span>

                    <span
                      className="font-mono font-medium text-foreground"
                      style={{ fontSize: '16px', lineHeight: '100%' }}
                    >
                      /
                    </span>

                    <span
                      className="font-mono font-medium text-foreground"
                      style={{ fontSize: '16px', lineHeight: '100%' }}
                    >
                      {regionRank.total_regions}
                    </span>
                  </div>
                </div>
              </div>

              {/* COLOR SCALE */}
              {loadingColors ? (
                <div className="w-full flex justify-center py-4">
                  <div className="animate-spin h-6 w-6 border-2 border-[#C47B55] border-t-transparent rounded-full"></div>
                </div>
              ) : (
                <Fragment>
                  <TooltipProvider delayDuration={100}>
                    <Tooltip open={tooltipOpen}>
                      <div
                        className="relative w-full h-5 rounded-full overflow-hidden flex cursor-pointer"
                        onMouseEnter={() => setTooltipOpen(true)}
                        onMouseLeave={() => setTooltipOpen(false)}
                      >
                        {colorScale.map((stop, i) => {
                          const widthPercent =
                            ((stop.max - stop.min + 1) / rankingIndex.length) *
                            100;

                          return (
                            <div
                              key={i}
                              className="h-full"
                              style={{
                                width: `${widthPercent}%`,
                                backgroundColor: stop.color,
                              }}
                            />
                          );
                        })}

                        {/* Marker = TRUE tooltip anchor */}
                        <TooltipTrigger asChild>
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-black"
                            style={{
                              left: `${Math.min(
                                Math.max(markerPercent, 0),
                                100
                              )}%`,
                            }}
                          />
                        </TooltipTrigger>
                      </div>

                      <TooltipContent side="top" align="center">
                        <span className="text-sm font-medium">
                          Rank : {regionRank?.rank}
                        </span>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  {/* Only lowest (left) and highest (right) labels */}
                  <div className="font-mono flex justify-between text-xs text-foreground mt-[-4%]">
                    <span>{colorScale[0]?.min ?? ''}</span>
                    <span>{colorScale[colorScale.length - 1]?.max ?? ''}</span>
                  </div>
                </Fragment>
              )}

              {/* VIEW RANK button */}
              <div className="flex justify-center mt-3">
                <button
                  onClick={() => setOpen((s) => !s)}
                  className="text-[#C47B55] text-[16px] font-medium leading-[22.86px] text-center hover:opacity-80 hover:cursor-pointer transition-all flex items-center gap-1"
                >
                  View Rank
                  {open ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Expanded area (preview + Show All) */}
              <AnimatePresence>
                {open && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="mt-3 flex flex-col gap-3"
                  >
                    {/* 5-card preview (lowest2 + current + highest2) */}
                    <div className="flex flex-col gap-2">
                      {previewList.map((item: any) => {
                        const isHighlighted =
                          selectedBoundary === 'DISTRICT'
                            ? item.name === vectorDetails?.district_name
                            : item.name === vectorDetails?.subdistrict_name;

                        return (
                          <div key={item.rank}>
                            {/* HIGHLIGHTED STYLE */}
                            {isHighlighted ? (
                              <Card className="bg-[#C47B55]/90 border-none rounded-lg p-0">
                                <CardContent className="p-3 flex items-center justify-between">
                                  <span className="font-inter text-white dark:text-foreground font-medium text-[16px]">
                                    {item.name}
                                  </span>

                                  <span className="font-mono text-white dark:text-foreground font-semibold text-[20px]">
                                    {item.rank}
                                  </span>
                                </CardContent>
                              </Card>
                            ) : (
                              /* NORMAL ROW, iPhone Messages Style */
                              <div className="flex items-center justify-between px-3 py-1">
                                <span className="font-inter text-[16px] text-black dark:text-foreground font-normal">
                                  {item.name}
                                </span>

                                <span className="font-mono text-[20px] text-black dark:text-foreground font-semibold">
                                  {item.rank}
                                </span>
                              </div>
                            )}

                            {/* Divider (only for non-highlighted rows) */}

                            <div className="w-full h-px bg-gray-400/30 mt-2" />
                          </div>
                        );
                      })}
                    </div>

                    {/* Show All (opens modal) */}

                    <RankListDialog
                      modalOpen={modalOpen}
                      setModalOpen={setModalOpen}
                      rankingIndex={rankingIndex}
                      regionRank={regionRank}
                      colorScale={colorScale}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </Fragment>
          )}
        </CardContent>
      </Card>
    </Fragment>
  );
};

export default RankCard;

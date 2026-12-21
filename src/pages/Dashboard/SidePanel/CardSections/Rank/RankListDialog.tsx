/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui';

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import { useSelector } from 'react-redux';
import { selectLayerDetails } from '@/redux/slices/rasterSlice';
import { selectVectorDetailsOnClick } from '@/redux/slices/vectorSlice';
import { getOrdinalSuffix } from '@/utils/formatters';
import { selectBoundaryFormat } from '@/redux/slices/drawerSlice';

const categories = [
  { id: 1, name: 'Socio-Economic' },
  { id: 2, name: 'Environmental' },
  { id: 3, name: 'Infrastructure' },
  { id: 4, name: 'Positive & Negative Deviance' },
];

interface RankListDialogProps {
  rankingIndex: any;

  modalOpen: boolean;

  setModalOpen: React.Dispatch<React.SetStateAction<boolean>>;

  regionRank?: any;

  colorScale?: any;
}

export const RankListDialog: React.FC<RankListDialogProps> = ({
  rankingIndex,
  modalOpen,
  setModalOpen,
  regionRank,
  colorScale,
}) => {
  const layerDetails = useSelector(selectLayerDetails);
  const vectorDetails = useSelector(selectVectorDetailsOnClick);
  const selectedBoundary = useSelector(selectBoundaryFormat);

  const [tooltipOpen, setTooltipOpen] = React.useState(false);

  // Search state
  const [searchTerm, setSearchTerm] = useState('');

  // Pagination state
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [page, setPage] = useState(1);

  // Filter list
  const filteredRows = rankingIndex.filter((item: any) =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  // Total pages
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / rowsPerPage));

  // Slice rows
  const paginatedRows = filteredRows.slice(
    (page - 1) * rowsPerPage,
    page * rowsPerPage,
  );

  // Reset page on search/size change
  useEffect(() => {
    setPage(1);
  }, [searchTerm, rowsPerPage]);

  // Search handler
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  // Rows per page handler
  const handleRowsLimit = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newSize = Number(e.target.value);
    setRowsPerPage(newSize);
  };

  // ⏮ Go to first page
  const goToFirstPage = () => {
    setPage(1);
  };

  // ◀ Go to previous page
  const goToPrevPage = () => {
    setPage((prev) => Math.max(1, prev - 1));
  };

  // ▶ Go to next page
  const goToNextPage = () => {
    setPage((prev) => Math.min(totalPages, prev + 1));
  };

  // ⏭ Go to last page
  const goToLastPage = () => {
    setPage(totalPages);
  };

  return (
    <div className="flex justify-center mt-2">
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogTrigger asChild>
          <button className="text-[#C47B55] text-[16px] font-medium hover:opacity-80 hover:cursor-pointer transition-all">
            Show All
          </button>
        </DialogTrigger>

        <DialogContent className="max-w-md w-[70vw] max-h-[96%] rounded-xl">
          <DialogTitle className="sr-only">
            {layerDetails?.layer_title || layerDetails?.display_name}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {categories.find((c) => c.id === layerDetails?.category_id)
              ?.name || 'Unknown Category'} ranking details
          </DialogDescription>
          {/* MODAL TITLE */}
          <div className="flex flex-col space-y-9">
            <div className="space-y-1 pt-2">
              <p className="text-black dark:text-foreground font-semibold text-[25.1px] leading-[130%]">
                {layerDetails?.layer_title || layerDetails?.display_name}
              </p>

              <p className="text-gray-500 font-medium text-[16.14px] leading-[130%]">
                {categories.find((c) => c.id === layerDetails?.category_id)
                  ?.name || 'Unknown Category'}
              </p>
            </div>
          </div>

          <Card className="bg-[#C47B55]/20 dark:bg-[#C47B55]/20 border-none shadow-none p-0 mt-4">
            <CardContent className="p-6">
              {/* RANK HEADER */}
              <div className="flex items-center justify-between w-full">
                <span
                  className="text-[#232323] font-inter"
                  style={{
                    fontSize: '16px',
                    fontWeight: 400,
                    lineHeight: '100%',
                  }}
                >
                  {vectorDetails?.district_name || 'District'}
                </span>

                <div className="flex flex-col items-end leading-none">
                  <div className="flex items-baseline gap-1 leading-none">
                    <span
                      className="font-mono font-semibold text-[#E5872F]"
                      style={{ fontSize: '30.39px' }}
                    >
                      {regionRank.rank}
                    </span>
                    <span
                      className="font-mono font-medium text-black"
                      style={{ fontSize: '30.39px' }}
                    >
                      {getOrdinalSuffix(regionRank.rank)}
                    </span>
                    <span
                      className="font-mono font-medium text-black"
                      style={{ fontSize: '16px' }}
                    >
                      /
                    </span>
                    <span
                      className="font-mono font-medium text-black"
                      style={{ fontSize: '16px' }}
                    >
                      {regionRank.total_regions}
                    </span>
                  </div>
                </div>
              </div>

              {/* COLOR SCALE */}
              <div className="mt-6">
                <TooltipProvider delayDuration={100}>
                  <Tooltip open={tooltipOpen}>
                    <div
                      className="relative w-full h-5 rounded-full overflow-hidden flex cursor-pointer"
                      onMouseEnter={() => setTooltipOpen(true)}
                      onMouseLeave={() => setTooltipOpen(false)}
                    >
                      {colorScale.map((stop: any, i: any) => {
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
                            title={`${stop.min} - ${stop.max}`}
                          />
                        );
                      })}

                      {/* Marker = tooltip anchor */}
                      <TooltipTrigger asChild>
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-black"
                          style={{
                            left: `${Math.min(
                              Math.max(
                                (regionRank.rank / regionRank.total_regions) *
                                  100,
                                0,
                              ),
                              100,
                            )}%`,
                          }}
                        />
                      </TooltipTrigger>
                    </div>

                    <TooltipContent side="top" align="center">
                      <span className="text-sm font-medium">
                        {regionRank.rank}
                      </span>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                {/* Min & Max labels */}
                <div className="font-mono flex justify-between text-xs text-foreground mt-2.5">
                  <span>{colorScale[0]?.min ?? ''}</span>
                  <span>{colorScale[colorScale.length - 1]?.max ?? ''}</span>
                </div>
              </div>

              {/* SEARCH + LIST + PAGINATION */}
              <div className="mt-8 flex flex-col gap-4">
                {/* SEARCH BAR */}
                <div className="flex w-full">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={handleSearch}
                    placeholder="Search Region"
                    className="w-full px-3 py-2 bg-white rounded-md border border-gray-300 text-sm focus:outline-none"
                  />
                </div>

                {/* LIST, scroll only when more than 5 items */}
                <div
                  className={`grid px-1 grid-cols-1 ${
                    paginatedRows.length > 5
                      ? 'max-h-75 overflow-y-auto thin-scrollbar pr-1'
                      : ''
                  }`}
                >
                  {paginatedRows.map((item: any, index: number) => {
                    const isHighlighted =
                      selectedBoundary === 'DISTRICT'
                        ? item.name === vectorDetails?.district_name
                        : item.name === vectorDetails?.subdistrict_name;
                    const isLast = index === paginatedRows.length - 1;

                    return (
                      <div key={item.rank}>
                        {/* HIGHLIGHTED STYLE */}
                        {isHighlighted ? (
                          <Card className="bg-[#C47B55]/90 border-none rounded-lg p-0">
                            <CardContent className="p-3 flex items-center justify-between">
                              <span className="font-inter text-white font-medium text-[16px]">
                                {item.name}
                              </span>

                              <span className="font-mono text-white font-semibold text-[20px]">
                                {item.rank}
                              </span>
                            </CardContent>
                          </Card>
                        ) : (
                          /* NORMAL ROW, iPhone Messages Style */
                          <div className="flex items-center justify-between px-1 py-3">
                            <span className="font-inter text-[16px] text-[#333] font-normal">
                              {item.name}
                            </span>

                            <span className="font-mono text-[20px] text-[#555] font-semibold">
                              {item.rank}
                            </span>
                          </div>
                        )}

                        {/* Divider (only for non-highlighted rows) */}
                        {!isHighlighted && !isLast && (
                          <div className="w-full h-px bg-gray-400/30" />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* MODERN PAGINATION */}
                <div className="flex items-center justify-between mt-4">
                  {/* ROWS PER PAGE */}
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Rows</span>

                    <Select
                      value={String(rowsPerPage)}
                      onValueChange={(value) =>
                        handleRowsLimit({
                          target: { value },
                        } as any)
                      }
                    >
                      <SelectTrigger className="w-[80%] h-9 bg-white text-sm border rounded-md">
                        <SelectValue placeholder="Rows" />
                      </SelectTrigger>

                      <SelectContent>
                        {[5, 10, 20, 30].map((n) => (
                          <SelectItem key={n} value={String(n)}>
                            {n}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* PAGE INDICATOR */}
                  <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {page} / {totalPages}
                  </div>

                  {/* ICON BUTTONS (Lucide) */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={goToFirstPage}
                      disabled={page === 1}
                      className="p-2 rounded-md border bg-white hover:bg-gray-100 dark:bg-neutral-900 dark:hover:bg-neutral-800 disabled:opacity-40"
                    >
                      <ChevronsLeft size={18} />
                    </button>

                    <button
                      onClick={goToPrevPage}
                      disabled={page === 1}
                      className="p-2 rounded-md border bg-white hover:bg-gray-100 dark:bg-neutral-900 dark:hover:bg-neutral-800 disabled:opacity-40"
                    >
                      <ChevronLeft size={18} />
                    </button>

                    <button
                      onClick={goToNextPage}
                      disabled={page === totalPages}
                      className="p-2 rounded-md border bg-white hover:bg-gray-100 dark:bg-neutral-900 dark:hover:bg-neutral-800 disabled:opacity-40"
                    >
                      <ChevronRight size={18} />
                    </button>

                    <button
                      onClick={goToLastPage}
                      disabled={page === totalPages}
                      className="p-2 rounded-md border bg-white hover:bg-gray-100 dark:bg-neutral-900 dark:hover:bg-neutral-800 disabled:opacity-40"
                    >
                      <ChevronsRight size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RankListDialog;

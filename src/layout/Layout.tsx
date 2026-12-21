import {
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from '@/components/ui/sidebar';

import { AppSidebar } from './app-sidebar';

import DicraSmallIcon from '@/assets/image/common/DiCRA-small-text.svg';
import DicraLongText from '@/assets/image/common/dicra-long-text.svg';
import DicraLogoNew from '@/assets/image/common/dicra-logo-new.png';

// import TelanganaIcon from '@/assets/image/common/telangana.svg';
import UndpIcon from '@/assets/image/common/undp.svg';
import NabardIcon from '@/assets/image/common/nabard.svg';
import NabardWhiteIcon from '@/assets/image/common/nabard-white.png';

import { useEffect, useRef, useState, lazy, Suspense } from 'react';
import {
  selectDynamicStateRoute,
  selectRegionDisplayName,
  selectSelectedRegion,
  selectSelectedRegionId,
  setDynamicStateRoute,
  setRegionDisplayName,
  setSelectedRegion,
  setSelectedRegionId,
} from '@/redux/slices/statesSlice';
import { useDispatch, useSelector } from 'react-redux';
import {
  selectBoundaryFormat,
  selectIsMapLoading,
  selectShowStartupDialog,
  selectTileFormat,
  setIsDrawerOpen,
  setIsLeftPanelOpen,
  setShowStartupDialog,
  setTileFormat,
  setZStatForCustomShape,
} from '@/redux/slices/drawerSlice';
import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui';
import {
  setFeatureDetailsForShapeOutline,
  setVectorDetailsOnClick,
} from '@/redux/slices/vectorSlice';
import {
  selectLayerDetails,
  setLayerDetails,
  setRasterDetailsOnClick,
} from '@/redux/slices/rasterSlice';
import {
  setCustomShapeGeojson,
  setPointerMapData,
  setSelectedOsmLocation,
} from '@/redux/slices/unsavedSlices';
const StartupModal = lazy(() =>
  import('@/components/Modals/StartupModal').then((module) => ({
    default: module.StartupModal,
  })),
);
import { MapPin, Loader2 } from 'lucide-react';
import { useMediaQuery } from 'react-responsive';
import BottomNav from './BottomNav';
import { useLocation, useNavigate } from 'react-router-dom';
const Search = lazy(() => import('@/components/Map/Search/Search'));
const SearchLocation = lazy(
  () => import('@/components/Map/Search/SearchLocation'),
);
import { useTheme } from '@/hooks/use-theme';
import { validStates } from './validStates';

const REPORT_ISSUE_URL =
  'https://docs.google.com/forms/d/1UDcwEoslRA3NkTDyGzV1QKtUglV9wQndXqCUAmBeef0/viewform?edit_requested=true&pli=1';

const USE_NEW_LOGO = true;

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const dispatch = useDispatch();

  const location = useLocation();
  const selectedFormat = useSelector(selectTileFormat); // 'Raster' | 'Vector'
  const selectedBoundary = useSelector(selectBoundaryFormat);
  const layerDetails = useSelector(selectLayerDetails);
  const regionSelected = useSelector(selectSelectedRegion);
  const regionDisplayName = useSelector(selectRegionDisplayName);
  const isMapLoading = useSelector(selectIsMapLoading);
  const regionSelectedID = useSelector(selectSelectedRegionId);
  const showDialog = useSelector(selectShowStartupDialog);

  const { theme } = useTheme();

  /**----------START: DYNAMIC STATE ROUTING TO ONE STATE ONLY------------ */

  const navigate = useNavigate();
  const dynamicStateRouteFromURL = useSelector(selectDynamicStateRoute);
  const pathSegments = location.pathname.split('/').filter(Boolean);
  const rawState = pathSegments[0]?.toLowerCase() ?? null;
  const isComparePage = location.pathname.includes('analysis');
  const matchedState =
    rawState && !isComparePage
      ? validStates.find(
        (item) => item.region_req_name.toLowerCase() === rawState,
      )
      : null;

  const [configLoadedId, setConfigLoadedId] = useState<number | null>(null);

  const insetRef = useRef<HTMLElement | null>(null);
  const [reportIssuePos, setReportIssuePos] = useState<{
    left?: number;
    right?: number;
    bottom: number;
  } | null>(null);

  useEffect(() => {
    const inset = insetRef.current;
    if (!inset) return;

    let observedAttrib: Element | null = null;

    const findTargetAttrib = (mobile: boolean): HTMLElement | null => {
      const nodes = inset.querySelectorAll<HTMLElement>('.maplibregl-ctrl-attrib');
      let best: HTMLElement | null = null;
      let bestEdge = mobile ? Infinity : -Infinity;
      nodes.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          if (mobile ? rect.left < bestEdge : rect.right > bestEdge) {
            bestEdge = mobile ? rect.left : rect.right;
            best = el;
          }
        }
      });
      return best;
    };

    const updatePosition = () => {
      const mobile = window.matchMedia('(max-width: 767px)').matches;
      const attrib = findTargetAttrib(mobile);
      if (!attrib) {
        setReportIssuePos(null);
        return;
      }
      if (mobile && !attrib.dataset.mobileCollapsedInit) {
        attrib.dataset.mobileCollapsedInit = 'true';
        attrib.removeAttribute('open');
        attrib.classList.remove('maplibregl-compact-show');
      }
      if (attrib !== observedAttrib) {
        if (observedAttrib) resizeObserver.unobserve(observedAttrib);
        observedAttrib = attrib;
        resizeObserver.observe(attrib);
      }
      const insetRect = inset.getBoundingClientRect();
      const attribRect = attrib.getBoundingClientRect();
      const bottom = Math.max(
        8,
        Math.round(insetRect.bottom - attribRect.bottom + Math.max(0, (attribRect.height - 20) / 2)),
      );
      if (mobile && attribRect.left < insetRect.left + insetRect.width / 2) {
        const left = Math.max(8, Math.round(attribRect.right - insetRect.left + 8));
        setReportIssuePos((prev) =>
          prev && prev.left === left && prev.right === undefined && prev.bottom === bottom
            ? prev
            : { left, bottom },
        );
      } else {
        const right = Math.max(8, Math.round(insetRect.right - attribRect.left + 8));
        setReportIssuePos((prev) =>
          prev && prev.right === right && prev.left === undefined && prev.bottom === bottom
            ? prev
            : { right, bottom },
        );
      }
    };

    const resizeObserver = new ResizeObserver(updatePosition);
    resizeObserver.observe(inset);

    const mutationObserver = new MutationObserver(updatePosition);
    mutationObserver.observe(inset, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['open', 'class'],
    });

    window.addEventListener('resize', updatePosition);
    updatePosition();

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener('resize', updatePosition);
    };
  }, [location.pathname, configLoadedId]);

  // Redirect from root page to the last active state, if any
  useEffect(() => {
    if (isComparePage || showDialog) return;
    if (!rawState) {
      const targetState = dynamicStateRouteFromURL || regionSelected;
      if (targetState) {
        navigate(`/${targetState}`, { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    }
  }, [
    rawState,
    dynamicStateRouteFromURL,
    regionSelected,
    navigate,
    isComparePage,
    showDialog,
  ]);

  // Sync URL state to Redux for dashboard routes
  useEffect(() => {
    if (isComparePage) return;
    if (!rawState) return;

    if (matchedState) {
      let active = true;
      const load = async () => {
        if (configLoadedId !== matchedState.id) {
          const { loadConfigForRegion } =
            await import('@/components/Map/Config');
          await loadConfigForRegion(matchedState.id);
        }
        if (!active) return;
        setConfigLoadedId(matchedState.id);
        dispatch(setDynamicStateRoute(matchedState.region_req_name));
        dispatch(setSelectedRegion(matchedState.region_req_name));
        dispatch(setSelectedRegionId(matchedState.id.toString()));
        dispatch(setRegionDisplayName(matchedState.name));
        sessionStorage.setItem('mapview_dialog_shown', 'true');
      };
      load();
      return () => {
        active = false;
      };
    } else {
      const targetState = dynamicStateRouteFromURL || regionSelected;
      if (targetState) {
        navigate(`/${targetState}`, { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    }
  }, [
    matchedState,
    rawState,
    dispatch,
    navigate,
    configLoadedId,
    isComparePage,
  ]);

  // Handle direct access to state-scoped compare URL like /:state/analysis -> redirect to /analysis while loading that state
  useEffect(() => {
    if (!isComparePage) return;
    const stateInCompareUrl = rawState
      ? validStates.find(
        (item) => item.region_req_name.toLowerCase() === rawState,
      )
      : null;

    if (stateInCompareUrl) {
      let active = true;
      const load = async () => {
        if (configLoadedId !== stateInCompareUrl.id) {
          const { loadConfigForRegion } =
            await import('@/components/Map/Config');
          await loadConfigForRegion(stateInCompareUrl.id);
        }
        if (!active) return;
        setConfigLoadedId(stateInCompareUrl.id);
        dispatch(setSelectedRegion(stateInCompareUrl.region_req_name));
        dispatch(setSelectedRegionId(stateInCompareUrl.id.toString()));
        dispatch(setRegionDisplayName(stateInCompareUrl.name));
        sessionStorage.setItem('mapview_dialog_shown', 'true');
        navigate('/analysis', { replace: true });
      };
      load();
      return () => {
        active = false;
      };
    }
  }, [isComparePage, rawState, configLoadedId, dispatch, navigate]);

  /**----------END: DYNAMIC STATE ROUTING TO ONE STATE ONLY------------ */

  // Mobile: up to 640px
  const isMobile = useMediaQuery({ maxWidth: 640 });

  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!isMobile) {
      setSidebarOpen(false);
    }
  }, [isMobile]);

  // useEffect(() => {
  //   const alreadyShown = sessionStorage.getItem('mapview_dialog_shown');
  //   if (!alreadyShown && (!regionSelected || !regionSelectedID)) {
  //     dispatch(setShowStartupDialog(true));
  //   }
  // }, []);

  useEffect(() => {
    const alreadyShown = sessionStorage.getItem('mapview_dialog_shown');

    if (
      !alreadyShown &&
      !dynamicStateRouteFromURL && // prevent open if state already exists
      (!regionSelected || !regionSelectedID)
    ) {
      dispatch(setShowStartupDialog(true));
    }
  }, [dynamicStateRouteFromURL, regionSelected, regionSelectedID, dispatch]);

  // Auto-set removed: this is now handled in MapSelect.tsx when the user clicks 'Continue'
  // useEffect(() => {
  //   if (regionSelected && regionSelectedID) {
  //     sessionStorage.setItem('mapview_dialog_shown', 'true');
  //   }
  // }, [regionSelected, regionSelectedID]);

  useEffect(() => {
    if (showDialog) dispatch(setIsLeftPanelOpen(false));
    else dispatch(setIsLeftPanelOpen(true));
  }, [showDialog, dispatch]);

  const isRoot = location.pathname === '/';

  const isStateRoot =
    matchedState &&
    location.pathname.replace(/\/$/, '') === `/${matchedState.region_req_name}`;

  if (matchedState && configLoadedId !== matchedState.id) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-linear-to-br from-amber-50 via-orange-50 to-rose-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 text-foreground">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin w-10 h-10 text-[#C47B55]" />
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 animate-pulse uppercase tracking-wider">
            Loading state boundary data...
          </p>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider
      open={sidebarOpen}
      onOpenChange={setSidebarOpen}
      style={{ '--sidebar-width-icon': '90px' } as React.CSSProperties}
    >
      <div className="flex h-screen w-screen overflow-hidden text-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[1000] focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-[#B25D34] focus:shadow-lg focus:outline-2 focus:outline-[#B25D34]"
        >
          Skip to main content
        </a>
        <AppSidebar sidebarOpen={sidebarOpen} useNewLogo={USE_NEW_LOGO} />

        <SidebarInset
          ref={insetRef}
          className="flex flex-col flex-1 min-w-0"
          style={{ paddingBottom: 'var(--bottom-nav-height)' }}
        >
          <header className="sticky top-0 z-10 bg-sidebar border border-b px-4 py-2">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between h-auto sm:h-16">
              <h1 className="sr-only">Geospatial Dashboard</h1>
              {/* LEFT SECTION */}
              <div className="flex items-center gap-3">
                {!USE_NEW_LOGO && (
                  <SidebarTrigger
                    className="-ml-1 hidden md:inline-flex"
                    onClick={() => setSidebarOpen((prev) => !prev)}
                  />
                )}

                <div className="flex items-center gap-3">
                  {/* {(isMobile || !sidebarOpen) && (
                    <div>
                      <img
                        src={DicraSmallIcon}
                        alt="Dicra Logo"
                        className="h-8 w-auto"
                      />
                    </div>
                  )} */}

                  <div className="flex flex-col items-start gap-1.5">
                    <div className="flex gap-3 items-center justify-between">
                      {USE_NEW_LOGO ? (
                        <img
                          src={DicraLogoNew}
                          alt="Dicra Logo"
                          className="h-12 w-auto object-contain"
                        />
                      ) : (
                        (isMobile || !sidebarOpen) && (
                          <img
                            src={DicraSmallIcon}
                            alt="Dicra Logo"
                            className="h-5 w-auto"
                          />
                        )
                      )}

                      <div className="flex items-center gap-1.5">
                        {regionSelected && (
                          <span className="bg-[#C47B55] hc:bg-[#AB613B] text-white text-sm font-bold px-2 py-1 rounded-[3px]">
                            {regionDisplayName}
                          </span>
                        )}

                        <TooltipProvider delayDuration={500}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="outline"
                                size={'sm'}
                                aria-label="Change region"
                                onClick={() => {
                                  sessionStorage.removeItem(
                                    'mapview_dialog_shown',
                                  );
                                  dispatch(setShowStartupDialog(true));
                                  dispatch(setSelectedRegion(null));
                                  dispatch(setSelectedRegionId(null));
                                  dispatch(setRegionDisplayName(null));
                                  dispatch(setDynamicStateRoute(null));
                                  if (!isComparePage) {
                                    navigate('/', { replace: true });
                                  }
                                  dispatch(setIsDrawerOpen(false));
                                  dispatch(setVectorDetailsOnClick(null));
                                  dispatch(setLayerDetails(null));
                                  dispatch(setRasterDetailsOnClick(null));
                                  dispatch(setTileFormat('Raster'));
                                  dispatch(setPointerMapData(null));
                                  dispatch(setSelectedOsmLocation(null));
                                  dispatch(
                                    setFeatureDetailsForShapeOutline(null),
                                  );
                                  dispatch(setZStatForCustomShape(null));
                                  dispatch(setCustomShapeGeojson(null));
                                }}
                                className="p-0 rounded-sm border shadow-none border-transparent hover:cursor-pointer bg-transparent"
                              >
                                <MapPin className="size-4.5 text-muted-foreground hover:text-[#C47B55] transition-colors" />
                              </Button>
                            </TooltipTrigger>

                            <TooltipContent side="right" align="center">
                              <span className="text-sm ">
                                Click here to change region
                              </span>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </div>

                    {!USE_NEW_LOGO && (isMobile || !sidebarOpen) && (
                      <img
                        src={DicraLongText}
                        alt="Dicra Logo"
                        className="h-3.5 w-auto"
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {/* <span
                      style={{
                        backgroundColor: '#C47B55',
                        color: 'white',
                        fontSize: '12px',
                        fontWeight: 700,
                        padding: '4px 8px',
                        borderRadius: '3px',
                        lineHeight: 1,
                      }}
                    >
                      BETA
                    </span> */}
                    {/* <TooltipProvider delayDuration={500}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="p-0 h-6 w-6 rounded-sm border shadow-none border-transparent hover:cursor-pointer bg-transparent hover:bg-muted flex items-center justify-center"
                            onClick={() => {
                              try {
                                const logs =
                                  sessionStorage.getItem(
                                    'network_performance_logs',
                                  ) || '';
                                if (!logs) {
                                  alert('No performance logs recorded yet.');
                                  return;
                                }
                                const blob = new Blob([logs], {
                                  type: 'text/plain',
                                });
                                const url = window.URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = 'network_performance.log';
                                document.body.appendChild(a);
                                a.click();
                                document.body.removeChild(a);
                                window.URL.revokeObjectURL(url);
                              } catch (err) {
                                console.error(
                                  'Failed to download log file:',
                                  err,
                                );
                                alert(
                                  'Failed to download performance log file.',
                                );
                              }
                            }}
                          >
                            <DownloadCloud className="h-3.5 w-3.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="bottom" align="center">
                          <span className="text-xs">
                            Download Performance Logs
                          </span>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider> */}
                  </div>
                </div>
              </div>

              {/* RIGHT SECTION */}
              <div className="flex flex-row gap-3 sm:gap-5 items-center min-w-0">
                {(isRoot || isStateRoot) && (
                  <div className="flex-1 min-w-0 sm:flex-none sm:w-75">
                    <Suspense
                      fallback={
                        <div className="h-9 w-full bg-slate-100 dark:bg-slate-800 animate-pulse rounded-md" />
                      }
                    >
                      {selectedFormat === 'Raster' ||
                        selectedBoundary === 'Custom' ||
                        layerDetails?.vector_type === 'Point' ? (
                        <SearchLocation />
                      ) : (
                        <Search />
                      )}
                    </Suspense>
                  </div>
                )}

                {/* Hide partner logos on mobile, they're decorative and eat up precious header space; also hide when USE_NEW_LOGO is enabled */}
                {!USE_NEW_LOGO && (
                  <div className="hidden sm:flex items-center gap-3 justify-start shrink-0">
                    <img
                      src={UndpIcon}
                      alt="UNDP"
                      className="w-10 h-10 sm:w-12 sm:h-12 object-contain"
                    />
                    <img
                      src={theme === 'dark' ? NabardWhiteIcon : NabardIcon}
                      alt="NABARD"
                      className="w-10 h-10 sm:w-12 sm:h-12 object-contain"
                    />
                  </div>
                )}
              </div>
            </div>
          </header>

          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 overflow-auto thin-scrollbar focus:outline-none"
          >
            {children}
            {showDialog && (
              <div className={`${isMapLoading ? 'z-60' : 'z-50'}`}>
                <Suspense fallback={null}>
                  <StartupModal />
                </Suspense>
              </div>
            )}
          </main>

          <a
            href={REPORT_ISSUE_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={
              reportIssuePos
                ? {
                    ...(reportIssuePos.left !== undefined
                      ? { left: `${reportIssuePos.left}px`, right: 'auto' }
                      : { right: `${reportIssuePos.right}px`, left: 'auto' }),
                    bottom: `${reportIssuePos.bottom}px`,
                  }
                : {
                    bottom:
                      'calc(var(--bottom-nav-height, 0px) + var(--report-issue-offset, 15px))',
                  }
            }
            className={`absolute ${isMobile ? 'left-2' : 'right-10'} z-30 text-xs text-muted-foreground/80 hover:text-[#C47B55] underline underline-offset-2 transition-[left,right,bottom,color] duration-150 bg-background/60 backdrop-blur-[2px] px-1.5 py-0.5 rounded select-none cursor-pointer whitespace-nowrap`}
          >
            Report Issue
          </a>
        </SidebarInset>
      </div>

      {isMobile && !showDialog && <BottomNav />}
    </SidebarProvider>
  );
};

export default Layout;

/**
 * useEffect(() => {
    // Case 1: Valid state in URL
    if (matchedState) {
      // console.log('matchedState', matchedState);
      dispatch(setDynamicStateRoute(matchedState.region_req_name));
      dispatch(setSelectedRegion(matchedState?.region_req_name));
      dispatch(setSelectedRegionId(matchedState.id.toString()));
      dispatch(setRegionDisplayName(matchedState?.name));
      return;
    }

    // Case 2: Invalid state in URL
    if (!matchedState && rawState) {
      if (dynamicStateRouteFromURL) {
        // Redux already has a valid state → redirect back to it
        navigate(`/${dynamicStateRouteFromURL}`, { replace: true });
      } else {
        // No valid state anywhere → go to root
        navigate('/', { replace: true });
      }
    }

    // Case 3: Root "/"
    if (!rawState) {
      dispatch(setDynamicStateRoute(null));
    }
  }, [matchedState, rawState, dynamicStateRouteFromURL, dispatch, navigate]);

 * 
 * chnage browser url on change of all query params
 * 
 * encode the whole query string for all query params
 */

/**
 * CHANGE api name to not show anything like zarr
 * ENABLE crawls
 * Log performance 405
 *
 */

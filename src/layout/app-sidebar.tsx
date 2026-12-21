/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import * as React from 'react';
import { useLocation } from 'react-router-dom';
import {
  Minus,
  Plus,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  Accessibility,
} from 'lucide-react'; //BarChart2,

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';

import DicraSmall from '@/assets/image/dicra-small.svg';

import DicraSmallText from '@/assets/image/common/DiCRA-small-text.svg';
import DicraLongText from '@/assets/image/common/dicra-long-text.svg';
import { SvgIcon } from '@/components/ui/SvgIcon';

// import { Button } from '@/components/ui/button';

import Dash from '@/assets/image/sidebar-icons/dash.svg?raw';
import DashActive from '@/assets/image/sidebar-icons/dash-active.svg?raw';
import Compare from '@/assets/image/sidebar-icons/compare.svg?raw';
import CompareActive from '@/assets/image/sidebar-icons/compare-active.svg?raw';

import Docs from '@/assets/image/sidebar-icons/docs.svg?raw';
import DocsActive from '@/assets/image/sidebar-icons/docs-active.svg?raw';

import { useTheme } from '@/hooks/use-theme';
import { AccessibilityMenu } from '@/components/AccessibilityMenu';
import { useDispatch, useSelector } from 'react-redux';
import { setFeatureDetailsForShapeOutline } from '@/redux/slices/vectorSlice';
import {
  setIsDrawerOpen,
  setZStatForCustomShape,
} from '@/redux/slices/drawerSlice';
import { setCustomShapeGeojson } from '@/redux/slices/unsavedSlices';
import {
  selectDynamicStateRoute,
  selectSelectedRegion,
} from '@/redux/slices/statesSlice';

// Plain anchors bypass the router, so routes inside this app need the base the
// app is served from (empty at the root, "/geospatial" on the single domain).
const APP_BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const withBase = (url: string) =>
  url.startsWith('/') && !url.startsWith('/docs') && !url.startsWith('/stac')
    ? `${APP_BASE}${url}`
    : url;

export function ThemeToggleIcon({ size = 22 }: { size?: number } = {}) {
  const { theme } = useTheme();

  return theme === 'dark' ? <Sun size={size} /> : <Moon size={size} />;
}

const USE_NEW_LOGO = true;

export function AppSidebar({
  sidebarOpen,
  useNewLogo = USE_NEW_LOGO,
}: {
  sidebarOpen: boolean;
  useNewLogo?: boolean;
}) {
  const { toggleSidebar } = useSidebar();
  const location = useLocation();

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleSidebar();
  };
  const [openMenu, setOpenMenu] = React.useState<string | null>(null);

  const pathname = location.pathname;

  const { theme, toggleTheme } = useTheme();
  const [a11yOpen, setA11yOpen] = React.useState(false);
  const dispatch = useDispatch();

  const handleThemeToggle = () => {
    toggleTheme();
    dispatch(setFeatureDetailsForShapeOutline(null));
    dispatch(setZStatForCustomShape(null));
    dispatch(setCustomShapeGeojson(null));
    dispatch(setIsDrawerOpen(false));
  };

  const dynamicStateRouteFromURL = useSelector(selectDynamicStateRoute);
  const regionSelected = useSelector(selectSelectedRegion);
  const activeState = dynamicStateRouteFromURL || regionSelected;

  const buildUrl = (path: string) => {
    if (!activeState) return path;

    if (path === '/') {
      return `/${activeState}`;
    }

    return `/${activeState}${path}`;
  };

  // Sidebar Navigation Data
  // const data = {
  //   navMain: [
  //     {
  //       title: 'Dashboard',
  //       url: '/',
  //       icon: <SvgIcon src={pathname === '/' ? DashActive : Dash} size={22} />,
  //       items: [],
  //     },
  //     {
  //       title: 'Compare',
  //       url: '/analysis',
  //       icon: (
  //         <SvgIcon
  //           src={pathname.startsWith('/analysis') ? CompareActive : Compare}
  //           size={22}
  //         />
  //       ),
  //       items: [],
  //     },
  //     {
  //       title: 'Impact Assessment',
  //       url: '/analytics',
  //       icon: (
  //         <SvgIcon
  //           src={
  //             pathname.startsWith('/analytics') ? AnalyticsActive : Analytics
  //           }
  //           size={24}
  //         />
  //       ),
  //       items: [],
  //     },
  //   ],
  //   navBottom: [
  //     {
  //       title: 'Theme',
  //       url: '#',
  //       icon: <ThemeToggleIcon />,
  //       items: [],
  //     },
  //   ],
  // };

  const data = {
    navMain: [
      {
        title: 'Dashboard',
        url: buildUrl('/'),
        icon: (
          <SvgIcon
            src={pathname === buildUrl('/') ? DashActive : Dash}
            size={22}
          />
        ),
        items: [],
      },
      {
        title: 'Compare',
        url: '/analysis',
        icon: (
          <SvgIcon
            src={pathname.includes('analysis') ? CompareActive : Compare}
            size={22}
          />
        ),
        items: [],
      },
      {
        title: 'Documentation',
        url: `${import.meta.env.VITE_REACT_DOCS_URL || '/docs'}/docs/user-guide/geospatial/`,
        icon: (
          <SvgIcon
            src={pathname.includes('documentation') ? DocsActive : Docs}
            size={22}
          />
        ),
        isExternal: true,
        items: [],
      },
    ],
    navBottom: [
      {
        title: 'Theme',
        url: '#',
        icon: <ThemeToggleIcon size={22} />,
        onClick: handleThemeToggle,
        items: [],
      },
      {
        title: 'Accessibility options',
        url: '#',
        icon: <Accessibility size={22} />,
        onClick: () => setA11yOpen(true),
        items: [],
      },
    ],
  };

  React.useEffect(() => {
    const match = data.navMain.find(
      (item) =>
        item.url === location.pathname ||
        item.items?.some((sub: any) => sub.url === location.pathname),
    );
    if (match) setOpenMenu(match.title);
  }, [location.pathname]);

  return (
    <Sidebar
      collapsible="icon"
      variant="sidebar"
      className="border-r border-sidebar-border text-sidebar-foreground [--sidebar-width-icon:90px]"
    >
      {/* Header */}
      <SidebarHeader className="py-4.5 px-3">
        {useNewLogo ? (
          <div
            className={`w-full flex items-center transition-all duration-200 ${
              sidebarOpen ? 'justify-end pr-1' : 'justify-center mx-auto'
            }`}
          >
            <button
              type="button"
              onClick={handleToggle}
              className="w-10 h-10 rounded-full text-gray-500 text-[#6C6C6C] dark:text-gray-400 hover:text-[#B25D34] hc:hover:text-[#AA5932] dark:hover:text-[#B25D34] hc:dark:hover:text-[#AA5932] hover:bg-sidebar-accent dark:hover:bg-sidebar-accent transition-all duration-200 cursor-pointer flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#AA5932]"
              title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            >
              {sidebarOpen ? (
                <ChevronLeft className="size-6" />
              ) : (
                <ChevronRight className="size-6" />
              )}
            </button>
          </div>
        ) : (
          <a className="flex items-center gap-2">
            {/* LARGE LOGO */}
            <div className="flex items-center gap-3 group-data-[collapsible=icon]:hidden mt-1">
              <div>
                <img src={DicraSmall} alt="Dicra Logo" className="h-8 w-auto" />
              </div>

              <div className="flex flex-col items-start gap-2">
                <img
                  src={DicraSmallText}
                  alt="Dicra Logo"
                  className="h-5 w-auto"
                />

                <img
                  src={DicraLongText}
                  alt="Dicra Logo"
                  className="h-3 w-auto"
                />
              </div>
            </div>

            {/* SMALL LOGO, NOW VERTICAL */}
            <div className="hidden flex-col items-center group-data-[collapsible=icon]:flex mx-auto mt-2">
              <img
                src={DicraSmall}
                alt="Dicra Small Logo"
                className="h-8 w-auto transition-all duration-300"
              />
            </div>
          </a>
        )}
      </SidebarHeader>

      {/* Navigation */}
      <SidebarContent className="mt-3">
        <SidebarGroup>
          <SidebarMenu>
            {data.navMain.map((item) => {
              const isActive =
                !item.isExternal &&
                (item.url === location.pathname ||
                  item.items.some((sub: any) => sub.url === location.pathname));

              return item.items.length > 0 ? (
                <Collapsible
                  key={item.title}
                  open={openMenu === item.title}
                  onOpenChange={(isOpen) =>
                    setOpenMenu(isOpen ? item.title : null)
                  }
                  className="group/collapsible"
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton
                        tooltip={item.title}
                        className={`
                          group flex items-center gap-3 rounded-lg px-4 py-4.5 font-medium text-md transition-all duration-200
                          ${isActive ? 'text-[#B25D34] hc:text-[#AA5932]' : 'text-[#6C6C6C]'}
                          hover:text-[#B25D34] hc:hover:text-[#AA5932]
                        `}
                      >
                        {React.cloneElement(item.icon, {
                          className: `size-4 ${
                            isActive ? 'text-[#B25D34] hc:text-[#AA5932]' : 'text-[#6C6C6C]'
                          }`,
                        })}
                        <span className="group-data-[collapsible=icon]:hidden">
                          {item.title}
                        </span>

                        <Plus
                          className={`ml-auto size-3 group-data-[state=open]/collapsible:hidden group-data-[collapsible=icon]:hidden ${
                            isActive ? 'text-[#B25D34] hc:text-[#AA5932]' : 'text-[#6C6C6C]'
                          }`}
                        />
                        <Minus
                          className={`ml-auto size-3 group-data-[state=closed]/collapsible:hidden group-data-[collapsible=icon]:hidden ${
                            isActive ? 'text-[#B25D34] hc:text-[#AA5932]' : 'text-[#6C6C6C]'
                          }`}
                        />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>

                    <CollapsibleContent>
                      <SidebarMenuSub className="space-y-1">
                        {item.items.map((sub: any) => {
                          const isSubActive = sub.url === location.pathname;
                          return (
                            <SidebarMenuSubItem key={sub.title}>
                              <SidebarMenuSubButton
                                asChild
                                isActive={isSubActive}
                                className={`
                                  flex items-center gap-3 rounded-lg px-6 py-4 font-medium text-md transition-all duration-200
                                  ${
                                    isSubActive
                                      ? 'text-[#B25D34] hc:text-[#AA5932]'
                                      : 'text-[#6C6C6C]'
                                  }
                                  hover:text-[#B25D34] hc:hover:text-[#AA5932]
                                `}
                              >
                                <a href={withBase(sub.url)}>
                                  {React.cloneElement(sub.icon, {
                                    className: `size-4 ${
                                      isSubActive
                                        ? 'text-[#B25D34] hc:text-[#AA5932]'
                                        : 'text-[#6C6C6C]'
                                    }`,
                                  })}
                                  <span>{sub.title}</span>
                                </a>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          );
                        })}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              ) : (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    tooltip={item.title}
                    isActive={isActive}
                    className={`
                    ${
                      sidebarOpen ? 'ml-0' : 'ml-[34%] mb-5'
                    } flex items-center gap-3 rounded-lg px-4 py-4.5 font-medium text-md transition-all duration-200
                      ${isActive ? 'text-[#B25D34] hc:text-[#AA5932]' : 'text-[#6C6C6C]'}
                      hover:text-[#B25D34] hc:hover:text-[#AA5932]
                    `}
                  >
                    <a
                      href={withBase(item.url)}
                      aria-label={item.title}
                      target={item.isExternal ? '_blank' : undefined}
                      rel={item.isExternal ? 'noopener noreferrer' : undefined}
                    >
                      {React.cloneElement(item.icon, {
                        className: `size-4 ${
                          isActive ? 'text-[#B25D34] hc:text-[#AA5932]' : 'text-[#6C6C6C]'
                        }`,
                      })}
                      <span className="group-data-[collapsible=icon]:hidden">
                        {item.title}
                      </span>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="mt-auto py-4">
        <SidebarMenu>
          {data.navBottom.map((item: any) => {
            const isLink = Boolean(item.url && item.url !== '#');

            return (
              <SidebarMenuItem key={item.title}>
                {isLink ? (
                  <SidebarMenuButton
                    asChild
                    tooltip={item.title}
                    className={`
                      ${sidebarOpen ? 'ml-0' : 'ml-[34%] mb-[10px]'}
                      flex items-center gap-3 rounded-lg px-4 py-4.5 [&>svg]:size-[22px]
                      font-medium text-md text-[#6C6C6C] hover:text-[#B25D34] hc:hover:text-[#AA5932] transition-all duration-200
                    `}
                  >
                    <a
                      href={withBase(item.url)}
                      aria-label={item.title}
                      target={item.isExternal ? '_blank' : undefined}
                      rel={item.isExternal ? 'noopener noreferrer' : undefined}
                    >
                      <span
                        aria-hidden="true"
                        className="inline-flex shrink-0 items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                        style={{ width: 22, height: 22 }}
                      >
                        {item.icon}
                      </span>
                      <span className="group-data-[collapsible=icon]:hidden">
                        {item.title}
                      </span>
                    </a>
                  </SidebarMenuButton>
                ) : (
                  <SidebarMenuButton
                    tooltip={item.title}
                    className={`
                      ${sidebarOpen ? 'ml-0' : 'ml-[34%] mb-[10px]'}
                      flex items-center gap-3 rounded-lg px-4 py-4.5 [&>svg]:size-[22px]
                      font-medium text-md text-[#B25D34] hc:text-[#AA5932] cursor-pointer
                    `}
                    onClick={item.onClick}
                    aria-label={item.title === 'Theme' ? 'Dark mode' : item.title}
                    aria-pressed={item.title === 'Theme' ? theme === 'dark' : undefined}
                    aria-haspopup={item.title === 'Accessibility options' ? 'dialog' : undefined}
                    aria-expanded={item.title === 'Accessibility options' ? a11yOpen : undefined}
                  >
                    <span
                      aria-hidden="true"
                      className="inline-flex shrink-0 items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                      style={{ width: 22, height: 22 }}
                    >
                      {item.icon}
                    </span>

                    <span className="group-data-[collapsible=icon]:hidden">
                      {item.title}
                    </span>
                  </SidebarMenuButton>
                )}
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarFooter>
      <AccessibilityMenu open={a11yOpen} onClose={() => setA11yOpen(false)} />
    </Sidebar>
  );
}

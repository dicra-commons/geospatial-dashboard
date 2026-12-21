import { NavLink } from 'react-router-dom';
import { useMediaQuery } from 'react-responsive';
import { useSelector } from 'react-redux';
import { selectDynamicStateRoute, selectSelectedRegion } from '@/redux/slices/statesSlice';

import Dash from '@/assets/image/sidebar-icons/dash.svg';
import DashActive from '@/assets/image/sidebar-icons/dash-active.svg';
import Compare from '@/assets/image/sidebar-icons/compare.svg';
import CompareActive from '@/assets/image/sidebar-icons/compare-active.svg';
import Docs from '@/assets/image/sidebar-icons/docs.svg';

const BottomNav = () => {
  const isMobile = useMediaQuery({ maxWidth: 768 });
  const dynamicStateRouteFromURL = useSelector(selectDynamicStateRoute);
  const regionSelected = useSelector(selectSelectedRegion);
  const activeState = dynamicStateRouteFromURL || regionSelected;

  if (!isMobile) return null;

  const buildUrl = (path: string) => {
    if (!activeState) return path;

    if (path === '/') {
      return `/${activeState}`;
    }

    return `/${activeState}${path}`;
  };

  const baseClasses = 'flex items-center gap-2 text-sm font-semibold';

  return (
    <div
      style={{
        height: 'var(--bottom-nav-height)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
      className="fixed bottom-0 left-0 right-0 bg-white dark:bg-[#1c1e23] shadow-[0_-2px_6px_rgba(0,0,0,0.08)] border-t border-gray-200 dark:border-gray-800 flex items-center justify-around z-999"
    >
      <NavLink to={buildUrl('/')} end>
        {({ isActive }) => (
          <div
            className={`${baseClasses} ${
              isActive ? 'text-[#C47B55]' : 'text-gray-500'
            }`}
          >
            <img
              src={isActive ? DashActive : Dash}
              alt="Dashboard"
              className="h-5 w-5"
            />
            <span>Dashboard</span>
          </div>
        )}
      </NavLink>

      <NavLink to="/analysis">
        {({ isActive }) => (
          <div
            className={`${baseClasses} ${
              isActive ? 'text-[#C47B55]' : 'text-gray-500'
            }`}
          >
            <img
              src={isActive ? CompareActive : Compare}
              alt="Compare"
              className="h-5 w-5"
            />
            <span>Compare</span>
          </div>
        )}
      </NavLink>

      <a
        href={`${import.meta.env.VITE_REACT_DOCS_URL || '/docs'}/docs/user-guide/geospatial/`}
        target="_blank"
        rel="noopener noreferrer"
        className={`${baseClasses} text-gray-500 hover:text-[#C47B55]`}
      >
        <img
          src={Docs}
          alt="Docs"
          className="h-5 w-5"
        />
        <span>Docs</span>
      </a>
    </div>
  );
};

export default BottomNav;

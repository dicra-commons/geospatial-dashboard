import { lazy } from 'react';

const DashboardPage = lazy(() => import('@/pages/Dashboard/Dashboard'));
const AnalysisPage = lazy(() => import('@/pages/Analysis/Analysis'));

export const publicRoutes = [
  { path: '/', element: DashboardPage },
  { path: '/analysis', element: AnalysisPage },
];

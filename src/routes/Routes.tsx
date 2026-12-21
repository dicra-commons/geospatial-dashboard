import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { PublicRoute } from './Routing';
import { publicRoutes } from './PublicRoutes';
// import { protectedRoutes } from './ProtectedRoutes';

const NotFoundPage = lazy(() => import('@/components/NotFound/NotFound'));

const AppRoutes = () => {
  return (
    <Suspense>
      <Routes>
        {/* ROOT MODE */}
        {publicRoutes.map((route, index) => (
          <Route
            key={`root-${index}`}
            path={route.path}
            element={
              <PublicRoute>
                <route.element />
              </PublicRoute>
            }
          />
        ))}

        {/* STATE SCOPED MODE */}
        <Route path=":state">
          {publicRoutes.map((route, index) => {
            const scopedPath =
              route.path === '/' ? '' : route.path.replace('/', '');

            return (
              <Route
                key={`scoped-${index}`}
                path={scopedPath}
                element={
                  <PublicRoute>
                    <route.element />
                  </PublicRoute>
                }
              />
            );
          })}
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;

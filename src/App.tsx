import React from 'react';

import { BrowserRouter } from 'react-router-dom';
import { SidebarProvider } from './components/ui/sidebar';
import Layout from './layout/Layout';
import AppRoutes from './routes/Routes';
import { store } from './redux/store';
import { Provider } from 'react-redux';

const App: React.FC = () => {
  return (
    <div className="app">
      <Provider store={store}>
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <SidebarProvider>
            <Layout>
              <AppRoutes />
            </Layout>
          </SidebarProvider>
        </BrowserRouter>
      </Provider>
    </div>
  );
};

export default App;

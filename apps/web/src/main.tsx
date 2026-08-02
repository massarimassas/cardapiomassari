import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app/app';
import { AppProvider } from './app/providers/app-provider';
import { StatusPage } from './features/status/status-page';
import './styles/globals.css';
import './styles/ui.css';
import './features/catalog/catalog.css';
import './features/cart/cart.css';
import './features/commerce/commerce.css';
import './features/checkout/checkout.css';
import './features/status/status.css';

const rootElement = document.querySelector<HTMLDivElement>('#root');

if (!rootElement) {
  throw new Error('Não foi possível encontrar o elemento raiz da aplicação.');
}

const normalizedPath = window.location.pathname.replace(/\/+$/, '') || '/';
const application = normalizedPath === '/status' ? <StatusPage /> : <App />;

createRoot(rootElement).render(
  <StrictMode>
    <AppProvider>{application}</AppProvider>
  </StrictMode>,
);

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app/app';
import { AppProvider } from './app/providers/app-provider';
import './styles/globals.css';
import './styles/ui.css';
import './features/catalog/catalog.css';
import './features/cart/cart.css';
import './features/commerce/commerce.css';
import './features/checkout/checkout.css';

const rootElement = document.querySelector<HTMLDivElement>('#root');

if (!rootElement) {
  throw new Error('Não foi possível encontrar o elemento raiz da aplicação.');
}

createRoot(rootElement).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>,
);

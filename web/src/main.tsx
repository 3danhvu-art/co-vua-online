import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App';
import ErrorBoundary from './app/ErrorBoundary';
import { LocaleProvider } from './i18n/LocaleProvider';
import PageAmbience from './ui/ambience/PageAmbience';
import { SkinProvider } from './ui/SkinProvider';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LocaleProvider>
      <ErrorBoundary>
        <BrowserRouter>
          <SkinProvider>
            <App />
            <PageAmbience />
          </SkinProvider>
        </BrowserRouter>
      </ErrorBoundary>
    </LocaleProvider>
  </StrictMode>,
);

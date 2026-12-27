import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/rocknroll-one/400.css';
import '@fontsource/zen-maru-gothic/500.css';
import '@fontsource/zen-maru-gothic/700.css';
import { App } from './App';
import { openAddress } from './shared/routes';
import './styles.css';

openAddress();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

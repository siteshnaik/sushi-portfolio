import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/shared/fonts.css';
import { App } from './App';
import './weather.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

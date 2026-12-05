import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './index.css';
import App from './App';
import { ActiveTabGate } from './components/ActiveTabGate';

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ActiveTabGate>
      <App />
    </ActiveTabGate>
  </StrictMode>,
);

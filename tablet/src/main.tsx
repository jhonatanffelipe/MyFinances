import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '@desktop/App';
import { setPlatform } from '@desktop/platform';
import { installBackButton } from './backButton';
import { installBridge } from './bridge';
import { ConnectByQr } from './ConnectByQr';
import { startSession } from './engine/session';
import './index.css';

setPlatform({
  id: 'tablet',
  here: 'neste tablet',
  thisDevice: 'Este tablet',
  ConnectByQr,
});
installBridge();
installBackButton();
startSession().catch((err) => console.error('[app] falha ao iniciar:', err));

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

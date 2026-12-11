import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { I18nProvider } from './i18n.jsx';
import { CitizenProvider } from './citizen.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <I18nProvider>
      <CitizenProvider>
        <App />
      </CitizenProvider>
    </I18nProvider>
  </React.StrictMode>
);

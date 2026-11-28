import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { AppStateProvider } from './state/AppState.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import './styles/index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <AppStateProvider>
        <App />
      </AppStateProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);

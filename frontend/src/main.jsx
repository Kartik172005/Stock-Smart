import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3600,
          style: {
            borderRadius: '12px',
            background: 'rgb(var(--card))',
            color: 'rgb(var(--text))',
            border: '1px solid rgb(var(--border))',
            boxShadow: '0 12px 32px -16px rgba(0,0,0,0.55)',
            fontSize: '14px',
            fontWeight: 500,
          },
          success: { iconTheme: { primary: '#16a34a', secondary: '#fff' } },
          error: { iconTheme: { primary: '#dc2626', secondary: '#fff' }, duration: 5000 },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);

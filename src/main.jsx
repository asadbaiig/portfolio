import React from 'react';
import { createRoot } from 'react-dom/client';
// The previous dark design is still in src/. To bring it back, replace the two imports below with:
//   import './styles.css'; import './redesign.css'; import App from './App.jsx';
import './v2/v2.css';
import App from './v2/App.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

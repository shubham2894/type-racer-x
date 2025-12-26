import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import store from './components/store/store'; // Ensure this path is correct
import App from './App'; // Use App if it's your main component
import './index.css';

// Ensure assets load correctly (only needed if your project uses them)
require('./assets/images/favicon.ico');

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App /> {/* Change to <Main /> if needed */}
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);


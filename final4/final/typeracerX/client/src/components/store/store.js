import { configureStore } from '@reduxjs/toolkit';
import themeProviderReducer from '../themeProvider/themeProviderSlice';
import keySimulatorReducer from '../keySimulator/keySimulatorSlice';
import typingTestReducer from '../typingTest/typingTestSlice'; // Original multiplayer slice
import soloTypingTestReducer from '../typingTest/soloTypingTestSlice'; // New solo slice

const themeMiddleware = (store) => (next) => (action) => {
  const result = next(action);
  if (action.type?.startsWith('themeProvider/')) {
    const theme = (({ themeProvider }) => ({ themeProvider }))(store.getState());
    localStorage.setItem('theme', JSON.stringify(theme));
  }
  return result;
};

const themeRehydrate = () => {
  if (localStorage.getItem('theme') !== null) {
    return JSON.parse(localStorage.getItem('theme')); // re-hydrate the store
  }
};

export default configureStore({
  reducer: {
    themeProvider: themeProviderReducer,
    keySimulator: keySimulatorReducer,
    typingTest: typingTestReducer, // Keep the original multiplayer slice
    soloTypingTest: soloTypingTestReducer, // Add the new solo slice
  },
  preloadedState: themeRehydrate(),
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(themeMiddleware),
});
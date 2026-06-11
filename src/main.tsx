// frontend/src/main.tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary'; // Imported to handle uncaught component lifecycle crashes gracefully
import './index.css'; // Correct: Imports the CSS file containing Tailwind v4 directives into the bundle

const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

createRoot(root).render(
  <StrictMode>
    {/* Wrap your core application layout so that unexpected UI crashes fail gracefully instead of showing a blank screen */}
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
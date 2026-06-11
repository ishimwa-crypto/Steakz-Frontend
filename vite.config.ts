// frontend/vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite'; // Imported for processing Tailwind CSS configurations v4+ natively

export default defineConfig({
  plugins: [
    react(), 
    tailwindcss() // Integrated Tailwind CSS compiler hook alongside React plugin array
  ],
  server: {
    port: 5173, // Maintained your explicit port configuration assignment baseline
    strictPort: true, // Fail if 5173 is unavailable instead of using another port
  },
});
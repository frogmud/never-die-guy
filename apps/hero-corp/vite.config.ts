import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  server: { port: 5176 },
  resolve: {
    // In a workspace, React and Emotion must resolve to one copy or MUI's
    // context breaks. Same reason apps/web dedupes these.
    dedupe: ['react', 'react-dom', '@emotion/react', '@emotion/styled'],
    alias: {
      react: path.resolve(__dirname, './node_modules/react'),
      'react-dom': path.resolve(__dirname, './node_modules/react-dom'),
    },
  },
  // Deliberately no manualChunks. apps/web learned the hard way that manually
  // chunking source splits a circular import graph across chunks and white-
  // screens production with "Cannot access 'X' before initialization". This
  // site is small enough that the default chunking is correct.
});

// Takes the place of the app's own: Solid and Tailwind for the prototype, and React for the app as it is today.
import solid from '@solidjs/vite-plugin';
import tailwind from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

const today = /\/rcaas-ui\/src\/(?!prototype\/)/;

export default defineConfig({
  plugins: [solid({exclude: today}), react({include: today}), tailwind()],
});
